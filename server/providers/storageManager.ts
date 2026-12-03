import fs from 'node:fs/promises';
import path from 'node:path';
import { sealSecret } from '@tuanmjnh/tm-ai-client';
import type {
  MediaAssetRecord,
  ProviderDefinitionView,
  StorageConnectionView,
} from '../../packages/contracts/types';
import { env, getMasterEncryptionKey } from '../config/env';
import { getMongoCollection } from '../db/mongo';
import { openStoredSecret, sealStoredSecret } from '../security/secretBox';
import { getProviderDefinition, pickPublicSettings } from './providerCatalog';
import {
  resolveStorageAdapter,
  type StorageAdapterContext,
} from './registry';

interface StoredStorageConnectionDoc {
  connectionId: string;
  name: string;
  provider: string;
  adapter: string;
  endpoint: string;
  region: string;
  bucket: string;
  publicBaseUrl: string;
  pathPrefix: string;
  settings: Record<string, string>;
  credentialsCipher: string;
  isDefault: boolean;
  enabled: boolean;
  lastTestOk: boolean | null;
  lastTestAt: string | null;
  lastTestMessage?: string | null;
  lastTestLatencyMs?: number | null;
  archivedAt?: string | null;
  createdAt: string;
  updatedAt: string;
}

interface StorageCredentials {
  accessKeyId: string;
  secretAccessKey: string;
}

const memoryConnections: Map<string, StoredStorageConnectionDoc> = new Map();

function toPublicStorageView(
  doc: StoredStorageConnectionDoc,
  objectCount?: number
): StorageConnectionView {
  return {
    connectionId: doc.connectionId,
    name: doc.name,
    provider: doc.provider,
    settings: doc.settings ?? {},
    objectCount,
    endpoint: doc.endpoint,
    region: doc.region,
    bucket: doc.bucket,
    publicBaseUrl: doc.publicBaseUrl,
    pathPrefix: doc.pathPrefix,
    hasCredentials: Boolean(doc.credentialsCipher),
    isDefault: doc.isDefault,
    enabled: doc.enabled && !doc.archivedAt,
    lastTestOk: doc.lastTestOk,
    lastTestAt: doc.lastTestAt,
    lastTestMessage: doc.lastTestMessage ?? null,
    lastTestLatencyMs: doc.lastTestLatencyMs ?? null,
    source: 'mongodb',
    archivedAt: doc.archivedAt ?? null,
    createdAt: doc.createdAt,
    updatedAt: doc.updatedAt,
  };
}

function getEnvFallbackConfig(): {
  endpoint: string;
  region: string;
  bucket: string;
  publicBaseUrl: string;
  credentials: StorageCredentials;
} | null {
  const endpoint = env.OBJECT_STORAGE_ENDPOINT.trim();
  const bucket = env.OBJECT_STORAGE_BUCKET.trim();
  const accessKeyId = env.OBJECT_STORAGE_ACCESS_KEY.trim();
  const secretAccessKey = env.OBJECT_STORAGE_SECRET_KEY.trim();
  if (!endpoint || !bucket || !accessKeyId || !secretAccessKey) return null;

  return {
    endpoint,
    region: env.OBJECT_STORAGE_REGION.trim() || 'auto',
    bucket,
    publicBaseUrl:
      env.OBJECT_STORAGE_PUBLIC_BASE_URL.trim() ||
      `${endpoint.replace(/\/+$/, '')}/${bucket}`,
    credentials: { accessKeyId, secretAccessKey },
  };
}

async function listStoredDocs(): Promise<StoredStorageConnectionDoc[]> {
  const col = await getMongoCollection<StoredStorageConnectionDoc>(
    'storage_connections'
  );
  if (col) {
    const docs = await col
      .find({}, { projection: { _id: 0 } })
      .sort({ isDefault: -1, createdAt: 1 })
      .toArray();
    return docs.map((doc) => ({
      ...doc,
      provider: doc.provider ?? 's3_compatible',
      adapter: doc.adapter ?? 's3',
      settings: doc.settings ?? {},
    }));
  }
  return Array.from(memoryConnections.values()).sort((a, b) => {
    if (a.isDefault !== b.isDefault) return a.isDefault ? -1 : 1;
    return a.createdAt.localeCompare(b.createdAt);
  });
}

