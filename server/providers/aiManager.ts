import { GoogleGenAI, Type } from '@google/genai';
import { CHROME_TASK_MODEL_CATALOG } from '@tuanmjnh/tm-chrome-ai';
import {
  createAIClient,
  createMongoAIConfigStore,
  providerDisplayName,
  providerInfo,
  sealSecret,
  type AIConfigStore,
  type MongoDatabaseLike,
  type StoredAIConnection,
  type StoredAIModel,
} from '@tuanmjnh/tm-ai-client';
import { z } from 'zod';
import type {
  AIProviderConnectionView,
  AIProviderModelView,
  CmsLearningPackage,
  SafetyReviewResult,
  StoryBook,
} from '../../packages/contracts/types';
import { env, getMasterEncryptionKey } from '../config/env';
import {
  DEFAULT_AGE_GROUPS,
  getAgeGroupById,
} from '../data/ageGroupRepository';
import { getMongoDb } from '../db/mongo';
import { openStoredSecret, sealStoredSecret } from '../security/secretBox';
import {
  getProviderDefinition,
  listProviderDefinitions,
} from './providerCatalog';

const OWNER_ID = 'tm-lingo-system';

const memoryStoreMap: Map<string, StoredAIConnection> = new Map();

function createMemoryAIConfigStore(): AIConfigStore {
  return {
    async listConnections() {
      return Array.from(memoryStoreMap.values());
    },
    async upsertConnection(input) {
      const now = new Date().toISOString();
      const existing = memoryStoreMap.get(input.connectionId);
      const record: StoredAIConnection = {
        ownerId: OWNER_ID,
        connectionId: input.connectionId,
        providerKey: input.providerKey,
        baseUrl: input.baseUrl,
        apiKeyCipher: input.apiKeyCipher,
        apiKeyEnv: input.apiKeyEnv,
        enabled: input.enabled,
        models: (input.models ?? existing?.models ?? []).map((m) => ({
          modelId: m.modelId,
          displayName: m.displayName ?? m.modelId,
          enabled: m.enabled ?? true,
          isPrimary: m.isPrimary ?? false,
          discoveredAt: m.discoveredAt,
        })),
        createdAt: existing?.createdAt ?? now,
        updatedAt: now,
      };
      memoryStoreMap.set(record.connectionId, record);
      return record;
    },
    async removeConnection(connectionId) {
      memoryStoreMap.delete(connectionId);
    },
    async replaceModels(connectionId, models) {
      const existing = memoryStoreMap.get(connectionId);
      if (existing) {
        existing.models = models;
        existing.updatedAt = new Date().toISOString();
      }
    },
  };
}

async function getStore(): Promise<AIConfigStore> {
  const db = await getMongoDb();
  if (!db) {
    return createMemoryAIConfigStore();
  }
  const store = createMongoAIConfigStore(
    db as unknown as MongoDatabaseLike,
    OWNER_ID,
    { collectionName: 'ai_connections' }
  );
  if (store.ensureSchema) {
    await store.ensureSchema().catch(() => undefined);
  }
  return store;
}

const memoryArchivedAiMap: Map<string, string | null> = new Map();

/** Health check history kept outside the tm-ai-client schema. */
interface AIHealthRecord {
  connectionId: string;
  ok: boolean;
  testedAt: string;
  message: string;
  latencyMs: number;
}

const memoryAIHealth: Map<string, AIHealthRecord> = new Map();

async function getAIHealthMap(): Promise<Map<string, AIHealthRecord>> {
  const db = await getMongoDb();
  const map = new Map<string, AIHealthRecord>();
  if (db) {
    const docs = await db
      .collection<AIHealthRecord>('ai_connection_health')
      .find({}, { projection: { _id: 0 } })
      .toArray();
    for (const doc of docs) map.set(doc.connectionId, doc);
  }
  for (const [id, record] of memoryAIHealth) map.set(id, record);
  return map;
}

async function recordAIHealth(record: AIHealthRecord): Promise<void> {
  memoryAIHealth.set(record.connectionId, record);
  const db = await getMongoDb();
  if (db) {
    await db
      .collection<AIHealthRecord>('ai_connection_health')
      .updateOne({ connectionId: record.connectionId }, { $set: record }, { upsert: true });
  }
}

async function getAiArchiveMap(): Promise<Map<string, string | null>> {
  const db = await getMongoDb();
  if (!db) return memoryArchivedAiMap;
  const docs = await db
    .collection<{ connectionId: string; archivedAt?: string | null }>('ai_connections')
    .find({ ownerId: OWNER_ID }, { projection: { connectionId: 1, archivedAt: 1, _id: 0 } })
    .toArray();
  const map = new Map<string, string | null>();
  for (const doc of docs) {
    map.set(doc.connectionId, doc.archivedAt ?? null);
  }
  return map;
}

export class DuplicateAIConnectionError extends Error {
  readonly status = 409;
  constructor(message: string) {
    super(message);
    this.name = 'DuplicateAIConnectionError';
  }
}

export function buildChromeLocalModels(
  existingModels?: StoredAIModel[]
): StoredAIModel[] {
  const now = new Date().toISOString();
  const existingById = new Map(
    (existingModels ?? []).map((m) => [m.modelId, m])
  );
  const catalogEntries = Object.values(CHROME_TASK_MODEL_CATALOG);

  const legacyPrimary = (existingModels ?? []).find((m) => m.isPrimary)?.modelId;
  const normalizedPrimaryId =
    legacyPrimary && legacyPrimary !== 'gemini-nano'
      ? legacyPrimary
      : 'language-model';
  const hasKnownPrimary = catalogEntries.some(
    (entry) => entry.taskType === normalizedPrimaryId
  );
  const primaryId = hasKnownPrimary ? normalizedPrimaryId : 'language-model';

  return catalogEntries.map((entry) => {
    const prev =
      existingById.get(entry.taskType) ??
      (entry.taskType === 'language-model'
        ? existingById.get('gemini-nano')
        : undefined);
    return {
      modelId: entry.taskType,
      displayName: `${entry.apiName} · ${entry.internalModelName} (${entry.estimatedSize})`,
      enabled: prev ? prev.enabled !== false : true,
      isPrimary: entry.taskType === primaryId,
      discoveredAt: prev?.discoveredAt ?? now,
    };
  });
}

function toPublicView(
  record: StoredAIConnection,
  archivedAt?: string | null,
  providerNameOverride?: string,
  health?: AIHealthRecord | null
): AIProviderConnectionView {
  const sourceModels =
    isChromeLocalProvider(record.providerKey) &&
    (record.models ?? []).length < Object.keys(CHROME_TASK_MODEL_CATALOG).length
      ? buildChromeLocalModels(record.models)
      : (record.models ?? []);

  const models: AIProviderModelView[] = sourceModels.map((m) => ({
    modelId: m.modelId,
    displayName: m.displayName || m.modelId,
    enabled: m.enabled !== false,
    isPrimary: Boolean(m.isPrimary),
    discoveredAt: m.discoveredAt,
  }));

  return {
    connectionId: record.connectionId,
    providerKey: record.providerKey,
    providerName:
      providerNameOverride || providerDisplayName(record.providerKey) || record.providerKey,
    baseUrl: record.baseUrl,
    hasKey: Boolean(record.apiKeyCipher && record.apiKeyCipher.length > 0),
    enabled: record.enabled !== false && !archivedAt,
    models,
    source: 'mongodb',
    lastTestOk: health?.ok ?? null,
    lastTestAt: health?.testedAt ?? null,
    lastTestMessage: health?.message ?? null,
    lastTestLatencyMs: health?.latencyMs ?? null,
    archivedAt: archivedAt ?? null,
    createdAt: record.createdAt,
    updatedAt: record.updatedAt,
  };
}

export async function listAIConnections(options?: {
  includeArchived?: boolean;
}): Promise<{
  connections: AIProviderConnectionView[];
  envFallbackAvailable: boolean;
  envFallbackModel: string;
}> {
  const includeArchived = Boolean(options?.includeArchived);
  const store = await getStore();
  const stored = await store.listConnections();
  const archiveMap = await getAiArchiveMap();
  const healthMap = await getAIHealthMap();
  const definitions = await listProviderDefinitions({ kind: 'ai', includeArchived: true });
  const nameByKey = new Map(definitions.map((def) => [def.key, def.name]));
  const connections = stored
    .map((rec) =>
      toPublicView(
        rec,
        archiveMap.get(rec.connectionId) ?? null,
        nameByKey.get(rec.providerKey),
        healthMap.get(rec.connectionId) ?? null
      )
    )
    .filter((conn) => includeArchived || !conn.archivedAt);
  const envFallbackAvailable = Boolean(env.GEMINI_API_KEY.trim());

  return {
    connections,
    envFallbackAvailable,
    envFallbackModel: env.GEMINI_TEXT_MODEL || 'gemini-2.5-flash',
  };
}

