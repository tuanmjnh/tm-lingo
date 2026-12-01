import path from 'node:path';
import type { MediaAssetRecord } from '../../packages/contracts/types';
import { getMongoCollection } from '../db/mongo';
import {
  deleteObjectFromStorage,
  getActiveStorageSummary,
  uploadObjectToActiveStorage,
} from '../providers/storageManager';

const ALLOWED_IMAGE_TYPES = new Set([
  'image/png',
  'image/jpeg',
  'image/webp',
  'image/gif',
]);
const ALLOWED_AUDIO_TYPES = new Set([
  'audio/mpeg',
  'audio/mp3',
  'audio/wav',
  'audio/ogg',
  'audio/webm',
  'audio/mp4',
  'audio/x-m4a',
]);
const ALLOWED_DOCUMENT_TYPES = new Set([
  'application/pdf',
  'application/msword',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'application/vnd.ms-excel',
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  'application/vnd.ms-powerpoint',
  'application/vnd.openxmlformats-officedocument.presentationml.presentation',
  'text/plain',
  'text/markdown',
  'text/csv',
  'application/zip',
]);

const MAX_UPLOAD_BYTES = 10 * 1024 * 1024;
const MAX_DOCUMENT_BYTES = 25 * 1024 * 1024;
const memoryAssets: Map<string, MediaAssetRecord> = new Map();

function sanitizeFilename(originalName: string): string {
  const ext = path
    .extname(originalName)
    .toLowerCase()
    .replace(/[^a-z0-9.]/g, '');
  const base = path
    .basename(originalName, path.extname(originalName))
    .toLowerCase()
    .replace(/[^a-z0-9-_]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 48);
  return `${base || 'media'}-${Date.now().toString(36)}${ext || ''}`;
}

export function resolveMediaKind(
  mimeType: string
): 'image' | 'audio' | 'document' | null {
  if (ALLOWED_IMAGE_TYPES.has(mimeType)) return 'image';
  if (ALLOWED_AUDIO_TYPES.has(mimeType)) return 'audio';
  if (ALLOWED_DOCUMENT_TYPES.has(mimeType)) return 'document';
  return null;
}