async function countConnectionObjects(doc: StoredStorageConnectionDoc): Promise<number> {
  const col = await getMongoCollection<MediaAssetRecord>('media_assets');
  if (!col) return 0;
  return col.countDocuments({
    $or: [{ storageConnectionId: doc.connectionId }, { storageBucket: doc.bucket }],
  });
}

/** Providers whose quick-connect credentials can be read from environment variables. */
const QUICK_CONNECT_PROVIDERS = [
  'supabase_storage',
  'cloudinary',
  'backblaze_b2',
  'uploadthing',
] as const;

export async function listStorageConnections(options?: {
  includeArchived?: boolean;
}): Promise<{
  connections: StorageConnectionView[];
  envFallbackAvailable: boolean;
  envFallbackBucket: string | null;
  quickConnect: Record<string, boolean>;
}> {
  const includeArchived = Boolean(options?.includeArchived);
  const docs = (await listStoredDocs()).filter(
    (d) => includeArchived || !d.archivedAt
  );
  const envFallback = getEnvFallbackConfig();
  const connections = await Promise.all(
    docs.map(async (doc) =>
      toPublicStorageView(doc, await countConnectionObjects(doc))
    )
  );
  return {
    connections,
    envFallbackAvailable: Boolean(envFallback),
    envFallbackBucket: envFallback?.bucket ?? null,
    // Same source of truth as POST quick connect, so a shown button always works.
    quickConnect: Object.fromEntries(
      QUICK_CONNECT_PROVIDERS.map((provider) => [
        provider,
        getQuickConnectValues(provider) !== null,
      ])
    ),
  };
}

export async function getStorageConnection(
  connectionId: string
): Promise<StorageConnectionView | null> {
  const doc = (await listStoredDocs()).find((d) => d.connectionId === connectionId);
  if (!doc) return null;
  return toPublicStorageView(doc, await countConnectionObjects(doc));
}

async function resolveDefinition(
  provider: string
): Promise<ProviderDefinitionView> {
  const definition = await getProviderDefinition('storage', provider);
  if (!definition) {
    throw new Error(
      `Unknown storage provider "${provider}". Add it to the provider catalog first.`
    );
  }
  return definition;
}

function normalizeValues(
  definition: ProviderDefinitionView,
  values: Record<string, string>
): Record<string, string> {
  const merged: Record<string, string> = { ...(definition.defaultValues ?? {}) };
  for (const [key, value] of Object.entries(values)) {
    if (value !== undefined && value !== null) merged[key] = String(value);
  }
  return merged;
}

export async function upsertStorageConnection(input: {
  connectionId?: string;
  name: string;
  provider: string;
  values: Record<string, string>;
  isDefault?: boolean;
  enabled?: boolean;
}): Promise<StorageConnectionView> {
  const definition = await resolveDefinition(input.provider);
  const adapter = resolveStorageAdapter(definition.adapter);
  const values = normalizeValues(definition, input.values);
  const normalized = adapter.normalize(values);

  const col = await getMongoCollection<StoredStorageConnectionDoc>(
    'storage_connections'
  );
  const existingDocs = await listStoredDocs();
  const connectionId =
    input.connectionId?.trim() ||
    `${input.provider.replace(/_/g, '-')}-${Date.now().toString(36)}`;
  const existing = existingDocs.find((d) => d.connectionId === connectionId);

  let credentialsCipher = existing?.credentialsCipher ?? '';
  if (
    input.provider === 'uploadthing' &&
    values.uploadthingToken?.trim()
  ) {
    const token = values.uploadthingToken.trim();
    const payload: StorageCredentials = {
      accessKeyId: token,
      secretAccessKey: token,
    };
    credentialsCipher = await sealSecret(
      getMasterEncryptionKey(),
      JSON.stringify(payload)
    );
  } else if (values.accessKeyId?.trim() && values.secretAccessKey?.trim()) {
    const payload: StorageCredentials = {
      accessKeyId: values.accessKeyId.trim(),
      secretAccessKey: values.secretAccessKey.trim(),
    };
    credentialsCipher = await sealSecret(
      getMasterEncryptionKey(),
      JSON.stringify(payload)
    );
  }
  if (!credentialsCipher) {
    throw new Error('Access Key ID and Secret Access Key are required.');
  }

  const shouldBeDefault =
    input.isDefault ??
    (existing ? existing.isDefault : existingDocs.filter((d) => !d.archivedAt).length === 0);

  const now = new Date().toISOString();
  const doc: StoredStorageConnectionDoc = {
    connectionId,
    name: input.name.trim() || `${definition.name} (${normalized.bucket})`,
    provider: definition.key,
    adapter: definition.adapter,
    endpoint: normalized.endpoint,
    region: normalized.region,
    bucket: normalized.bucket,
    publicBaseUrl: normalized.publicBaseUrl,
    pathPrefix: normalized.pathPrefix,
    settings: pickPublicSettings(definition.fields, values),
    credentialsCipher,
    isDefault: shouldBeDefault,
    enabled: input.enabled ?? existing?.enabled ?? true,
    lastTestOk: existing?.lastTestOk ?? null,
    lastTestAt: existing?.lastTestAt ?? null,
    lastTestMessage: existing?.lastTestMessage ?? null,
    archivedAt: existing?.archivedAt ?? null,
    createdAt: existing?.createdAt ?? now,
    updatedAt: now,
  };

  if (shouldBeDefault) {
    for (const item of memoryConnections.values()) {
      item.isDefault = false;
    }
    if (col) {
      await col.updateMany(
        { connectionId: { $ne: connectionId } },
        { $set: { isDefault: false } }
      );
    }
  }

  memoryConnections.set(connectionId, doc);
  if (col) {
    await col.updateOne({ connectionId }, { $set: doc }, { upsert: true });
  }

  return toPublicStorageView(doc, await countConnectionObjects(doc));
}