export async function upsertAIConnection(input: {
  connectionId?: string;
  providerKey: string;
  baseUrl?: string;
  apiKey?: string;
  enabled?: boolean;
  models?: Array<{
    modelId: string;
    displayName?: string;
    enabled?: boolean;
    isPrimary?: boolean;
  }>;
}): Promise<AIProviderConnectionView> {
  const store = await getStore();
  const existingList = await store.listConnections();
  const info = providerInfo(input.providerKey);
  const catalogDef = await getProviderDefinition('ai', input.providerKey);
  const isChromeLocal = isChromeLocalProvider(input.providerKey);
  const normalizedProviderKey = isChromeLocal
    ? 'chrome_local'
    : input.providerKey.trim();

  const requestedConnectionId = input.connectionId?.trim() || '';
  let connectionId =
    requestedConnectionId ||
    (isChromeLocal
      ? 'chrome-local'
      : `${input.providerKey}-${Date.now().toString(36)}`);
  let shouldUnarchive = false;

  if (isChromeLocal) {
    const archiveMap = await getAiArchiveMap();
    const existingChromeConnections = existingList.filter((c) =>
      isChromeLocalProvider(c.providerKey)
    );
    const activeConflict = existingChromeConnections.find(
      (c) => !archiveMap.get(c.connectionId) && c.connectionId !== requestedConnectionId
    );
    if (activeConflict) {
      throw new DuplicateAIConnectionError(
        'Kết nối Chrome Built-in AI (Gemini Nano - Local) đã tồn tại. Provider chạy cục bộ không dùng khóa API chỉ hỗ trợ 1 kết nối duy nhất.'
      );
    }
    if (!requestedConnectionId) {
      const archivedExisting = existingChromeConnections.find((c) =>
        Boolean(archiveMap.get(c.connectionId))
      );
      if (archivedExisting) {
        connectionId = archivedExisting.connectionId;
        shouldUnarchive = true;
      }
    }
  }

  const existing = existingList.find((c) => c.connectionId === connectionId);

  let apiKeyCipher = isChromeLocal ? '' : (existing?.apiKeyCipher ?? '');
  if (!isChromeLocal && input.apiKey && input.apiKey.trim()) {
    apiKeyCipher = await sealSecret(
      getMasterEncryptionKey(),
      input.apiKey.trim()
    );
  }

  const resolvedBaseUrl = isChromeLocal
    ? 'chrome://ai'
    : input.baseUrl?.trim() ||
      existing?.baseUrl ||
      info?.defaultBaseUrl ||
      catalogDef?.defaultValues?.baseUrl ||
      '';

  const defaultModels: StoredAIModel[] =
    input.models && input.models.length > 0
      ? input.models.map((m, idx) => ({
          modelId: m.modelId.trim(),
          displayName: m.displayName?.trim() || m.modelId.trim(),
          enabled: m.enabled ?? true,
          isPrimary: m.isPrimary ?? idx === 0,
        }))
      : isChromeLocal
        ? buildChromeLocalModels(existing?.models)
        : existing?.models && existing.models.length > 0
          ? existing.models
          : input.providerKey === 'google_ai' || input.providerKey === 'gemini'
            ? [
                {
                  modelId: env.GEMINI_TEXT_MODEL || 'gemini-2.5-flash',
                  displayName: 'Gemini 2.5 Flash (Text & Structured)',
                  enabled: true,
                  isPrimary: true,
                },
              ]
            : [];

  const saved = await store.upsertConnection({
    connectionId,
    providerKey: normalizedProviderKey,
    baseUrl: resolvedBaseUrl,
    apiKeyCipher,
    enabled: input.enabled ?? true,
    models: defaultModels,
  });

  if (shouldUnarchive) {
    memoryArchivedAiMap.set(connectionId, null);
    const db = await getMongoDb();
    if (db) {
      await db
        .collection('ai_connections')
        .updateOne(
          { ownerId: OWNER_ID, connectionId },
          {
            $set: {
              archivedAt: null,
              enabled: true,
              updatedAt: new Date().toISOString(),
            },
          }
        );
    }
  }

  return toPublicView(saved, null);
}

export async function rotateAIConnectionKey(
  connectionId: string,
  apiKey: string
): Promise<AIProviderConnectionView | null> {
  const trimmed = apiKey.trim();
  if (!trimmed) {
    throw new Error('A new API key is required.');
  }
  const store = await getStore();
  const target = (await store.listConnections()).find(
    (c) => c.connectionId === connectionId
  );
  if (!target) return null;
  if (isChromeLocalProvider(target.providerKey)) {
    throw new Error(
      'Chrome Built-in AI (Gemini Nano - Local) does not use an API key.'
    );
  }

  const apiKeyCipher = await sealSecret(getMasterEncryptionKey(), trimmed);
  const saved = await store.upsertConnection({
    connectionId: target.connectionId,
    providerKey: target.providerKey,
    baseUrl: target.baseUrl,
    apiKeyCipher,
    apiKeyEnv: target.apiKeyEnv,
    enabled: target.enabled,
    models: target.models,
  });
  return toPublicView(
    saved,
    (await getAiArchiveMap()).get(connectionId) ?? null
  );
}

export async function deleteAIConnection(
  connectionId: string,
  mode: 'soft' | 'hard' = 'soft'
): Promise<{ ok: boolean; mode: 'soft' | 'hard' }> {
  const store = await getStore();
  const all = await store.listConnections();
  const target = all.find((c) => c.connectionId === connectionId);
  if (!target) return { ok: false, mode };

  if (mode === 'hard') {
    await store.removeConnection(connectionId);
    memoryArchivedAiMap.delete(connectionId);
    memoryAIHealth.delete(connectionId);
    const db = await getMongoDb();
    if (db) {
      await db
        .collection('ai_connection_health')
        .deleteOne({ connectionId })
        .catch(() => undefined);
    }
    return { ok: true, mode: 'hard' };
  }

  const now = new Date().toISOString();
  await store.upsertConnection({
    connectionId: target.connectionId,
    providerKey: target.providerKey,
    baseUrl: target.baseUrl,
    apiKeyCipher: target.apiKeyCipher,
    apiKeyEnv: target.apiKeyEnv,
    enabled: false,
    models: target.models,
  });
  memoryArchivedAiMap.set(connectionId, now);
  const db = await getMongoDb();
  if (db) {
    await db
      .collection('ai_connections')
      .updateOne(
        { ownerId: OWNER_ID, connectionId },
        { $set: { archivedAt: now, enabled: false, updatedAt: now } }
      );
  }
  return { ok: true, mode: 'soft' };
}

export async function restoreAIConnection(
  connectionId: string
): Promise<AIProviderConnectionView | null> {
  const store = await getStore();
  const all = await store.listConnections();
  const target = all.find((c) => c.connectionId === connectionId);
  if (!target) return null;

  if (isChromeLocalProvider(target.providerKey)) {
    const archiveMap = await getAiArchiveMap();
    const activeOther = all.find(
      (c) =>
        isChromeLocalProvider(c.providerKey) &&
        c.connectionId !== target.connectionId &&
        !archiveMap.get(c.connectionId)
    );
    if (activeOther) {
      throw new DuplicateAIConnectionError(
        'Đã có kết nối Chrome Built-in AI (Gemini Nano - Local) đang hoạt động. Không thể khôi phục thêm bản trùng lặp.'
      );
    }
  }

  const now = new Date().toISOString();
  const restoredModels = isChromeLocalProvider(target.providerKey)
    ? buildChromeLocalModels(target.models)
    : target.models;
  const restored = await store.upsertConnection({
    connectionId: target.connectionId,
    providerKey: target.providerKey,
    baseUrl: target.baseUrl,
    apiKeyCipher: target.apiKeyCipher,
    apiKeyEnv: target.apiKeyEnv,
    enabled: true,
    models: restoredModels,
  });
  memoryArchivedAiMap.set(connectionId, null);
  const db = await getMongoDb();
  if (db) {
    await db
      .collection('ai_connections')
      .updateOne(
        { ownerId: OWNER_ID, connectionId },
        { $set: { archivedAt: null, enabled: true, updatedAt: now } }
      );
  }
  return toPublicView(restored, null);
}

export async function updateAIConnectionModels(
  connectionId: string,
  models: StoredAIModel[]
): Promise<AIProviderConnectionView | null> {
  const store = await getStore();
  const all = await store.listConnections();
  const found = all.find((c) => c.connectionId === connectionId);
  if (!found) return null;

  await store.replaceModels(connectionId, models);
  const refreshed = (await store.listConnections()).find(
    (c) => c.connectionId === connectionId
  );
  return refreshed ? toPublicView(refreshed) : null;
}

async function openConnectionKey(record: StoredAIConnection): Promise<string> {
  if (!record.apiKeyCipher) return '';
  const { plain, usedFallbackKey } = await openStoredSecret(record.apiKeyCipher);
  if (usedFallbackKey && plain) {
    try {
      const freshCipher = await sealStoredSecret(plain);
      const store = await getStore();
      await store.upsertConnection({
        connectionId: record.connectionId,
        providerKey: record.providerKey,
        baseUrl: record.baseUrl,
        apiKeyCipher: freshCipher,
        apiKeyEnv: record.apiKeyEnv,
        enabled: record.enabled,
        models: record.models,
      });
    } catch {
      // Non-fatal: decryption succeeded; next write will re-seal
    }
  }
  return plain;
}

function isGoogleProvider(providerKey: string): boolean {
  const normalized = providerKey.toLowerCase();
  return (
    normalized === 'google_ai' ||
    normalized === 'google' ||
    normalized === 'gemini'
  );
}

export function isChromeLocalProvider(providerKey: string): boolean {
  const normalized = providerKey.trim().toLowerCase();
  return normalized === 'chrome_local' || normalized === 'chrome-local';
}

function isGoogleChatModel(
  modelId: string,
  supportedActions?: string[]
): boolean {
  if (supportedActions && supportedActions.length > 0) {
    return supportedActions.includes('generateContent');
  }
  return !/embedding|imagen|veo|image-generation|tts/i.test(modelId);
}