export async function uploadLearningMedia(input: {
  parentAccountId: string;
  title: string;
  locale: string;
  fileBuffer: Buffer;
  originalName: string;
  mimeType: string;
}): Promise<MediaAssetRecord> {
  const kind = resolveMediaKind(input.mimeType);
  if (!kind) {
    throw new Error(
      'Unsupported file format. Upload PNG/JPEG/WEBP/GIF images, MP3/WAV/OGG/M4A audio, or PDF/DOCX/XLSX/PPTX/TXT/CSV/MD/ZIP documents.'
    );
  }

  const maxBytes = kind === 'document' ? MAX_DOCUMENT_BYTES : MAX_UPLOAD_BYTES;
  if (input.fileBuffer.byteLength > maxBytes) {
    throw new Error(
      kind === 'document'
        ? 'Document exceeds the 25MB maximum upload limit.'
        : 'File exceeds the 10MB maximum upload limit.'
    );
  }

  const safeFile = sanitizeFilename(input.originalName);
  const relativeKey = `${kind}/${input.locale || 'en'}/${safeFile}`;
  const assetId = `media-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;

  const uploaded = await uploadObjectToActiveStorage({
    relativeKey,
    buffer: input.fileBuffer,
    contentType: input.mimeType,
  });

  const record: MediaAssetRecord = {
    id: assetId,
    parentAccountId: input.parentAccountId,
    title: input.title.trim() || input.originalName,
    kind,
    locale: input.locale || 'en',
    mimeType: input.mimeType,
    sizeBytes: input.fileBuffer.byteLength,
    storageBucket: uploaded.bucket,
    storagePath: uploaded.objectKey,
    // Private buckets have no public base URL: serve the object through the app.
    publicUrl: uploaded.publicUrl || `/api/v1/media/${assetId}`,
    storageProvider: uploaded.provider,
    storageConnectionId: uploaded.connectionId,
    createdAt: new Date().toISOString(),
  };

  memoryAssets.set(record.id, record);
  const col = await getMongoCollection<MediaAssetRecord>('media_assets');
  if (col) {
    await col.insertOne({ ...record });
  }

  return record;
}

export async function getLearningMediaAsset(
  assetId: string
): Promise<MediaAssetRecord | null> {
  const col = await getMongoCollection<MediaAssetRecord>('media_assets');
  if (col) {
    return col.findOne({ id: assetId }, { projection: { _id: 0 } });
  }
  return memoryAssets.get(assetId) ?? null;
}

export type LearningMediaStatus = 'active' | 'archived' | 'all';

export interface ListLearningMediaOptions {
  includeArchived?: boolean;
  /** 1-based page. Omit for the legacy "first N" list used by CMS pickers. */
  page?: number;
  pageSize?: number;
  status?: LearningMediaStatus;
  kind?: 'image' | 'audio' | 'document';
  q?: string;
}

export interface LearningMediaListResult {
  assets: MediaAssetRecord[];
  total: number;
  counts: { active: number; archived: number };
  bucket: string;
  provider: string;
}

/** Legacy cap for callers that need the whole library (CMS media pickers). */
const LEGACY_MEDIA_LIMIT = 120;
const DEFAULT_PAGE_SIZE = 12;
const MAX_PAGE_SIZE = 60;
const MAX_SEARCH_LENGTH = 80;

function escapeRegex(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

export async function listLearningMedia(
  options?: ListLearningMediaOptions
): Promise<LearningMediaListResult> {
  const includeArchived = Boolean(options?.includeArchived);
  const status: LearningMediaStatus =
    options?.status ?? (includeArchived ? 'all' : 'active');
  const kind = options?.kind;
  const q = options?.q?.trim().slice(0, MAX_SEARCH_LENGTH) || '';
  const summary = await getActiveStorageSummary();

  const matchesQuery = (a: MediaAssetRecord) => {
    if (kind && a.kind !== kind) return false;
    if (!q) return true;
    const needle = q.toLowerCase();
    return (
      a.title.toLowerCase().includes(needle) ||
      a.locale.toLowerCase().includes(needle)
    );
  };
  const matchesStatus = (a: MediaAssetRecord) =>
    status === 'active' ? !a.archivedAt : status === 'archived' ? Boolean(a.archivedAt) : true;

  const needsPage =
    typeof options?.page === 'number' || typeof options?.pageSize === 'number';
  const pageSize = needsPage
    ? Math.min(Math.max(Math.trunc(options?.pageSize ?? DEFAULT_PAGE_SIZE), 1), MAX_PAGE_SIZE)
    : LEGACY_MEDIA_LIMIT;
  const page = needsPage ? Math.max(Math.trunc(options?.page ?? 1), 1) : 1;

  const col = await getMongoCollection<MediaAssetRecord>('media_assets');
  if (col) {
    const baseFilter: Record<string, unknown> = {};
    if (kind) baseFilter.kind = kind;
    if (q) {
      const pattern = escapeRegex(q);
      baseFilter.$or = [
        { title: { $regex: pattern, $options: 'i' } },
        { locale: { $regex: pattern, $options: 'i' } },
      ];
    }
    const activeClause = {
      $or: [{ archivedAt: null }, { archivedAt: { $exists: false } }],
    };
    const archivedClause = { archivedAt: { $ne: null } };
    const statusClause =
      status === 'active' ? [activeClause] : status === 'archived' ? [archivedClause] : [];
    const filter =
      statusClause.length > 0 ? { $and: [baseFilter, ...statusClause] } : baseFilter;

    const [total, activeCount, archivedCount] = await Promise.all([
      col.countDocuments(filter),
      col.countDocuments({ $and: [baseFilter, activeClause] }),
      col.countDocuments({ $and: [baseFilter, archivedClause] }),
    ]);
    const docs = await col
      .find(filter, { projection: { _id: 0 } })
      .sort({ createdAt: -1 })
      .skip((page - 1) * pageSize)
      .limit(pageSize)
      .toArray();
    return {
      assets: docs,
      total: needsPage ? total : docs.length,
      counts: { active: activeCount, archived: archivedCount },
      bucket: summary.bucket,
      provider: summary.provider,
    };
  }

  const all = Array.from(memoryAssets.values())
    .filter(matchesQuery)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  const counts = {
    active: all.filter((a) => !a.archivedAt).length,
    archived: all.filter((a) => Boolean(a.archivedAt)).length,
  };
  const filtered = all.filter(matchesStatus);
  const assets = filtered.slice((page - 1) * pageSize, page * pageSize);
  return {
    assets,
    total: needsPage ? filtered.length : assets.length,
    counts,
    bucket: summary.bucket,
    provider: summary.provider,
  };
}

export async function deleteLearningMedia(
  assetId: string,
  mode: 'soft' | 'hard' = 'soft'
): Promise<{ ok: boolean; mode: 'soft' | 'hard'; asset?: MediaAssetRecord }> {
  const col = await getMongoCollection<MediaAssetRecord>('media_assets');
  let target: MediaAssetRecord | null = null;

  if (col) {
    target = await col.findOne({ id: assetId }, { projection: { _id: 0 } });
  } else {
    target = memoryAssets.get(assetId) ?? null;
  }

  if (!target) return { ok: false, mode };

  if (mode === 'hard') {
    await deleteObjectFromStorage({
      storageConnectionId: target.storageConnectionId,
      storageBucket: target.storageBucket,
      storagePath: target.storagePath,
      storageProvider: target.storageProvider,
    });

    memoryAssets.delete(assetId);
    if (col) {
      await col.deleteOne({ id: assetId });
    }
    return { ok: true, mode: 'hard' };
  }

  // Soft delete / Archive: keep underlying object intact in R2/S3/local for instant restore
  const archived: MediaAssetRecord = {
    ...target,
    archivedAt: new Date().toISOString(),
  };
  memoryAssets.set(assetId, archived);
  if (col) {
    await col.updateOne(
      { id: assetId },
      { $set: { archivedAt: archived.archivedAt } }
    );
  }
  return { ok: true, mode: 'soft', asset: archived };
}

export async function restoreLearningMedia(
  assetId: string
): Promise<MediaAssetRecord | null> {
  const col = await getMongoCollection<MediaAssetRecord>('media_assets');
  const existing = col
    ? await col.findOne({ id: assetId }, { projection: { _id: 0 } })
    : memoryAssets.get(assetId) ?? null;

  if (!existing) return null;
  const restored: MediaAssetRecord = { ...existing, archivedAt: null };
  memoryAssets.set(assetId, restored);
  if (col) {
    await col.updateOne({ id: assetId }, { $set: { archivedAt: null } });
  }
  return restored;
}

export async function getStorageBucketName(): Promise<string> {
  const summary = await getActiveStorageSummary();
  return summary.bucket;
}