export async function rotateStorageCredentials(
  connectionId: string,
  credentials: { accessKeyId: string; secretAccessKey: string }
): Promise<StorageConnectionView | null> {
  if (!credentials.accessKeyId.trim() || !credentials.secretAccessKey.trim()) {
    throw new Error('Both Access Key ID and Secret Access Key are required to rotate.');
  }
  const col = await getMongoCollection<StoredStorageConnectionDoc>(
    'storage_connections'
  );
  const existing = (await listStoredDocs()).find(
    (d) => d.connectionId === connectionId
  );
  if (!existing) return null;

  const credentialsCipher = await sealSecret(
    getMasterEncryptionKey(),
    JSON.stringify({
      accessKeyId: credentials.accessKeyId.trim(),
      secretAccessKey: credentials.secretAccessKey.trim(),
    })
  );
  const now = new Date().toISOString();
  const updated: StoredStorageConnectionDoc = {
    ...existing,
    credentialsCipher,
    lastTestOk: null,
    lastTestAt: null,
    lastTestMessage: 'Credentials rotated — test the connection again.',
    updatedAt: now,
  };
  memoryConnections.set(connectionId, updated);
  if (col) {
    await col.updateOne(
      { connectionId },
      {
        $set: {
          credentialsCipher,
          lastTestOk: null,
          lastTestAt: null,
          lastTestMessage: updated.lastTestMessage,
          updatedAt: now,
        },
      }
    );
  }
  return toPublicStorageView(updated, await countConnectionObjects(updated));
}

/** Pause or re-enable a connection without archiving it. */
export async function setStorageConnectionEnabled(
  connectionId: string,
  enabled: boolean
): Promise<StorageConnectionView | null> {
  const existing = (await listStoredDocs()).find(
    (d) => d.connectionId === connectionId
  );
  if (!existing) return null;
  if (existing.archivedAt) {
    throw new Error('Restore the connection before enabling it.');
  }

  // Pausing must not leave a "default" flag that uploads ignore.
  const isDefault = enabled ? existing.isDefault : false;
  const now = new Date().toISOString();
  const updated: StoredStorageConnectionDoc = {
    ...existing,
    isDefault,
    enabled,
    updatedAt: now,
  };
  memoryConnections.set(connectionId, updated);
  const col = await getMongoCollection<StoredStorageConnectionDoc>(
    'storage_connections'
  );
  if (col) {
    await col.updateOne(
      { connectionId },
      { $set: { isDefault, enabled, updatedAt: now } }
    );
  }
  return toPublicStorageView(updated, await countConnectionObjects(updated));
}