async function discoverGoogleModels(
  ai: GoogleGenAI,
  existing: StoredAIModel[]
): Promise<StoredAIModel[]> {
  const now = new Date().toISOString();
  const existingById = new Map(existing.map((m) => [m.modelId, m]));
  const seen = new Set<string>();
  const rows: StoredAIModel[] = [];

  const pager = await ai.models.list({ config: { pageSize: 50 } });
  for await (const model of pager) {
    const modelId = (model.name ?? '').replace(/^models\//, '').trim();
    if (!modelId || seen.has(modelId)) continue;
    if (!isGoogleChatModel(modelId, model.supportedActions)) continue;
    seen.add(modelId);
    const prev = existingById.get(modelId);
    rows.push({
      modelId,
      displayName: model.displayName?.trim() || modelId,
      enabled: prev ? prev.enabled : true,
      isPrimary: prev ? Boolean(prev.isPrimary) : false,
      discoveredAt: now,
    });
    if (rows.length >= 40) break;
  }

  if (rows.length === 0) return rows;

  if (!rows.some((m) => m.isPrimary)) {
    const preferred =
      rows.find((m) => m.enabled && m.modelId === env.GEMINI_TEXT_MODEL) ??
      rows.find((m) => m.enabled) ??
      rows[0];
    preferred.isPrimary = true;
    preferred.enabled = true;
  }

  return rows.sort((a, b) => {
    if (a.isPrimary !== b.isPrimary) return a.isPrimary ? -1 : 1;
    return a.modelId.localeCompare(b.modelId);
  });
}

interface AIConnectionTestOutcome {
  ok: boolean;
  message: string;
  discoveredModels: AIProviderModelView[];
  /** Missing connections must not create health rows. */
  connectionMissing?: boolean;
}

async function runAIConnectionTest(
  connectionId: string
): Promise<AIConnectionTestOutcome> {
  let store: Awaited<ReturnType<typeof getStore>>;
  let all: StoredAIConnection[];
  try {
    store = await getStore();
    all = await store.listConnections();
  } catch (err) {
    return {
      ok: false,
      message:
        err instanceof Error
          ? `Cannot load AI connections store: ${err.message}`
          : 'Cannot load AI connections store.',
      discoveredModels: [],
      connectionMissing: true,
    };
  }
  const record = all.find((c) => c.connectionId === connectionId);
  if (!record) {
    return {
      ok: false,
      message: `Connection "${connectionId}" not found.`,
      discoveredModels: [],
      connectionMissing: true,
    };
  }

  let apiKey = '';
  try {
    apiKey = await openConnectionKey(record);
  } catch {
    return {
      ok: false,
      message:
        'Không thể giải mã API key đã lưu (được mã hóa bằng AI_CONFIG_SECRET cũ). Hãy bấm "Đổi khóa" để nhập lại API key cho kết nối này.',
      discoveredModels: [],
    };
  }

  // Chrome Built-in AI runs inside the learner's Chrome browser (not over server HTTP).
  if (isChromeLocalProvider(record.providerKey)) {
    const chromeModels = buildChromeLocalModels(record.models);
    const needsSync =
      record.models.length !== chromeModels.length ||
      chromeModels.some(
        (m, idx) =>
          record.models[idx]?.modelId !== m.modelId ||
          record.models[idx]?.displayName !== m.displayName
      );
    if (needsSync) {
      await store.replaceModels(record.connectionId, chromeModels);
    }
    return {
      ok: true,
      message: `Chrome Built-in AI (v0.3.0) synced ${chromeModels.length} on-device models (no API key needed). Manage downloads per browser in Settings → Chrome AI.`,
      discoveredModels: chromeModels.map((m) => ({
        modelId: m.modelId,
        displayName: m.displayName || m.modelId,
        enabled: m.enabled,
        isPrimary: m.isPrimary,
        discoveredAt: m.discoveredAt,
      })),
    };
  }

  // Google AI / Gemini native check using @google/genai
  if (isGoogleProvider(record.providerKey)) {
    if (!apiKey) {
      return {
        ok: false,
        message: 'No API key configured for this Google AI connection.',
        discoveredModels: [],
      };
    }
    try {
      const ai = new GoogleGenAI({
        apiKey,
        httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
      });

      let models = record.models;
      let listWarning = '';
      try {
        const discovered = await discoverGoogleModels(ai, record.models);
        if (discovered.length > 0) {
          models = discovered;
          await store.replaceModels(record.connectionId, discovered);
        }
      } catch (err) {
        listWarning = ` Model list failed: ${
          err instanceof Error ? err.message : 'unknown error'
        }.`;
      }

      const testModel =
        models.find((m) => m.isPrimary && m.enabled)?.modelId ||
        models.find((m) => m.enabled)?.modelId ||
        models[0]?.modelId ||
        env.GEMINI_TEXT_MODEL ||
        'gemini-2.5-flash';

      const resp = await ai.models.generateContent({
        model: testModel,
        contents: 'Reply with OK.',
      });

      if (models.length === 0) {
        models = [
          {
            modelId: testModel,
            displayName: testModel,
            enabled: true,
            isPrimary: true,
            discoveredAt: new Date().toISOString(),
          },
        ];
        await store.replaceModels(record.connectionId, models);
      }

      return {
        ok: Boolean(resp.text !== undefined),
        message: `Connected to Google AI (${testModel}). ${models.length} model(s) available.${listWarning}`,
        discoveredModels: models.map((m) => ({
          modelId: m.modelId,
          displayName: m.displayName || m.modelId,
          enabled: m.enabled,
          isPrimary: m.isPrimary,
          discoveredAt: m.discoveredAt,
        })),
      };
    } catch (err) {
      return {
        ok: false,
        message:
          err instanceof Error ? err.message : 'Google AI connection failed',
        discoveredModels: [],
      };
    }
  }

  // Standard OpenAI-compatible or Anthropic provider check via @tuanmjnh/tm-ai-client
  try {
    const knownInfo = providerInfo(record.providerKey);
    const catalogDef = knownInfo
      ? null
      : await getProviderDefinition('ai', record.providerKey);
    const allowKeyless = Boolean(
      knownInfo?.keyless ||
        catalogDef?.fields.find((f) => f.key === 'apiKey')?.required === false
    );
    const client = createAIClient({
      endpoint: {
        provider: knownInfo ? record.providerKey : 'custom_openai',
        baseUrl:
          record.baseUrl ||
          knownInfo?.defaultBaseUrl ||
          catalogDef?.defaultValues?.baseUrl ||
          '',
        apiKey: apiKey || undefined,
        mode: 'app',
      },
      timeoutMs: 12000,
      allowKeyless,
    });

    const listRes = await client.listModels();
    const now = new Date().toISOString();
    const existingById = new Map(record.models.map((m) => [m.modelId, m]));
    const merged: StoredAIModel[] = listRes.models.map((m, idx) => {
      const prev = existingById.get(m.id);
      return {
        modelId: m.id,
        displayName: m.label || m.id,
        enabled: prev ? prev.enabled : idx < 5,
        isPrimary: prev ? prev.isPrimary : idx === 0,
        discoveredAt: now,
      };
    });

    if (merged.length > 0) {
      await store.replaceModels(record.connectionId, merged);
    }

    return {
      ok: true,
      message: `Connected successfully (${listRes.count} model(s) discovered).`,
      discoveredModels: merged.map((m) => ({
        modelId: m.modelId,
        displayName: m.displayName || m.modelId,
        enabled: m.enabled,
        isPrimary: m.isPrimary,
        discoveredAt: m.discoveredAt,
      })),
    };
  } catch (err) {
    return {
      ok: false,
      message: err instanceof Error ? err.message : 'Provider connection test failed',
      discoveredModels: [],
    };
  }
}

/**
 * Runs a provider health check, measures round-trip latency and persists the
 * outcome so the admin list can show health without re-testing every reload.
 */
export async function testAIConnection(connectionId: string): Promise<{
  ok: boolean;
  message: string;
  discoveredModels: AIProviderModelView[];
  latencyMs: number;
  testedAt: string;
}> {
  const startedAt = Date.now();
  const outcome = await runAIConnectionTest(connectionId);
  const latencyMs = Math.max(0, Date.now() - startedAt);
  const testedAt = new Date().toISOString();

  if (!outcome.connectionMissing) {
    try {
      await recordAIHealth({
        connectionId,
        ok: outcome.ok,
        testedAt,
        message: outcome.message,
        latencyMs,
      });
    } catch (err) {
      console.warn('[AI Manager] recordAIHealth failed (non-fatal):', err);
    }
  }

  return {
    ok: outcome.ok,
    message: outcome.message,
    discoveredModels: outcome.discoveredModels,
    latencyMs,
    testedAt,
  };
}

// ---------- AI Content Studio Structured Generators ----------

const generatedPackageDraftSchema = z.object({
  topicSlug: z.string().min(2).max(40),
  titleLearning: z.string().min(2).max(80),
  titleExplanation: z.string().min(2).max(80),
  summaryLearning: z.string().min(5).max(240),
  summaryExplanation: z.string().min(5).max(240),
  concepts: z
    .array(
      z.object({
        slug: z.string().min(2).max(32),
        termLearning: z.string().min(1).max(60),
        exampleLearning: z.string().min(3).max(160),
        explanationLearning: z.string().min(3).max(160),
        pronunciationGuide: z.string().max(60).optional(),
        termExplanation: z.string().min(1).max(60),
        exampleExplanation: z.string().min(3).max(160),
        explanationNative: z.string().min(3).max(160),
      })
    )
    .min(3)
    .max(5),
});

const generatedStoryDraftSchema = z.object({
  titleLearning: z.string().min(2).max(90),
  titleExplanation: z.string().min(2).max(90),
  summaryLearning: z.string().min(5).max(240),
  summaryExplanation: z.string().min(5).max(240),
  segments: z
    .array(
      z.object({
        textLearning: z.string().min(5).max(220),
        textExplanation: z.string().min(5).max(220),
        explanationNote: z.string().min(5).max(220),
        explanationNoteLearning: z.string().min(5).max(220),
      })
    )
    .min(3)
    .max(6),
});

function sanitizeSlug(raw: string): string {
  return (
    raw
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 32) || 'topic'
  );
}

async function runTextJsonCompletion(input: {
  systemPrompt: string;
  userPrompt: string;
  connectionId?: string;
  modelOverride?: string;
  geminiSchema?: Record<string, unknown>;
}): Promise<{ jsonText: string; providerUsed: string; modelUsed: string }> {
  const store = await getStore();
  const archiveMap = await getAiArchiveMap();
  const connections = (await store.listConnections()).filter(
    (c) =>
      c.enabled &&
      !archiveMap.get(c.connectionId) &&
      !isChromeLocalProvider(c.providerKey)
  );

  const chosen = input.connectionId
    ? connections.find((c) => c.connectionId === input.connectionId)
    : connections.find((c) => c.apiKeyCipher) ?? connections[0];

  if (chosen) {
    const apiKey = await openConnectionKey(chosen);
    const chosenModel =
      input.modelOverride ||
      chosen.models.find((m) => m.isPrimary && m.enabled)?.modelId ||
      chosen.models.find((m) => m.enabled)?.modelId ||
      env.GEMINI_TEXT_MODEL ||
      'gemini-2.5-flash';

    if (isGoogleProvider(chosen.providerKey) && apiKey) {
      const ai = new GoogleGenAI({
        apiKey,
        httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
      });
      const resp = await ai.models.generateContent({
        model: chosenModel,
        contents: input.userPrompt,
        config: {
          systemInstruction: input.systemPrompt,
          responseMimeType: 'application/json',
          ...(input.geminiSchema ? { responseSchema: input.geminiSchema } : {}),
        },
      });
      return {
        jsonText: (resp.text ?? '').trim(),
        providerUsed: chosen.providerKey,
        modelUsed: chosenModel,
      };
    }

    const knownInfo = providerInfo(chosen.providerKey);
    const catalogDef = knownInfo
      ? null
      : await getProviderDefinition('ai', chosen.providerKey);
    const allowKeyless = Boolean(
      knownInfo?.keyless ||
        catalogDef?.fields.find((f) => f.key === 'apiKey')?.required === false
    );
    const client = createAIClient({
      endpoint: {
        provider: knownInfo ? chosen.providerKey : 'custom_openai',
        baseUrl:
          chosen.baseUrl ||
          knownInfo?.defaultBaseUrl ||
          catalogDef?.defaultValues?.baseUrl ||
          '',
        apiKey: apiKey || undefined,
        mode: 'app',
        model: chosenModel,
      },
      timeoutMs: 30000,
      allowKeyless,
    });

    const result = await client.chat({
      model: chosenModel,
      jsonMode: true,
      messages: [
        { role: 'system', content: input.systemPrompt },
        { role: 'user', content: input.userPrompt },
      ],
    });
    return {
      jsonText: result.content.trim(),
      providerUsed: chosen.providerKey,
      modelUsed: result.model || chosenModel,
    };
  }

  // Server-side env fallback using GEMINI_API_KEY
  const fallbackKey = env.GEMINI_API_KEY.trim();
  if (!fallbackKey) {
    throw new Error(
      'No AI Provider configured yet. Add a provider in AI Providers or set GEMINI_API_KEY on the server.'
    );
  }

  const fallbackModel =
    input.modelOverride || env.GEMINI_TEXT_MODEL || 'gemini-2.5-flash';
  const ai = new GoogleGenAI({
    apiKey: fallbackKey,
    httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
  });
  const resp = await ai.models.generateContent({
    model: fallbackModel,
    contents: input.userPrompt,
    config: {
      systemInstruction: input.systemPrompt,
      responseMimeType: 'application/json',
      ...(input.geminiSchema ? { responseSchema: input.geminiSchema } : {}),
    },
  });

  return {
    jsonText: (resp.text ?? '').trim(),
    providerUsed: 'google_ai (env)',
    modelUsed: fallbackModel,
  };
}