export async function deleteStorageConnection(
  connectionId: string,
  mode: 'soft' | 'hard' = 'soft',
  options?: { purgeObjects?: boolean }
): Promise<{
  ok: boolean;
  mode: 'soft' | 'hard';
  connection?: StorageConnectionView;
  purgedObjects?: number;
}> {
  const col = await getMongoCollection<StoredStorageConnectionDoc>(
    'storage_connections'
  );

  if (mode === 'hard') {
    const existing = (await listStoredDocs()).find(
      (d) => d.connectionId === connectionId
    );
    let purgedObjects: number | undefined;
    if (existing && options?.purgeObjects) {
      purgedObjects = await purgeConnectionObjects(existing);
    }
    const localDeleted = memoryConnections.delete(connectionId);
    if (col) {
      const res = await col.deleteOne({ connectionId });
      return {
        ok: res.deletedCount > 0 || localDeleted,
        mode: 'hard',
        purgedObjects,
      };
    }
    return { ok: localDeleted || Boolean(existing), mode: 'hard', purgedObjects };
  }

  const docs = await listStoredDocs();
  const existing = docs.find((d) => d.connectionId === connectionId);
  if (!existing) return { ok: false, mode: 'soft' };

  const now = new Date().toISOString();
  const archived: StoredStorageConnectionDoc = {
    ...existing,
    isDefault: false,
    enabled: false,
    archivedAt: now,
    updatedAt: now,
  };
  memoryConnections.set(connectionId, archived);
  if (col) {
    await col.updateOne(
      { connectionId },
      { $set: { isDefault: false, enabled: false, archivedAt: now, updatedAt: now } }
    );
  }
  return { ok: true, mode: 'soft', connection: toPublicStorageView(archived) };
}

/**
 * Removes every media object recorded against a connection from its bucket,
 * then drops those media_assets records. Returns how many objects were purged.
 */
async function purgeConnectionObjects(
  doc: StoredStorageConnectionDoc
): Promise<number> {
  const col = await getMongoCollection<MediaAssetRecord>('media_assets');
  if (!col) return 0;

  const assets = await col
    .find(
      {
        $or: [
          { storageConnectionId: doc.connectionId },
          { storageBucket: doc.bucket },
        ],
      },
      { projection: { _id: 0 } }
    )
    .toArray();
  if (assets.length === 0) return 0;

  const credentials = await openStorageCredentials(doc).catch(() => null);
  if (!credentials) {
    throw new Error(
      'Cannot purge bucket objects: this connection has no readable access keys.'
    );
  }

  const adapter = resolveStorageAdapter(doc.adapter);
  const { removed } = await adapter.remove(
    contextForDoc(doc, credentials),
    assets.map((asset) => asset.storagePath).filter(Boolean)
  );
  const purgedIds = assets
    .filter((asset) => removed.includes(asset.storagePath))
    .map((asset) => asset.id);

  if (purgedIds.length > 0) {
    await col.deleteMany({ id: { $in: purgedIds } });
  }
  return purgedIds.length;
}

export async function restoreStorageConnection(
  connectionId: string
): Promise<StorageConnectionView | null> {
  const docs = await listStoredDocs();
  const existing = docs.find((d) => d.connectionId === connectionId);
  if (!existing) return null;

  const now = new Date().toISOString();
  const restored: StoredStorageConnectionDoc = {
    ...existing,
    enabled: true,
    archivedAt: null,
    updatedAt: now,
  };
  memoryConnections.set(connectionId, restored);
  const col = await getMongoCollection<StoredStorageConnectionDoc>(
    'storage_connections'
  );
  if (col) {
    await col.updateOne(
      { connectionId },
      { $set: { enabled: true, archivedAt: null, updatedAt: now } }
    );
  }
  return toPublicStorageView(restored, await countConnectionObjects(restored));
}

export async function setDefaultStorageConnection(
  connectionId: string
): Promise<StorageConnectionView | null> {
  const docs = await listStoredDocs();
  const target = docs.find((d) => d.connectionId === connectionId);
  if (!target) return null;

  const now = new Date().toISOString();
  for (const item of memoryConnections.values()) {
    item.isDefault = item.connectionId === connectionId;
    if (item.isDefault) item.updatedAt = now;
  }

  const col = await getMongoCollection<StoredStorageConnectionDoc>(
    'storage_connections'
  );
  if (col) {
    await col.updateMany({}, { $set: { isDefault: false } });
    await col.updateOne(
      { connectionId },
      { $set: { isDefault: true, updatedAt: now } }
    );
  }

  return toPublicStorageView({ ...target, isDefault: true, updatedAt: now });
}