function extractJsonObject(raw: string): unknown {
  const cleaned = raw
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/\s*```$/i, '')
    .trim();
  return JSON.parse(cleaned);
}

export async function generateLearningPackageDraft(input: {
  topic: string;
  learningLocale: string;
  explanationLocale: string;
  ageBand?: string;
  connectionId?: string;
  modelOverride?: string;
}): Promise<{
  draft: CmsLearningPackage;
  providerUsed: string;
  modelUsed: string;
}> {
  const targetAgeGroup =
    (input.ageBand ? await getAgeGroupById(input.ageBand) : null) ??
    DEFAULT_AGE_GROUPS[0];
  const audienceDesc = `${targetAgeGroup.displayNames.en} (${targetAgeGroup.gradeRange.en}, CEFR ${targetAgeGroup.cefrRange})`;

  const systemPrompt = `You are a multilingual curriculum designer for TM-Lingo designing for ${audienceDesc}. Output ONLY valid JSON matching the requested schema. Adapt vocabulary complexity, tone, and sentence length to fit ${audienceDesc}.`;

  const userPrompt = `Create a vocabulary learning package for ${audienceDesc} on the topic "${input.topic}".
Target learning language locale: "${input.learningLocale}".
Explanation language locale: "${input.explanationLocale}".
Generate 3 vocabulary concepts. Return JSON with fields:
{
  "topicSlug": "short-english-slug",
  "titleLearning": "short title in ${input.learningLocale}",
  "titleExplanation": "short title in ${input.explanationLocale}",
  "summaryLearning": "1 gentle sentence in ${input.learningLocale}",
  "summaryExplanation": "1 gentle sentence in ${input.explanationLocale}",
  "concepts": [
    {
      "slug": "word-slug",
      "termLearning": "word in ${input.learningLocale}",
      "exampleLearning": "short child-friendly sentence in ${input.learningLocale}",
      "explanationLearning": "simple description in ${input.learningLocale}",
      "pronunciationGuide": "simple syllable hint",
      "termExplanation": "word in ${input.explanationLocale}",
      "exampleExplanation": "matching sentence in ${input.explanationLocale}",
      "explanationNative": "simple child-friendly explanation in ${input.explanationLocale}"
    }
  ]
}`;

  const geminiSchema = {
    type: Type.OBJECT,
    properties: {
      topicSlug: { type: Type.STRING },
      titleLearning: { type: Type.STRING },
      titleExplanation: { type: Type.STRING },
      summaryLearning: { type: Type.STRING },
      summaryExplanation: { type: Type.STRING },
      concepts: {
        type: Type.ARRAY,
        items: {
          type: Type.OBJECT,
          properties: {
            slug: { type: Type.STRING },
            termLearning: { type: Type.STRING },
            exampleLearning: { type: Type.STRING },
            explanationLearning: { type: Type.STRING },
            pronunciationGuide: { type: Type.STRING },
            termExplanation: { type: Type.STRING },
            exampleExplanation: { type: Type.STRING },
            explanationNative: { type: Type.STRING },
          },
        },
      },
    },
  };

  const { jsonText, providerUsed, modelUsed } = await runTextJsonCompletion({
    systemPrompt,
    userPrompt,
    connectionId: input.connectionId,
    modelOverride: input.modelOverride,
    geminiSchema,
  });

  const parsed = generatedPackageDraftSchema.parse(extractJsonObject(jsonText));
  const now = new Date().toISOString();
  const topicSlug = sanitizeSlug(parsed.topicSlug || input.topic);
  const pkgId = `lp-${topicSlug}-${Date.now().toString(36).slice(-4)}`;
  const fallbackAssets = ['img-apple', 'img-banana', 'img-orange', 'img-story-fruit-market'];

  const concepts = parsed.concepts.map((c, idx) => ({
    conceptId: `${topicSlug}.${sanitizeSlug(c.slug)}`,
    schemaVersion: 1,
    assetRef: fallbackAssets[idx % fallbackAssets.length],
    localizations: {
      [input.learningLocale]: {
        term: c.termLearning,
        example: c.exampleLearning,
        explanation: c.explanationLearning,
        pronunciationGuide: c.pronunciationGuide || undefined,
      },
      [input.explanationLocale]: {
        term: c.termExplanation,
        example: c.exampleExplanation,
        explanation: c.explanationNative,
      },
    },
  }));

  const draft: CmsLearningPackage = {
    id: pkgId,
    schemaVersion: 1,
    topicId: `topic.${topicSlug}`,
    ageBand: [targetAgeGroup.id],
    learningLevel: targetAgeGroup.defaultLearningLevel,
    learningLocales: [input.learningLocale],
    explanationLocales: Array.from(
      new Set([input.explanationLocale, input.learningLocale])
    ),
    availableExperienceModes: targetAgeGroup.uiProfile.recommendedModes,
    titles: {
      [input.learningLocale]: parsed.titleLearning,
      [input.explanationLocale]: parsed.titleExplanation,
    },
    summaries: {
      [input.learningLocale]: parsed.summaryLearning,
      [input.explanationLocale]: parsed.summaryExplanation,
    },
    conceptCount: concepts.length,
    concepts,
    status: 'draft',
    createdAt: now,
    updatedAt: now,
    publishedSnapshotId: null,
  };

  return { draft, providerUsed, modelUsed };
}

export async function generateStoryDraft(input: {
  topic: string;
  learningLocale: string;
  explanationLocale: string;
  ageBand?: string;
  learningPackageId?: string;
  connectionId?: string;
  modelOverride?: string;
}): Promise<{
  draft: StoryBook;
  providerUsed: string;
  modelUsed: string;
}> {
  const targetAgeGroup =
    (input.ageBand ? await getAgeGroupById(input.ageBand) : null) ??
    DEFAULT_AGE_GROUPS[0];
  const audienceDesc = `${targetAgeGroup.displayNames.en} (${targetAgeGroup.gradeRange.en}, CEFR ${targetAgeGroup.cefrRange})`;

  const systemPrompt = `You are a multilingual educational storyteller for TM-Lingo writing for ${audienceDesc}. Output ONLY valid JSON. Match vocabulary depth, narrative style, and sentence structure to ${audienceDesc}.`;

  const userPrompt = `Write a 4-page illustrated reading story for ${audienceDesc} about "${input.topic}".
Primary narration language: "${input.learningLocale}".
Secondary/explanation language: "${input.explanationLocale}".
Return JSON with:
{
  "titleLearning": "title in ${input.learningLocale}",
  "titleExplanation": "title in ${input.explanationLocale}",
  "summaryLearning": "1 sentence summary in ${input.learningLocale}",
  "summaryExplanation": "1 sentence summary in ${input.explanationLocale}",
  "segments": [
    {
      "textLearning": "1-2 short sentences in ${input.learningLocale}",
      "textExplanation": "1-2 short sentences in ${input.explanationLocale}",
      "explanationNote": "parent tip in ${input.explanationLocale}",
      "explanationNoteLearning": "parent tip in ${input.learningLocale}"
    }
  ]
}`;

  const geminiSchema = {
    type: Type.OBJECT,
    properties: {
      titleLearning: { type: Type.STRING },
      titleExplanation: { type: Type.STRING },
      summaryLearning: { type: Type.STRING },
      summaryExplanation: { type: Type.STRING },
      segments: {
        type: Type.ARRAY,
        items: {
          type: Type.OBJECT,
          properties: {
            textLearning: { type: Type.STRING },
            textExplanation: { type: Type.STRING },
            explanationNote: { type: Type.STRING },
            explanationNoteLearning: { type: Type.STRING },
          },
        },
      },
    },
  };

  const { jsonText, providerUsed, modelUsed } = await runTextJsonCompletion({
    systemPrompt,
    userPrompt,
    connectionId: input.connectionId,
    modelOverride: input.modelOverride,
    geminiSchema,
  });

  const parsed = generatedStoryDraftSchema.parse(extractJsonObject(jsonText));
  const now = new Date().toISOString();
  const slug = sanitizeSlug(input.topic);
  const assets = ['img-story-fruit-market', 'img-apple', 'img-banana', 'img-orange'];

  const draft: StoryBook = {
    id: `story-${slug}-${Date.now().toString(36).slice(-4)}`,
    schemaVersion: 1,
    learningPackageId: input.learningPackageId || 'lp-fruits-a1',
    ageBands: [targetAgeGroup.id],
    coverAssetRef: 'img-story-fruit-market',
    availableLocales: Array.from(
      new Set([input.learningLocale, input.explanationLocale])
    ),
    availableExplanationLocales: Array.from(
      new Set([input.explanationLocale, input.learningLocale])
    ),
    titles: {
      [input.learningLocale]: parsed.titleLearning,
      [input.explanationLocale]: parsed.titleExplanation,
    },
    summaries: {
      [input.learningLocale]: parsed.summaryLearning,
      [input.explanationLocale]: parsed.summaryExplanation,
    },
    segments: parsed.segments.map((seg, idx) => ({
      id: `seg-${String(idx + 1).padStart(2, '0')}`,
      order: idx + 1,
      assetRef: assets[idx % assets.length],
      textByLocale: {
        [input.learningLocale]: seg.textLearning,
        [input.explanationLocale]: seg.textExplanation,
      },
      explanationByLocale: {
        [input.explanationLocale]: seg.explanationNote,
        [input.learningLocale]: seg.explanationNoteLearning,
      },
    })),
    status: 'draft',
    updatedAt: now,
  };

  return { draft, providerUsed, modelUsed };
}

// ---------- Gemini TTS Voice Synthesis (gemini-3.8-flash-lite-tts) ----------

function ensureWavBuffer(raw: Buffer, mimeType?: string): Buffer {
  // Gemini 3.8 unary TTS returns a complete RIFF WAV file; only wrap if headerless PCM is returned.
  if (
    raw.length >= 12 &&
    raw[0] === 0x52 &&
    raw[1] === 0x49 &&
    raw[2] === 0x46 &&
    raw[3] === 0x46
  ) {
    return raw;
  }

  let sampleRate = 24000;
  const rateMatch = (mimeType || '').match(/rate=(\d+)/i);
  if (rateMatch) {
    const parsed = Number.parseInt(rateMatch[1], 10);
    if (Number.isFinite(parsed) && parsed >= 8000 && parsed <= 96000) {
      sampleRate = parsed;
    }
  }

  const numChannels = 1;
  const bitsPerSample = 16;
  const byteRate = (sampleRate * numChannels * bitsPerSample) / 8;
  const blockAlign = (numChannels * bitsPerSample) / 8;
  const header = Buffer.alloc(44);
  header.write('RIFF', 0, 'ascii');
  header.writeUInt32LE(36 + raw.length, 4);
  header.write('WAVE', 8, 'ascii');
  header.write('fmt ', 12, 'ascii');
  header.writeUInt32LE(16, 16);
  header.writeUInt16LE(1, 20); // PCM
  header.writeUInt16LE(numChannels, 22);
  header.writeUInt32LE(sampleRate, 24);
  header.writeUInt32LE(byteRate, 28);
  header.writeUInt16LE(blockAlign, 32);
  header.writeUInt16LE(bitsPerSample, 34);
  header.write('data', 36, 'ascii');
  header.writeUInt32LE(raw.length, 40);
  return Buffer.concat([header, raw]);
}

export async function getGoogleTtsConfigStatus(): Promise<{
  available: boolean;
  source: 'provider' | 'env' | 'none';
  providerName?: string;
  model: string;
}> {
  const store = await getStore();
  const archiveMap = await getAiArchiveMap();
  const activeGoogle = (await store.listConnections()).find(
    (c) =>
      c.enabled &&
      !archiveMap.get(c.connectionId) &&
      isGoogleProvider(c.providerKey) &&
      Boolean(c.apiKeyCipher)
  );
  if (activeGoogle) {
    return {
      available: true,
      source: 'provider',
      providerName:
        providerDisplayName(activeGoogle.providerKey) ||
        activeGoogle.connectionId,
      model: 'gemini-3.8-flash-lite-tts',
    };
  }
  if (env.GEMINI_API_KEY.trim()) {
    return {
      available: true,
      source: 'env',
      providerName: 'GEMINI_API_KEY (env)',
      model: 'gemini-3.8-flash-lite-tts',
    };
  }
  return {
    available: false,
    source: 'none',
    model: 'gemini-3.8-flash-lite-tts',
  };
}

export async function generateSpeechAudio(input: {
  text: string;
  locale: string;
  voiceName?: 'Kore' | 'Puck' | 'Zephyr' | 'Charon' | 'Fenrir';
  style?: string;
}): Promise<{
  wavBuffer: Buffer;
  mimeType: 'audio/wav';
  providerUsed: string;
  modelUsed: string;
}> {
  const store = await getStore();
  const archiveMap = await getAiArchiveMap();
  const activeGoogle = (await store.listConnections()).find(
    (c) =>
      c.enabled &&
      !archiveMap.get(c.connectionId) &&
      isGoogleProvider(c.providerKey) &&
      Boolean(c.apiKeyCipher)
  );

  const candidateKeys: Array<{ key: string; providerUsed: string }> = [];
  if (activeGoogle) {
    const dbKey = (await openConnectionKey(activeGoogle)).trim();
    if (dbKey) {
      candidateKeys.push({ key: dbKey, providerUsed: activeGoogle.providerKey });
    }
  }
  const envKey = env.GEMINI_API_KEY.trim();
  if (envKey && !candidateKeys.some((c) => c.key === envKey)) {
    candidateKeys.push({ key: envKey, providerUsed: 'google_ai (env)' });
  }

  if (candidateKeys.length === 0) {
    throw new Error(
      'No Google AI key configured for TTS. Add a Google AI provider or set GEMINI_API_KEY.'
    );
  }

  const modelUsed = 'gemini-3.8-flash-lite-tts';
  const voiceName = input.voiceName || 'Kore';
  const stylePrompt =
    input.style ||
    (input.locale.startsWith('vi')
      ? 'Warm, natural, articulate Vietnamese narrator and educator for students'
      : 'Warm, natural, articulate bilingual educator and storyteller, clear and friendly');

  let lastError: unknown = null;
  for (const candidate of candidateKeys) {
    try {
      const ai = new GoogleGenAI({
        apiKey: candidate.key,
        httpOptions: {
          apiVersion: 'v1beta',
          headers: { 'User-Agent': 'aistudio-build' },
        },
      });

      const response = await ai.models.generateContent({
        model: modelUsed,
        contents: [
          {
            role: 'user',
            parts: [
              {
                text: input.text.trim(),
                speechMetadata: {
                  style: stylePrompt,
                },
              },
            ],
          },
        ],
        config: {
          responseModalities: ['AUDIO'],
          speechConfig: {
            voiceConfig: {
              prebuiltVoiceConfig: { voiceName },
            },
          },
        },
      });

      const inlinePart =
        response.candidates?.[0]?.content?.parts?.[0]?.inlineData;
      const base64Audio = inlinePart?.data;
      if (!base64Audio) {
        throw new Error('Gemini TTS did not return audio data.');
      }

      const rawBuffer = Buffer.from(base64Audio, 'base64');
      const wavBuffer = ensureWavBuffer(rawBuffer, inlinePart?.mimeType);

      return {
        wavBuffer,
        mimeType: 'audio/wav',
        providerUsed: candidate.providerUsed,
        modelUsed,
      };
    } catch (err) {
      lastError = err;
    }
  }

  throw lastError instanceof Error
    ? lastError
    : new Error('Gemini TTS synthesis failed.');
}

// ---------- Gemini AI Illustration Generation (gemini-3.1-flash-lite-image) ----------

export type IllustrationStyle =
  | 'storybook'
  | 'flashcard'
  | 'watercolor'
  | 'flat-vector';

export type IllustrationAspectRatio = '1:1' | '4:3' | '3:4' | '16:9';

const ILLUSTRATION_STYLE_PROMPTS: Record<IllustrationStyle, string> = {
  storybook:
    'Warm editorial children picture-book illustration, soft textured lighting, charming expressive details, cozy color palette, clean composition',
  flashcard:
    'Clean educational vocabulary flashcard illustration, single clear subject centered on a soft minimal pastel studio backdrop, crisp silhouette, easy to recognize at a glance',
  watercolor:
    'Gentle hand-painted watercolor and gouache illustration on warm cream paper texture, delicate washes, inviting storybook atmosphere',
  'flat-vector':
    'Modern rounded flat vector illustration for K-12 learning app, balanced geometric shapes, harmonious colors, friendly uncluttered layout',
};

function formatGeminiImageError(err: unknown): string {
  const raw = err instanceof Error ? err.message : String(err ?? 'Image generation failed');
  if (/RESOURCE_EXHAUSTED|429|quota/i.test(raw)) {
    return 'Gemini image generation quota exceeded or requires a billing-enabled API key. Select a paid API key in Settings > Secrets or try again later.';
  }
  if (/PERMISSION_DENIED|403|API_KEY_INVALID|400/i.test(raw)) {
    return 'Gemini API key was rejected for image generation. Please check your selected API key in Settings > Secrets.';
  }
  return raw;
}

export async function generateIllustrationImage(input: {
  prompt: string;
  style?: IllustrationStyle;
  aspectRatio?: IllustrationAspectRatio;
  ageBand?: string;
}): Promise<{
  imageBuffer: Buffer;
  mimeType: 'image/png' | 'image/jpeg' | 'image/webp';
  extension: 'png' | 'jpg' | 'webp';
  providerUsed: string;
  modelUsed: string;
}> {
  const store = await getStore();
  const archiveMap = await getAiArchiveMap();
  const activeGoogle = (await store.listConnections()).find(
    (c) =>
      c.enabled &&
      !archiveMap.get(c.connectionId) &&
      isGoogleProvider(c.providerKey) &&
      Boolean(c.apiKeyCipher)
  );

  let apiKey = '';
  let providerUsed = 'google_ai (env)';
  if (activeGoogle) {
    apiKey = await openConnectionKey(activeGoogle);
    providerUsed = activeGoogle.providerKey;
  } else {
    apiKey = env.GEMINI_API_KEY.trim();
  }

  if (!apiKey) {
    throw new Error(
      'No Google AI key configured for image generation. Add a Google AI provider or configure GEMINI_API_KEY in Settings > Secrets.'
    );
  }

  const ai = new GoogleGenAI({
    apiKey,
    httpOptions: {
      apiVersion: 'v1beta',
      headers: { 'User-Agent': 'aistudio-build' },
    },
  });

  const modelUsed = 'gemini-3.1-flash-lite-image';
  const style: IllustrationStyle = input.style ?? 'storybook';
  const aspectRatio: IllustrationAspectRatio = input.aspectRatio ?? '4:3';
  const audienceHint = input.ageBand
    ? `Suitable for learners aged ${input.ageBand}.`
    : 'Suitable and safe for K-12 children and families.';

  const fullPrompt = [
    ILLUSTRATION_STYLE_PROMPTS[style],
    `Subject: ${input.prompt.trim()}`,
    audienceHint,
    'Strict rule: Do NOT render any text, letters, numbers, labels, captions, or watermarks inside the image.',
  ].join('\n');

  let response;
  try {
    response = await ai.models.generateContent({
      model: modelUsed,
      contents: {
        parts: [{ text: fullPrompt }],
      },
      config: {
        imageConfig: {
          aspectRatio,
        },
      },
    });
  } catch (err) {
    throw new Error(formatGeminiImageError(err));
  }

  const parts = response.candidates?.[0]?.content?.parts ?? [];
  let base64Image: string | null = null;
  let detectedMime = 'image/png';

  for (const part of parts) {
    if (part.inlineData?.data) {
      base64Image = part.inlineData.data;
      if (part.inlineData.mimeType) {
        detectedMime = part.inlineData.mimeType.toLowerCase();
      }
      break;
    }
  }

  if (!base64Image) {
    throw new Error(
      'Gemini did not return an image for this prompt. Try describing a concrete visual scene.'
    );
  }

  const imageBuffer = Buffer.from(base64Image, 'base64');
  if (imageBuffer.length === 0) {
    throw new Error('Generated image payload was empty.');
  }
  if (imageBuffer.length > 10 * 1024 * 1024) {
    throw new Error('Generated image exceeded the 10MB media limit.');
  }

  let mimeType: 'image/png' | 'image/jpeg' | 'image/webp' = 'image/png';
  let extension: 'png' | 'jpg' | 'webp' = 'png';
  if (detectedMime.includes('jpeg') || detectedMime.includes('jpg')) {
    mimeType = 'image/jpeg';
    extension = 'jpg';
  } else if (detectedMime.includes('webp')) {
    mimeType = 'image/webp';
    extension = 'webp';
  }

  return {
    imageBuffer,
    mimeType,
    extension,
    providerUsed,
    modelUsed,
  };
}

// ---------- Cross-Locale AI Adaptation (Locale Independence) ----------

const adaptedPackageSchema = z.object({
  titleTarget: z.string().min(1).max(90),
  summaryTarget: z.string().min(3).max(260),
  concepts: z
    .array(
      z.object({
        conceptId: z.string().min(1),
        term: z.string().min(1).max(60),
        example: z.string().min(2).max(180),
        explanation: z.string().min(2).max(180),
        pronunciationGuide: z.string().max(60).optional(),
      })
    )
    .min(1),
});

export async function adaptPackageToLocale(input: {
  pkg: CmsLearningPackage;
  sourceLocale: string;
  targetLocale: string;
  connectionId?: string;
  modelOverride?: string;
}): Promise<{
  updated: CmsLearningPackage;
  providerUsed: string;
  modelUsed: string;
}> {
  const srcTitle =
    input.pkg.titles[input.sourceLocale] ||
    input.pkg.titles.en ||
    Object.values(input.pkg.titles)[0] ||
    input.pkg.id;
  const srcSummary =
    input.pkg.summaries[input.sourceLocale] ||
    input.pkg.summaries.en ||
    Object.values(input.pkg.summaries)[0] ||
    '';

  const sourceConcepts = input.pkg.concepts.map((c) => {
    const loc =
      c.localizations[input.sourceLocale] ||
      c.localizations.en ||
      Object.values(c.localizations)[0];
    return {
      conceptId: c.conceptId,
      term: loc?.term ?? c.conceptId,
      example: loc?.example ?? '',
      explanation: loc?.explanation ?? '',
    };
  });

  const systemPrompt =
    'You are an early-childhood (ages 3-5) multilingual localization specialist for TM-Lingo. Culturally adapt vocabulary and short sentences naturally into the target locale without changing conceptIds. Output ONLY valid JSON.';

  const userPrompt = `Adapt this early-childhood vocabulary package from "${input.sourceLocale}" into target locale "${input.targetLocale}".
Source Title: ${JSON.stringify(srcTitle)}
Source Summary: ${JSON.stringify(srcSummary)}
Source Concepts: ${JSON.stringify(sourceConcepts)}

Return JSON:
{
  "titleTarget": "short natural title in ${input.targetLocale}",
  "summaryTarget": "1 gentle sentence summary in ${input.targetLocale}",
  "concepts": [
    {
      "conceptId": "exact conceptId from source",
      "term": "natural word in ${input.targetLocale}",
      "example": "short child-friendly sentence in ${input.targetLocale}",
      "explanation": "simple warm description in ${input.targetLocale}",
      "pronunciationGuide": "optional easy phonetic guide"
    }
  ]
}`;

  const geminiSchema = {
    type: Type.OBJECT,
    properties: {
      titleTarget: { type: Type.STRING },
      summaryTarget: { type: Type.STRING },
      concepts: {
        type: Type.ARRAY,
        items: {
          type: Type.OBJECT,
          properties: {
            conceptId: { type: Type.STRING },
            term: { type: Type.STRING },
            example: { type: Type.STRING },
            explanation: { type: Type.STRING },
            pronunciationGuide: { type: Type.STRING },
          },
        },
      },
    },
  };

  const { jsonText, providerUsed, modelUsed } = await runTextJsonCompletion({
    systemPrompt,
    userPrompt,
    connectionId: input.connectionId,
    modelOverride: input.modelOverride,
    geminiSchema,
  });

  const parsed = adaptedPackageSchema.parse(extractJsonObject(jsonText));
  const adaptedById = new Map(parsed.concepts.map((c) => [c.conceptId, c]));

  const updated: CmsLearningPackage = {
    ...input.pkg,
    learningLocales: Array.from(
      new Set([...input.pkg.learningLocales, input.targetLocale])
    ),
    explanationLocales: Array.from(
      new Set([...input.pkg.explanationLocales, input.targetLocale])
    ),
    titles: {
      ...input.pkg.titles,
      [input.targetLocale]: parsed.titleTarget,
    },
    summaries: {
      ...input.pkg.summaries,
      [input.targetLocale]: parsed.summaryTarget,
    },
    concepts: input.pkg.concepts.map((concept, idx) => {
      const match =
        adaptedById.get(concept.conceptId) ?? parsed.concepts[idx];
      if (!match) return concept;
      return {
        ...concept,
        localizations: {
          ...concept.localizations,
          [input.targetLocale]: {
            term: match.term,
            example: match.example,
            explanation: match.explanation,
            pronunciationGuide: match.pronunciationGuide || undefined,
          },
        },
      };
    }),
    updatedAt: new Date().toISOString(),
  };

  return { updated, providerUsed, modelUsed };
}

const adaptedStorySchema = z.object({
  titleTarget: z.string().min(1).max(100),
  summaryTarget: z.string().min(3).max(260),
  segments: z
    .array(
      z.object({
        id: z.string().min(1),
        text: z.string().min(3).max(260),
        explanation: z.string().min(3).max(260),
      })
    )
    .min(1),
});

export async function adaptStoryToLocale(input: {
  story: StoryBook;
  sourceLocale: string;
  targetLocale: string;
  connectionId?: string;
  modelOverride?: string;
}): Promise<{
  updated: StoryBook;
  providerUsed: string;
  modelUsed: string;
}> {
  const srcTitle =
    input.story.titles[input.sourceLocale] ||
    input.story.titles.en ||
    Object.values(input.story.titles)[0] ||
    input.story.id;
  const srcSummary =
    input.story.summaries[input.sourceLocale] ||
    input.story.summaries.en ||
    Object.values(input.story.summaries)[0] ||
    '';

  const sourceSegments = input.story.segments.map((seg) => ({
    id: seg.id,
    text:
      seg.textByLocale[input.sourceLocale] ||
      seg.textByLocale.en ||
      Object.values(seg.textByLocale)[0] ||
      '',
    explanation:
      seg.explanationByLocale[input.sourceLocale] ||
      seg.explanationByLocale.en ||
      Object.values(seg.explanationByLocale)[0] ||
      '',
  }));

  const systemPrompt =
    'You are an early-childhood (ages 3-5) picture-book translator and adapter for TM-Lingo. Keep narration warm, gentle, natural, and concise in the target locale. Preserve exact segment IDs. Output ONLY valid JSON.';

  const userPrompt = `Adapt this picture-book story from "${input.sourceLocale}" into target locale "${input.targetLocale}".
Source Title: ${JSON.stringify(srcTitle)}
Source Summary: ${JSON.stringify(srcSummary)}
Source Segments: ${JSON.stringify(sourceSegments)}

Return JSON:
{
  "titleTarget": "natural title in ${input.targetLocale}",
  "summaryTarget": "1 gentle sentence summary in ${input.targetLocale}",
  "segments": [
    {
      "id": "exact segment id from source",
      "text": "natural 1-2 sentence narration in ${input.targetLocale}",
      "explanation": "gentle parent note in ${input.targetLocale}"
    }
  ]
}`;

  const geminiSchema = {
    type: Type.OBJECT,
    properties: {
      titleTarget: { type: Type.STRING },
      summaryTarget: { type: Type.STRING },
      segments: {
        type: Type.ARRAY,
        items: {
          type: Type.OBJECT,
          properties: {
            id: { type: Type.STRING },
            text: { type: Type.STRING },
            explanation: { type: Type.STRING },
          },
        },
      },
    },
  };

  const { jsonText, providerUsed, modelUsed } = await runTextJsonCompletion({
    systemPrompt,
    userPrompt,
    connectionId: input.connectionId,
    modelOverride: input.modelOverride,
    geminiSchema,
  });

  const parsed = adaptedStorySchema.parse(extractJsonObject(jsonText));
  const segById = new Map(parsed.segments.map((s) => [s.id, s]));

  const updated: StoryBook = {
    ...input.story,
    availableLocales: Array.from(
      new Set([...input.story.availableLocales, input.targetLocale])
    ),
    availableExplanationLocales: Array.from(
      new Set([...input.story.availableExplanationLocales, input.targetLocale])
    ),
    titles: {
      ...input.story.titles,
      [input.targetLocale]: parsed.titleTarget,
    },
    summaries: {
      ...input.story.summaries,
      [input.targetLocale]: parsed.summaryTarget,
    },
    segments: input.story.segments.map((seg, idx) => {
      const match = segById.get(seg.id) ?? parsed.segments[idx];
      if (!match) return seg;
      return {
        ...seg,
        textByLocale: {
          ...seg.textByLocale,
          [input.targetLocale]: match.text,
        },
        explanationByLocale: {
          ...seg.explanationByLocale,
          [input.targetLocale]: match.explanation,
        },
      };
    }),
    updatedAt: new Date().toISOString(),
  };

  return { updated, providerUsed, modelUsed };
}

// ---------- Child Safety & Age-Readiness Review Provider ----------

const safetyReviewSchema = z.object({
  passed: z.boolean(),
  score: z.number().min(0).max(100),
  ageReadiness: z.enum(['excellent', 'good', 'needs_revision']),
  summary: z.string().min(5).max(320),
  checks: z
    .array(
      z.object({
        criterion: z.string().min(2).max(80),
        passed: z.boolean(),
        note: z.string().min(2).max(200),
      })
    )
    .min(3)
    .max(6),
  suggestions: z.array(z.string().min(2).max(200)).max(5),
});

export async function runChildSafetyReview(input: {
  entityType: 'package' | 'story';
  item: CmsLearningPackage | StoryBook;
  responseLocale?: string;
  connectionId?: string;
  modelOverride?: string;
}): Promise<SafetyReviewResult> {
  const reportLang = input.responseLocale === 'vi' ? 'Vietnamese' : 'English';

  const systemPrompt = `You are a strict early-childhood (ages 3-5) child-safety and pedagogical reviewer for TM-Lingo.
Evaluate content on 4 criteria:
1. Child Safety & Gentle Tone (no fear, violence, shaming, or unsafe themes)
2. Age 3-5 Vocabulary Simplicity (concrete, everyday words)
3. Sentence Length & Calm Pacing (short, easy to speak aloud)
4. Multilingual Clarity & Alignment (translations match meaning naturally)
Write summary, check notes, and suggestions in ${reportLang}. Output ONLY valid JSON.`;

  const contentPayload =
    input.entityType === 'package'
      ? {
          kind: 'learning_package',
          titles: input.item.titles,
          summaries: input.item.summaries,
          concepts: (input.item as CmsLearningPackage).concepts.map((c) => ({
            conceptId: c.conceptId,
            localizations: c.localizations,
          })),
        }
      : {
          kind: 'picture_story',
          titles: input.item.titles,
          summaries: input.item.summaries,
          segments: (input.item as StoryBook).segments.map((s) => ({
            order: s.order,
            textByLocale: s.textByLocale,
            explanationByLocale: s.explanationByLocale,
          })),
        };

  const userPrompt = `Review this TM-Lingo ${input.entityType} for ages 3-5:\n${JSON.stringify(
    contentPayload
  )}`;

  const geminiSchema = {
    type: Type.OBJECT,
    properties: {
      passed: { type: Type.BOOLEAN },
      score: { type: Type.NUMBER },
      ageReadiness: { type: Type.STRING },
      summary: { type: Type.STRING },
      checks: {
        type: Type.ARRAY,
        items: {
          type: Type.OBJECT,
          properties: {
            criterion: { type: Type.STRING },
            passed: { type: Type.BOOLEAN },
            note: { type: Type.STRING },
          },
        },
      },
      suggestions: {
        type: Type.ARRAY,
        items: { type: Type.STRING },
      },
    },
  };

  const { jsonText, providerUsed, modelUsed } = await runTextJsonCompletion({
    systemPrompt,
    userPrompt,
    connectionId: input.connectionId,
    modelOverride: input.modelOverride,
    geminiSchema,
  });

  const parsed = safetyReviewSchema.parse(extractJsonObject(jsonText));
  return {
    ...parsed,
    score: Math.round(parsed.score),
    providerUsed,
    modelUsed,
    reviewedAt: new Date().toISOString(),
  };
}

const dictionaryLookupAiSchema = z.object({
  lemma: z.string().max(60).optional(),
  partOfSpeech: z.string().max(32).optional(),
  phonetic: z.string().max(60).optional(),
  meaningVi: z.string().min(1).max(220),
  meaningEn: z.string().min(1).max(220),
  example: z.string().max(220).optional(),
});

export async function lookupContextualWordWithAI(input: {
  word: string;
  sentence?: string;
  sourceLocale: string;
  targetLocale: string;
  ageBand?: string;
}): Promise<{
  lemma?: string;
  partOfSpeech?: string;
  phonetic?: string;
  meaningVi: string;
  meaningEn: string;
  example?: string;
}> {
  const ageGuidance = input.ageBand
    ? `Target learner age band: ${input.ageBand}. Keep definitions warm, accurate, child-safe, and easy to understand for this age.`
    : 'Keep definitions warm, accurate, child-safe, and concise for K-12 language learners.';

  const systemPrompt = [
    'You are a bilingual K-12 dictionary assistant for TM-Lingo.',
    ageGuidance,
    'Return ONLY a compact JSON object with keys: lemma, partOfSpeech (e.g. noun, verb, adjective, adverb, phrase), phonetic (simple IPA or syllable guide), meaningVi (clear Vietnamese meaning in context, max 120 chars), meaningEn (clear English meaning in context, max 120 chars), and example (one short natural example sentence in the source language, max 120 chars).',
    'Never include markdown fences, offensive content, or commentary.',
  ].join(' ');

  const userPrompt = JSON.stringify({
    word: input.word,
    sourceLocale: input.sourceLocale,
    targetLocale: input.targetLocale,
    sentenceContext: input.sentence || '',
  });

  const geminiSchema = {
    type: Type.OBJECT,
    properties: {
      lemma: { type: Type.STRING },
      partOfSpeech: { type: Type.STRING },
      phonetic: { type: Type.STRING },
      meaningVi: { type: Type.STRING },
      meaningEn: { type: Type.STRING },
      example: { type: Type.STRING },
    },
    required: ['meaningVi', 'meaningEn'],
  };

  const { jsonText } = await runTextJsonCompletion({
    systemPrompt,
    userPrompt,
    geminiSchema,
  });

  return dictionaryLookupAiSchema.parse(extractJsonObject(jsonText));
}

const pronunciationEvalAiSchema = z.object({
  transcript: z.string().max(260),
  score: z.number().min(0).max(100),
  tipVi: z.string().min(1).max(220),
  tipEn: z.string().min(1).max(220),
});

async function resolveGoogleAudioCredentials(): Promise<{
  apiKey: string;
  model: string;
  providerUsed: string;
} | null> {
  const store = await getStore();
  const archiveMap = await getAiArchiveMap();
  const connections = (await store.listConnections()).filter(
    (c) => c.enabled && !archiveMap.get(c.connectionId) && isGoogleProvider(c.providerKey)
  );
  const googleConn = connections.find((c) => c.apiKeyCipher);
  if (googleConn) {
    const apiKey = await openConnectionKey(googleConn);
    if (apiKey) {
      const model =
        googleConn.models.find((m) => m.isPrimary && m.enabled)?.modelId ||
        googleConn.models.find((m) => m.enabled)?.modelId ||
        env.GEMINI_TEXT_MODEL ||
        'gemini-4-hydrogen';
      return { apiKey, model, providerUsed: googleConn.providerKey };
    }
  }
  const fallbackKey = env.GEMINI_API_KEY.trim();
  if (!fallbackKey) return null;
  return {
    apiKey: fallbackKey,
    model: env.GEMINI_TEXT_MODEL || 'gemini-4-hydrogen',
    providerUsed: 'google_ai (env)',
  };
}

export async function evaluatePronunciationAudioWithAI(input: {
  targetText: string;
  spokenLocale: string;
  mimeType: string;
  audioBase64: string;
}): Promise<{
  transcript: string;
  score: number;
  tipVi: string;
  tipEn: string;
  providerUsed: string;
  modelUsed: string;
}> {
  const creds = await resolveGoogleAudioCredentials();
  if (!creds) {
    throw new Error(
      'AI_AUDIO_UNAVAILABLE: No Gemini API key configured on the server for audio pronunciation evaluation.'
    );
  }

  const ai = new GoogleGenAI({
    apiKey: creds.apiKey,
    httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
  });

  const systemInstruction = [
    'You are a warm, encouraging K-12 language pronunciation coach for TM-Lingo.',
    'Listen carefully to the learner audio clip and compare it against the target phrase.',
    'Be fair and encouraging for children and teen voices.',
    'Return ONLY valid JSON with: transcript (what the speaker actually said, or empty string if silent/unclear), score (integer 0-100), tipVi (one short encouraging coaching tip in Vietnamese, max 160 chars), tipEn (one short encouraging coaching tip in English, max 160 chars).',
  ].join(' ');

  const audioPart = {
    inlineData: {
      mimeType: input.mimeType,
      data: input.audioBase64,
    },
  };
  const textPart = {
    text: `Target phrase (${input.spokenLocale}): "${input.targetText}". Transcribe what you hear and score clarity/accuracy from 0 to 100.`,
  };

  const resp = await ai.models.generateContent({
    model: creds.model,
    contents: { parts: [audioPart, textPart] },
    config: {
      systemInstruction,
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          transcript: { type: Type.STRING },
          score: { type: Type.NUMBER },
          tipVi: { type: Type.STRING },
          tipEn: { type: Type.STRING },
        },
        required: ['transcript', 'score', 'tipVi', 'tipEn'],
      },
    },
  });

  const parsed = pronunciationEvalAiSchema.parse(
    extractJsonObject((resp.text ?? '').trim())
  );

  return {
    transcript: parsed.transcript.trim(),
    score: Math.round(parsed.score),
    tipVi: parsed.tipVi.trim(),
    tipEn: parsed.tipEn.trim(),
    providerUsed: creds.providerUsed,
    modelUsed: creds.model,
  };
}

const roleplayTurnAiSchema = z.object({
  reply: z.string().min(1).max(480),
  translation: z.string().min(1).max(480),
  coachTip: z.string().min(1).max(320),
  betterExpression: z.string().max(260).optional(),
  suggestedReplies: z.array(z.string().min(1).max(160)).min(2).max(3),
  keyVocabulary: z
    .array(
      z.object({
        term: z.string().min(1).max(60),
        meaningVi: z.string().min(1).max(160),
        meaningEn: z.string().min(1).max(160),
      })
    )
    .max(3)
    .default([]),
});

export async function generateRoleplayTurnWithAI(input: {
  scenarioTitle: string;
  partnerRole: string;
  scenarioContext: string;
  ageBand: string;
  cefrHint: string;
  learningLocale: string;
  explanationLocale: string;
  history: Array<{ role: 'user' | 'assistant'; text: string }>;
  userMessage: string;
}): Promise<{
  reply: string;
  translation: string;
  coachTip: string;
  betterExpression?: string;
  suggestedReplies: string[];
  keyVocabulary: Array<{ term: string; meaningVi: string; meaningEn: string }>;
  providerUsed: string;
  modelUsed: string;
}> {
  const systemPrompt = [
    `You are a safe, warm bilingual roleplay tutor for TM-Lingo practicing with a K-12 learner in age band ${input.ageBand} (${input.cefrHint}).`,
    `Scenario: ${input.scenarioTitle}. Your character role: ${input.partnerRole}. Context: ${input.scenarioContext}.`,
    'STRICT CHILD-SAFETY RULES: Stay strictly inside this educational roleplay scenario. Never ask for or discuss personal identifying info (real address, phone, school name, social handles). Never output violent, romantic, political, or adult themes. If the student goes off-topic or writes anything unsafe, kindly and calmly steer the conversation back to the scenario.',
    `Respond in-character in "${input.learningLocale}" with 1-3 clear, natural sentences suited to ${input.cefrHint}.`,
    `Provide a faithful translation in "${input.explanationLocale}", one encouraging grammar/vocabulary coachTip in "${input.explanationLocale}", an optional betterExpression if the student's sentence can sound more natural, 2-3 short suggestedReplies in "${input.learningLocale}" for the student's next turn, and 1-2 useful keyVocabulary items from your reply.`,
    'Output ONLY valid JSON matching the schema.',
  ].join(' ');

  const transcriptLines = input.history
    .slice(-10)
    .map((m) => `${m.role === 'user' ? 'Student' : 'Partner'}: ${m.text}`)
    .join('\n');

  const userPrompt = [
    transcriptLines ? `Conversation so far:\n${transcriptLines}` : 'This is the first student turn.',
    `Student just said: "${input.userMessage}"`,
    'Continue the roleplay and provide coaching feedback in JSON.',
  ].join('\n\n');

  const geminiSchema = {
    type: Type.OBJECT,
    properties: {
      reply: { type: Type.STRING },
      translation: { type: Type.STRING },
      coachTip: { type: Type.STRING },
      betterExpression: { type: Type.STRING },
      suggestedReplies: {
        type: Type.ARRAY,
        items: { type: Type.STRING },
      },
      keyVocabulary: {
        type: Type.ARRAY,
        items: {
          type: Type.OBJECT,
          properties: {
            term: { type: Type.STRING },
            meaningVi: { type: Type.STRING },
            meaningEn: { type: Type.STRING },
          },
          required: ['term', 'meaningVi', 'meaningEn'],
        },
      },
    },
    required: ['reply', 'translation', 'coachTip', 'suggestedReplies', 'keyVocabulary'],
  };

  const { jsonText, providerUsed, modelUsed } = await runTextJsonCompletion({
    systemPrompt,
    userPrompt,
    geminiSchema,
  });

  const parsed = roleplayTurnAiSchema.parse(extractJsonObject(jsonText));
  return {
    reply: parsed.reply.trim(),
    translation: parsed.translation.trim(),
    coachTip: parsed.coachTip.trim(),
    betterExpression: parsed.betterExpression?.trim() || undefined,
    suggestedReplies: parsed.suggestedReplies.map((s) => s.trim()).filter(Boolean),
    keyVocabulary: parsed.keyVocabulary.map((v) => ({
      term: v.term.trim(),
      meaningVi: v.meaningVi.trim(),
      meaningEn: v.meaningEn.trim(),
    })),
    providerUsed,
    modelUsed,
  };
}

const writingCoachAiSchema = z.object({
  score: z.number().min(0).max(100),
  cefrEstimate: z.string().min(2).max(24),
  correctedText: z.string().min(1).max(2000),
  summaryFeedback: z.string().min(1).max(500),
  strengths: z.array(z.string().min(1).max(220)).max(4).default([]),
  improvements: z.array(z.string().min(1).max(240)).max(4).default([]),
  upgradedVocabulary: z
    .array(
      z.object({
        original: z.string().min(1).max(80),
        upgraded: z.string().min(1).max(80),
        meaningVi: z.string().min(1).max(180),
        meaningEn: z.string().min(1).max(180),
      })
    )
    .max(5)
    .default([]),
});

export async function reviewStudentWritingWithAI(input: {
  promptTitle: string;
  promptInstruction: string;
  ageBand: string;
  targetCefr: string;
  explanationLocale: string;
  studentText: string;
  targetWords: string[];
}): Promise<{
  score: number;
  cefrEstimate: string;
  correctedText: string;
  summaryFeedback: string;
  strengths: string[];
  improvements: string[];
  upgradedVocabulary: Array<{
    original: string;
    upgraded: string;
    meaningVi: string;
    meaningEn: string;
  }>;
  providerUsed: string;
  modelUsed: string;
}> {
  const systemPrompt = [
    `You are an encouraging, precise bilingual English writing coach for TM-Lingo helping a learner in age band ${input.ageBand} (target ${input.targetCefr}).`,
    `Writing topic: ${input.promptTitle}. Task: ${input.promptInstruction}.`,
    input.targetWords.length > 0
      ? `Suggested vocabulary for this topic: ${input.targetWords.join(', ')}.`
      : '',
    'STRICT CHILD-SAFETY RULES: Provide constructive, age-appropriate language coaching only. Keep tone warm and encouraging.',
    `Write correctedText in natural, clean English matching ${input.targetCefr} while preserving the learner's ideas.`,
    `Write summaryFeedback, strengths (1-3 bullets), and improvements (1-3 actionable tips) in "${input.explanationLocale}".`,
    'Provide 1-3 upgradedVocabulary pairs replacing simple phrases with richer expressions, including meaningVi and meaningEn.',
    'Output ONLY valid JSON matching the schema.',
  ]
    .filter(Boolean)
    .join(' ');

  const userPrompt = `Student draft:\n"""\n${input.studentText}\n"""\n\nEvaluate and coach this short English paragraph in JSON.`;

  const geminiSchema = {
    type: Type.OBJECT,
    properties: {
      score: { type: Type.NUMBER },
      cefrEstimate: { type: Type.STRING },
      correctedText: { type: Type.STRING },
      summaryFeedback: { type: Type.STRING },
      strengths: {
        type: Type.ARRAY,
        items: { type: Type.STRING },
      },
      improvements: {
        type: Type.ARRAY,
        items: { type: Type.STRING },
      },
      upgradedVocabulary: {
        type: Type.ARRAY,
        items: {
          type: Type.OBJECT,
          properties: {
            original: { type: Type.STRING },
            upgraded: { type: Type.STRING },
            meaningVi: { type: Type.STRING },
            meaningEn: { type: Type.STRING },
          },
          required: ['original', 'upgraded', 'meaningVi', 'meaningEn'],
        },
      },
    },
    required: [
      'score',
      'cefrEstimate',
      'correctedText',
      'summaryFeedback',
      'strengths',
      'improvements',
      'upgradedVocabulary',
    ],
  };

  const { jsonText, providerUsed, modelUsed } = await runTextJsonCompletion({
    systemPrompt,
    userPrompt,
    geminiSchema,
  });

  const parsed = writingCoachAiSchema.parse(extractJsonObject(jsonText));
  return {
    score: Math.round(Math.min(100, Math.max(0, parsed.score))),
    cefrEstimate: parsed.cefrEstimate.trim(),
    correctedText: parsed.correctedText.trim(),
    summaryFeedback: parsed.summaryFeedback.trim(),
    strengths: parsed.strengths.map((s) => s.trim()).filter(Boolean),
    improvements: parsed.improvements.map((s) => s.trim()).filter(Boolean),
    upgradedVocabulary: parsed.upgradedVocabulary.map((item) => ({
      original: item.original.trim(),
      upgraded: item.upgraded.trim(),
      meaningVi: item.meaningVi.trim(),
      meaningEn: item.meaningEn.trim(),
    })),
    providerUsed,
    modelUsed,
  };
}