async function openStorageCredentials(
  doc: StoredStorageConnectionDoc
): Promise<StorageCredentials> {
  if (!doc.credentialsCipher) {
    throw new Error('Storage connection has no saved access keys.');
  }
  const { plain, usedFallbackKey } = await openStoredSecret(
    doc.credentialsCipher
  );
  if (usedFallbackKey && plain) {
    try {
      const freshCipher = await sealStoredSecret(plain);
      const now = new Date().toISOString();
      const mem = memoryConnections.get(doc.connectionId);
      if (mem) {
        mem.credentialsCipher = freshCipher;
        mem.updatedAt = now;
      }
      const col = await getMongoCollection<StoredStorageConnectionDoc>(
        'storage_connections'
      );
      if (col) {
        await col.updateOne(
          { connectionId: doc.connectionId },
          { $set: { credentialsCipher: freshCipher, updatedAt: now } }
        );
      }
    } catch {
      // Non-fatal: decryption succeeded
    }
  }
  const parsed = JSON.parse(plain) as Partial<StorageCredentials>;
  if (!parsed.accessKeyId || !parsed.secretAccessKey) {
    throw new Error('Stored storage credentials are incomplete.');
  }
  return {
    accessKeyId: parsed.accessKeyId,
    secretAccessKey: parsed.secretAccessKey,
  };
}

function contextForDoc(
  doc: StoredStorageConnectionDoc,
  credentials: StorageCredentials
): StorageAdapterContext {
  return {
    endpoint: doc.endpoint,
    region: doc.region,
    bucket: doc.bucket,
    publicBaseUrl: doc.publicBaseUrl,
    pathPrefix: doc.pathPrefix,
    credentials,
  };
}

export async function testStorageConnection(connectionId: string): Promise<{
  ok: boolean;
  message: string;
  testedAt: string;
  latencyMs: number;
}> {
  const docs = await listStoredDocs();
  const doc = docs.find((d) => d.connectionId === connectionId);
  const now = new Date().toISOString();
  if (!doc) {
    return {
      ok: false,
      message: `Storage connection "${connectionId}" not found.`,
      testedAt: now,
      latencyMs: 0,
    };
  }

  let ok = false;
  let message = '';
  const startedAt = Date.now();

  try {
    const credentials = await openStorageCredentials(doc);
    const adapter = resolveStorageAdapter(doc.adapter);
    await adapter.test(contextForDoc(doc, credentials));
    ok = true;
    message = `Bucket "${doc.bucket}" is reachable and ready.`;
  } catch (err) {
    ok = false;
    const raw =
      err instanceof Error ? err.message : 'Unable to reach storage bucket';
    message = /cannot decrypt/i.test(raw)
      ? 'Không thể giải mã khóa lưu trữ đã lưu (được mã hóa bằng AI_CONFIG_SECRET cũ). Hãy bấm "Đổi khóa" để nhập lại khóa truy cập.'
      : raw;
  }

  const latencyMs = Math.max(0, Date.now() - startedAt);
  doc.lastTestOk = ok;
  doc.lastTestAt = now;
  doc.lastTestMessage = message;
  doc.lastTestLatencyMs = latencyMs;
  doc.updatedAt = now;
  memoryConnections.set(connectionId, doc);

  const col = await getMongoCollection<StoredStorageConnectionDoc>(
    'storage_connections'
  );
  if (col) {
    await col.updateOne(
      { connectionId },
      {
        $set: {
          lastTestOk: ok,
          lastTestAt: now,
          lastTestMessage: message,
          lastTestLatencyMs: latencyMs,
          updatedAt: now,
        },
      }
    );
  }

  return { ok, message, testedAt: now, latencyMs };
}

export function getQuickConnectValues(provider: string): Record<string, string> | null {
  if (provider === 'supabase_storage') {
    const url = env.SUPABASE_URL?.trim() ?? '';
    const key =
      env.SUPABASE_SERVICE_ROLE_KEY?.trim() ?? '';
    const bucket = env.SUPABASE_STORAGE_BUCKET?.trim() || 'assets';
    if (!url || !key) return null;
    return {
      projectUrl: url,
      region: 'us-east-1',
      bucket,
      accessKeyId: key,
      secretAccessKey: key,
      pathPrefix: 'media',
    };
  }
  if (provider === 'cloudinary') {
    const cloudName = env.CLOUDINARY_CLOUD_NAME?.trim() ?? '';
    const apiKey = env.CLOUDINARY_API_KEY?.trim() ?? '';
    const apiSecret = env.CLOUDINARY_API_SECRET?.trim() ?? '';
    if (!cloudName || !apiKey || !apiSecret) return null;
    return {
      cloudName,
      accessKeyId: apiKey,
      secretAccessKey: apiSecret,
      pathPrefix: 'media',
    };
  }
  if (provider === 'backblaze_b2') {
    const region = env.B2_REGION?.trim() || 'us-west-004';
    const bucket = env.B2_BUCKET_NAME?.trim() ?? '';
    const accessKeyId = env.B2_KEY_ID?.trim() ?? '';
    const secretAccessKey = env.B2_APPLICATION_KEY?.trim() ?? '';
    if (!bucket || !accessKeyId || !secretAccessKey) return null;
    const endpoint =
      env.B2_ENDPOINT?.trim() || `https://s3.${region}.backblazeb2.com`;
    return {
      endpoint,
      region,
      bucket,
      // Only set for a public bucket; empty keeps media behind the app proxy.
      publicBaseUrl: env.B2_PUBLIC_URL?.trim() || '',
      pathPrefix: 'media',
      accessKeyId,
      secretAccessKey,
    };
  }
  if (provider === 'uploadthing') {
    const token = env.UPLOADTHING_TOKEN?.trim() ?? '';
    if (!token) return null;
    return {
      uploadthingToken: token,
      pathPrefix: 'media',
    };
  }
  return null;
}

export async function getActiveStorageSummary(): Promise<{
  bucket: string;
  provider: string;
  connectionId?: string;
}> {
  const docs = (await listStoredDocs()).filter((d) => d.enabled && !d.archivedAt);
  const active = docs.find((d) => d.isDefault) ?? docs[0];
  if (active) {
    return {
      bucket: active.bucket,
      provider: active.provider,
      connectionId: active.connectionId,
    };
  }
  const envCfg = getEnvFallbackConfig();
  if (envCfg) {
    return {
      bucket: envCfg.bucket,
      provider: 's3_env_fallback',
    };
  }
  return {
    bucket: 'local-public',
    provider: 'local-public',
  };
}

export async function uploadObjectToActiveStorage(input: {
  relativeKey: string;
  buffer: Buffer;
  contentType: string;
}): Promise<{
  bucket: string;
  objectKey: string;
  publicUrl: string;
  provider: string;
  connectionId?: string;
}> {
  const docs = (await listStoredDocs()).filter((d) => d.enabled && !d.archivedAt);
  const active = docs.find((d) => d.isDefault) ?? docs[0];

  if (active) {
    const credentials = await openStorageCredentials(active);
    const adapter = resolveStorageAdapter(active.adapter);
    const uploaded = await adapter.put(contextForDoc(active, credentials), input);
    return {
      bucket: active.bucket,
      objectKey: uploaded.objectKey,
      publicUrl: uploaded.publicUrl,
      provider: active.provider,
      connectionId: active.connectionId,
    };
  }

  const envCfg = getEnvFallbackConfig();
  if (envCfg) {
    const adapter = resolveStorageAdapter('s3');
    const uploaded = await adapter.put(
      {
        endpoint: envCfg.endpoint,
        region: envCfg.region,
        bucket: envCfg.bucket,
        publicBaseUrl: envCfg.publicBaseUrl,
        pathPrefix: 'media',
        credentials: envCfg.credentials,
      },
      input
    );
    return {
      bucket: envCfg.bucket,
      objectKey: uploaded.objectKey,
      publicUrl: uploaded.publicUrl,
      provider: 's3_env_fallback',
    };
  }

  // Local public/uploads fallback so local development & CMS testing works even before R2 credentials are entered
  const uploadsRoot = path.resolve(process.cwd(), 'public', 'uploads');
  const safePath = input.relativeKey.replace(/\.\./g, '').replace(/^\/+/, '');
  const diskTarget = path.resolve(uploadsRoot, safePath);
  if (!diskTarget.startsWith(`${uploadsRoot}${path.sep}`)) {
    throw new Error('Invalid local storage path.');
  }
  try {
    await fs.mkdir(path.dirname(diskTarget), { recursive: true });
    await fs.writeFile(diskTarget, input.buffer);
  } catch (err) {
    const code =
      typeof err === 'object' && err !== null && 'code' in err
        ? String((err as { code?: unknown }).code)
        : '';
    if (code === 'EROFS' || code === 'EACCES' || code === 'EPERM' || code === 'ENOSYS') {
      throw new Error(
        'Môi trường serverless (Vercel/Netlify/Cloudflare) không hỗ trợ lưu tệp cục bộ. Vui lòng cấu hình một Storage Provider (R2, S3, Cloudinary, UploadThing hoặc Supabase Storage) trong Admin → Storage Providers.'
      );
    }
    throw err;
  }

  return {
    bucket: 'local-public',
    objectKey: `uploads/${safePath}`,
    publicUrl: `/uploads/${safePath}`,
    provider: 'local-public',
  };
}

/** Reads one object back for app-proxied media (private buckets). */
export async function readStoredObject(input: {
  storageConnectionId?: string;
  storageBucket: string;
  storagePath: string;
  storageProvider?: string;
}): Promise<{ body: Buffer; contentType?: string } | null> {
  if (input.storageProvider === 'local-public' || input.storageBucket === 'local-public') {
    const uploadsRoot = path.resolve(process.cwd(), 'public', 'uploads');
    const cleanRel = input.storagePath.replace(/^uploads\//, '').replace(/\.\./g, '');
    const diskPath = path.resolve(uploadsRoot, cleanRel);
    if (!diskPath.startsWith(`${uploadsRoot}${path.sep}`)) return null;
    const body = await fs.readFile(diskPath).catch(() => null);
    return body ? { body } : null;
  }

  const docs = await listStoredDocs();
  const doc =
    (input.storageConnectionId
      ? docs.find((d) => d.connectionId === input.storageConnectionId)
      : docs.find((d) => d.bucket === input.storageBucket)) ?? null;
  if (doc) {
    const adapter = resolveStorageAdapter(doc.adapter);
    if (!adapter.read) return null;
    const credentials = await openStorageCredentials(doc);
    return adapter.read(contextForDoc(doc, credentials), input.storagePath);
  }

  const envCfg = getEnvFallbackConfig();
  const adapter = resolveStorageAdapter('s3');
  if (envCfg && adapter.read) {
    return adapter.read(
      {
        endpoint: envCfg.endpoint,
        region: envCfg.region,
        bucket: envCfg.bucket,
        publicBaseUrl: envCfg.publicBaseUrl,
        pathPrefix: 'media',
        credentials: envCfg.credentials,
      },
      input.storagePath
    );
  }
  return null;
}

export async function deleteObjectFromStorage(input: {
  storageConnectionId?: string;
  storageBucket: string;
  storagePath: string;
  storageProvider?: string;
}): Promise<void> {
  if (input.storageProvider === 'local-public' || input.storageBucket === 'local-public') {
    const uploadsRoot = path.resolve(process.cwd(), 'public', 'uploads');
    const cleanRel = input.storagePath.replace(/^uploads\//, '').replace(/\.\./g, '');
    const diskPath = path.resolve(uploadsRoot, cleanRel);
    if (!diskPath.startsWith(`${uploadsRoot}${path.sep}`)) return;
    await fs.unlink(diskPath).catch(() => undefined);
    return;
  }

  const docs = await listStoredDocs();
  const targetDoc =
    (input.storageConnectionId
      ? docs.find((d) => d.connectionId === input.storageConnectionId)
      : docs.find((d) => d.bucket === input.storageBucket)) ?? null;

  if (targetDoc) {
    try {
      const credentials = await openStorageCredentials(targetDoc);
      const adapter = resolveStorageAdapter(targetDoc.adapter);
      await adapter.remove(contextForDoc(targetDoc, credentials), [input.storagePath]);
      return;
    } catch {
      return;
    }
  }

  const envCfg = getEnvFallbackConfig();
  if (envCfg) {
    try {
      const adapter = resolveStorageAdapter('s3');
      await adapter.remove(
        {
          endpoint: envCfg.endpoint,
          region: envCfg.region,
          bucket: input.storageBucket || envCfg.bucket,
          publicBaseUrl: envCfg.publicBaseUrl,
          pathPrefix: '',
          credentials: envCfg.credentials,
        },
        [input.storagePath]
      );
    } catch {
      // non-blocking delete
    }
  }
}
