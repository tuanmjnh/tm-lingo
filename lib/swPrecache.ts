'use client';

import type {
  ExperienceMode,
  LearningPackageSummary,
  ResolvedLessonPayload,
  StoryBook,
  VoiceProfile,
} from '@/packages/contracts/types';
import { resolveVisualAsset } from '@/lib/assetRegistry';
import { apiClient } from '@/lib/apiClient';
import {
  cacheContent,
  clearAllCachedContent,
  deleteCachedContent,
  getCachedContentCount,
  getPendingQueueCount,
} from '@/lib/offlineQueue';
import { prefetchSpeech } from '@/lib/audio/speechPlayer';

// Must stay aligned with public/push-sw.js & lib/audio/speechPlayer.ts
export const CACHE_SHELL = 'tm-lingo-shell-v2';
export const CACHE_LESSON = 'tm-lingo-lesson-assets-v2';
export const CACHE_STORY = 'tm-lingo-story-assets-v2';
export const CACHE_RUNTIME = 'tm-lingo-runtime-media-v2';
export const CACHE_TTS = 'tm-lingo-tts-audio-v1';

const OFFLINE_PACKS_STORAGE_KEY = 'tm_lingo_offline_packs_v1';
const OPAQUE_RESPONSE_ESTIMATE_BYTES = 48 * 1024;

export type OfflineCacheStatus = 'idle' | 'caching' | 'ready';

export interface OfflineCacheRecord {
  status: OfflineCacheStatus;
  cachedCount: number;
  totalCount: number;
}

export interface OfflinePackEntry {
  id: string;
  kind: 'lesson' | 'story';
  resourceId: string;
  title: string;
  locale: string;
  explanationLocale?: string;
  assetCount: number;
  audioCount: number;
  estimatedBytes: number;
  urls: string[];
  idbKeys: string[];
  downloadedAt: string;
}

export interface OfflineStorageBucketStats {
  entries: number;
  estimatedBytes: number;
}

export interface OfflineStorageReport {
  supported: boolean;
  quotaBytes: number | null;
  usageBytes: number | null;
  percentUsed: number | null;
  persisted: boolean | null;
  totalCachedBytes: number;
  totalCachedEntries: number;
  lessons: OfflineStorageBucketStats;
  stories: OfflineStorageBucketStats;
  ttsAudio: OfflineStorageBucketStats;
  runtimeMedia: OfflineStorageBucketStats;
  indexedDbContentCount: number;
  pendingSyncCount: number;
  packs: OfflinePackEntry[];
}

export interface OfflineDownloadProgress {
  phase: 'assets' | 'audio';
  done: number;
  total: number;
}

const DEFAULT_RECORD: OfflineCacheRecord = {
  status: 'idle',
  cachedCount: 0,
  totalCount: 0,
};

const lastPrecachedByBucket: Record<'lesson' | 'story', string> = {
  lesson: '',
  story: '',
};

const statusMap = new Map<string, OfflineCacheRecord>();
const listeners = new Set<() => void>();
let swMessageListenerBound = false;

function notifyListeners(): void {
  listeners.forEach((fn) => {
    try {
      fn();
    } catch {
      // ignore
    }
  });
}

function setStatusRecord(key: string, record: OfflineCacheRecord): void {
  statusMap.set(key, record);
  notifyListeners();
}

function ensureSwMessageListener(): void {
  if (
    swMessageListenerBound ||
    typeof window === 'undefined' ||
    !('serviceWorker' in navigator)
  ) {
    return;
  }
  swMessageListenerBound = true;
  navigator.serviceWorker.addEventListener('message', (event: MessageEvent) => {
    const data = event.data as
      | {
          type?: string;
          bucket?: 'lesson' | 'story';
          resourceId?: string;
          cachedCount?: number;
          totalCount?: number;
          fullyCached?: boolean;
        }
      | undefined;

    if (!data || data.type !== 'PRECACHE_COMPLETE' || !data.resourceId) {
      return;
    }

    const totalCount = Number(data.totalCount) || 0;
    const cachedCount = Number(data.cachedCount) || 0;
    const isFullyCached =
      Boolean(data.fullyCached) || (totalCount > 0 && cachedCount >= totalCount);

    const statusKey = `${data.bucket || 'lesson'}:${data.resourceId}`;
    setStatusRecord(statusKey, {
      status: isFullyCached ? 'ready' : 'idle',
      cachedCount,
      totalCount,
    });
  });
}

// ---------- Pack Registry Persistence ----------

function readPackRegistry(): OfflinePackEntry[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(OFFLINE_PACKS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter(
        (item): item is OfflinePackEntry =>
          Boolean(item) &&
          typeof item === 'object' &&
          typeof (item as OfflinePackEntry).id === 'string' &&
          typeof (item as OfflinePackEntry).resourceId === 'string' &&
          ((item as OfflinePackEntry).kind === 'lesson' ||
            (item as OfflinePackEntry).kind === 'story')
      )
      .sort((a, b) => b.downloadedAt.localeCompare(a.downloadedAt));
  } catch {
    return [];
  }
}

function writePackRegistry(entries: OfflinePackEntry[]): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(
      OFFLINE_PACKS_STORAGE_KEY,
      JSON.stringify(entries)
    );
  } catch {
    // ignore localStorage quota errors
  }
  notifyListeners();
}

function upsertPackRegistryEntry(entry: OfflinePackEntry): void {
  const existing = readPackRegistry().filter((item) => item.id !== entry.id);
  writePackRegistry([entry, ...existing]);
}

export function listOfflinePacks(): OfflinePackEntry[] {
  return readPackRegistry();
}

export function getOfflinePackById(packId: string): OfflinePackEntry | undefined {
  return readPackRegistry().find((item) => item.id === packId);
}

export function buildLessonPackId(lessonId: string, locale: string): string {
  return `lesson:${lessonId}:${locale}`;
}

export function buildStoryPackId(storyId: string, locale: string): string {
  return `story:${storyId}:${locale}`;
}

export function isLessonPackDownloaded(
  lessonId: string,
  locale?: string
): boolean {
  const packs = readPackRegistry();
  return packs.some(
    (p) =>
      p.kind === 'lesson' &&
      p.resourceId === lessonId &&
      (!locale || p.locale === locale)
  );
}

export function isStoryPackDownloaded(
  storyId: string,
  locale?: string
): boolean {
  const packs = readPackRegistry();
  return packs.some(
    (p) =>
      p.kind === 'story' &&
      p.resourceId === storyId &&
      (!locale || p.locale === locale)
  );
}

export function formatStorageBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0 KB';
  if (bytes < 1024) return `${Math.round(bytes)} B`;
  const kb = bytes / 1024;
  if (kb < 1024) return `${kb < 10 ? kb.toFixed(1) : Math.round(kb)} KB`;
  const mb = kb / 1024;
  if (mb < 1024) return `${mb < 10 ? mb.toFixed(2) : mb.toFixed(1)} MB`;
  const gb = mb / 1024;
  return `${gb.toFixed(2)} GB`;
}

// ---------- Resource Keys & Subscriptions ----------

export function getLessonResourceKey(lesson: ResolvedLessonPayload): string {
  return `${lesson.lessonId}:${lesson.mode}:${lesson.learningLocale}`;
}

export function getLessonOfflineStatus(resourceKey: string): OfflineCacheRecord {
  return statusMap.get(`lesson:${resourceKey}`) ?? DEFAULT_RECORD;
}

export function getStoryResourceKey(
  storyId: string,
  narrationLocale: string
): string {
  return `${storyId}:${narrationLocale}`;
}

export function getStoryOfflineStatus(resourceKey: string): OfflineCacheRecord {
  return statusMap.get(`story:${resourceKey}`) ?? DEFAULT_RECORD;
}

export function subscribeOfflineCacheStatus(listener: () => void): () => void {
  ensureSwMessageListener();
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

// ---------- URL Collection Helpers ----------

function addIfValidAssetUrl(set: Set<string>, raw?: string | null): void {
  if (!raw || typeof raw !== 'string') return;
  const trimmed = raw.trim();
  if (!trimmed || trimmed.startsWith('data:')) return;
  if (
    trimmed.startsWith('/') ||
    trimmed.startsWith('https://') ||
    trimmed.startsWith('http://')
  ) {
    set.add(trimmed);
  }
}

function addResolvedAssetRef(set: Set<string>, assetRef?: string | null): void {
  if (!assetRef) return;
  const resolved = resolveVisualAsset(assetRef);
  addIfValidAssetUrl(set, resolved.src);
}

function getPackageCoverRef(pkgId: string, topicId?: string): string {
  if (pkgId === 'lp-farm-a1' || topicId?.includes('farm')) {
    return 'img-story-sunny-farm';
  }
  if (pkgId === 'lp-fruits-a1' || topicId?.includes('fruit')) {
    return 'img-story-fruit-market';
  }
  if (pkgId.includes('primary') || pkgId.includes('6-8')) {
    return 'img-story-sunny-farm';
  }
  if (pkgId.includes('science') || pkgId.includes('9-11')) {
    return 'img-story-fruit-market';
  }
  return 'img-apple';
}

function collectLessonAssetUrls(
  lesson: ResolvedLessonPayload,
  pkg?: LearningPackageSummary | null
): string[] {
  const urls = new Set<string>();

  const lessonQuery = new URLSearchParams({
    mode: lesson.mode,
    learningLocale: lesson.learningLocale,
    explanationLocale: lesson.explanationLocale,
  });
  urls.add(
    `/api/v1/lessons/${encodeURIComponent(lesson.lessonId)}?${lessonQuery.toString()}`
  );
  urls.add('/api/v1/packages');
  urls.add(`/api/v1/voices?locale=${encodeURIComponent(lesson.learningLocale)}`);

  addResolvedAssetRef(urls, getPackageCoverRef(lesson.lessonId, pkg?.topicId));

  for (const act of lesson.activities) {
    addIfValidAssetUrl(urls, act.spokenAudioUrl);
    if (act.options) {
      for (const opt of act.options) {
        addResolvedAssetRef(urls, opt.assetRef);
      }
    }
    if (act.pairs) {
      for (const pair of act.pairs) {
        addResolvedAssetRef(urls, pair.assetRef);
      }
    }
  }

  return Array.from(urls).slice(0, 120);
}

function collectStoryAssetUrls(
  story: StoryBook,
  narrationLocale: string
): string[] {
  const urls = new Set<string>();

  urls.add(`/api/v1/stories/${encodeURIComponent(story.id)}`);
  urls.add('/api/v1/stories');
  urls.add(`/api/v1/voices?locale=${encodeURIComponent(narrationLocale)}`);

  addResolvedAssetRef(urls, story.coverAssetRef);

  for (const seg of story.segments) {
    addResolvedAssetRef(urls, seg.assetRef);
    if (seg.audioUrlByLocale) {
      for (const audioUrl of Object.values(seg.audioUrlByLocale)) {
        addIfValidAssetUrl(urls, audioUrl);
      }
    }
  }

  return Array.from(urls).slice(0, 120);
}

// ---------- Cache Storage Primitives ----------

async function estimateResponseBytes(response: Response): Promise<number> {
  if (response.type === 'opaque') {
    return OPAQUE_RESPONSE_ESTIMATE_BYTES;
  }
  const contentLength = response.headers.get('content-length');
  if (contentLength) {
    const parsed = Number(contentLength);
    if (Number.isFinite(parsed) && parsed > 0) return parsed;
  }
  try {
    const blob = await response.clone().blob();
    return blob.size;
  } catch {
    return 0;
  }
}

async function measureCacheBucket(
  cacheName: string
): Promise<OfflineStorageBucketStats> {
  if (typeof window === 'undefined' || !('caches' in window)) {
    return { entries: 0, estimatedBytes: 0 };
  }
  try {
    const exists = await window.caches.has(cacheName);
    if (!exists) return { entries: 0, estimatedBytes: 0 };
    const cache = await window.caches.open(cacheName);
    const keys = await cache.keys();
    if (keys.length === 0) return { entries: 0, estimatedBytes: 0 };

    let totalBytes = 0;
    const batchSize = 12;
    for (let i = 0; i < keys.length; i += batchSize) {
      const batch = keys.slice(i, i + batchSize);
      const sizes = await Promise.all(
        batch.map(async (req) => {
          const res = await cache.match(req);
          if (!res) return 0;
          return estimateResponseBytes(res);
        })
      );
      totalBytes += sizes.reduce((sum, n) => sum + n, 0);
    }

    return { entries: keys.length, estimatedBytes: totalBytes };
  } catch {
    return { entries: 0, estimatedBytes: 0 };
  }
}

async function measureUrlsBytes(
  cacheName: string,
  urls: string[]
): Promise<number> {
  if (typeof window === 'undefined' || !('caches' in window) || urls.length === 0) {
    return 0;
  }
  try {
    const cache = await window.caches.open(cacheName);
    let totalBytes = 0;
    const batchSize = 10;
    for (let i = 0; i < urls.length; i += batchSize) {
      const batch = urls.slice(i, i + batchSize);
      const sizes = await Promise.all(
        batch.map(async (rawUrl) => {
          const url = new URL(rawUrl, window.location.origin).toString();
          const res = (await cache.match(url)) || (await window.caches.match(url));
          if (!res) return 0;
          return estimateResponseBytes(res);
        })
      );
      totalBytes += sizes.reduce((sum, n) => sum + n, 0);
    }
    return totalBytes;
  } catch {
    return 0;
  }
}

async function checkUrlsInCache(
  cacheName: string,
  urls: string[]
): Promise<{ cachedCount: number; totalCount: number }> {
  if (typeof window === 'undefined' || !('caches' in window) || urls.length === 0) {
    return { cachedCount: 0, totalCount: urls.length };
  }
  try {
    const cache = await window.caches.open(cacheName);
    const normalized = urls.map((u) =>
      new URL(u, window.location.origin).toString()
    );
    const checks = await Promise.all(
      normalized.map(async (url) => {
        const hit = (await cache.match(url)) || (await window.caches.match(url));
        return Boolean(hit);
      })
    );
    return {
      cachedCount: checks.filter(Boolean).length,
      totalCount: normalized.length,
    };
  } catch {
    return { cachedCount: 0, totalCount: urls.length };
  }
}

async function directCacheStore(
  bucket: 'lesson' | 'story',
  urls: string[],
  onProgress?: (done: number, total: number) => void
): Promise<{ cachedCount: number; totalCount: number; normalizedUrls: string[] }> {
  if (typeof window === 'undefined' || !('caches' in window)) {
    return { cachedCount: 0, totalCount: urls.length, normalizedUrls: [] };
  }
  const cacheName = bucket === 'story' ? CACHE_STORY : CACHE_LESSON;
  try {
    const cache = await window.caches.open(cacheName);
    const normalized = Array.from(
      new Set(
        urls
          .slice(0, 120)
          .map((u) => new URL(u, window.location.origin).toString())
      )
    );

    let cachedCount = 0;
    let processed = 0;
    const batchSize = 5;
    for (let i = 0; i < normalized.length; i += batchSize) {
      const batch = normalized.slice(i, i + batchSize);
      const results = await Promise.all(
        batch.map(async (url) => {
          const parsed = new URL(url);
          const sameOrigin = parsed.origin === window.location.origin;
          const isApi = sameOrigin && parsed.pathname.startsWith('/api/');
          if (!isApi) {
            const hit = await cache.match(url);
            if (hit) return true;
          }
          try {
            const res = await fetch(url, {
              method: 'GET',
              mode: sameOrigin ? 'same-origin' : 'cors',
              credentials: sameOrigin ? 'same-origin' : 'omit',
            });
            if (res.ok) {
              await cache.put(url, res.clone());
              return true;
            }
          } catch {
            if (!sameOrigin) {
              try {
                const opaque = await fetch(url, {
                  method: 'GET',
                  mode: 'no-cors',
                  credentials: 'omit',
                });
                if (opaque.type === 'opaque') {
                  await cache.put(url, opaque.clone());
                  return true;
                }
              } catch {
                return false;
              }
            }
          }
          return false;
        })
      );
      cachedCount += results.filter(Boolean).length;
      processed += batch.length;
      onProgress?.(processed, normalized.length);
    }

    return {
      cachedCount,
      totalCount: normalized.length,
      normalizedUrls: normalized,
    };
  } catch {
    return { cachedCount: 0, totalCount: urls.length, normalizedUrls: [] };
  }
}

async function dispatchPrecache(
  bucket: 'lesson' | 'story',
  resourceId: string,
  urls: string[],
  options: { force?: boolean } = {}
): Promise<void> {
  if (typeof window === 'undefined') return;
  ensureSwMessageListener();

  const deduped = Array.from(new Set(urls)).slice(0, 120);
  if (deduped.length === 0) return;

  const statusKey = `${bucket}:${resourceId}`;
  const cacheName = bucket === 'story' ? CACHE_STORY : CACHE_LESSON;

  // Check if already fully cached (important after reload or when offline)
  const existingStats = await checkUrlsInCache(cacheName, deduped);
  if (
    existingStats.totalCount > 0 &&
    existingStats.cachedCount >= existingStats.totalCount
  ) {
    setStatusRecord(statusKey, {
      status: 'ready',
      cachedCount: existingStats.cachedCount,
      totalCount: existingStats.totalCount,
    });
    if (
      !options.force ||
      (typeof navigator !== 'undefined' && !navigator.onLine)
    ) {
      return;
    }
  }

  if (typeof navigator !== 'undefined' && !navigator.onLine) return;

  const signature = `${resourceId}:${deduped.length}`;
  if (
    !options.force &&
    lastPrecachedByBucket[bucket] === signature &&
    statusMap.get(statusKey)?.status === 'ready'
  ) {
    return;
  }
  lastPrecachedByBucket[bucket] = signature;

  if (statusMap.get(statusKey)?.status !== 'ready') {
    setStatusRecord(statusKey, {
      status: 'caching',
      cachedCount: existingStats.cachedCount,
      totalCount: deduped.length,
    });
  }

  if ('serviceWorker' in navigator) {
    try {
      const reg = await navigator.serviceWorker.ready;
      const worker = reg.active || navigator.serviceWorker.controller;
      if (worker) {
        worker.postMessage({
          type: 'PRECACHE_ASSETS',
          bucket,
          resourceId,
          urls: deduped,
        });
        return;
      }
    } catch {
      // fall through to direct window.caches store
    }
  }

  const stats = await directCacheStore(bucket, deduped);
  setStatusRecord(statusKey, {
    status:
      stats.totalCount > 0 && stats.cachedCount >= stats.totalCount
        ? 'ready'
        : 'idle',
    cachedCount: stats.cachedCount,
    totalCount: stats.totalCount,
  });
}

// ---------- Lesson & Story Precache APIs ----------

/**
 * Verifies Cache API status for a lesson package (works offline too).
 */
export async function verifyLessonOfflineReady(
  lesson: ResolvedLessonPayload,
  pkg?: LearningPackageSummary | null
): Promise<OfflineCacheRecord> {
  const resourceId = getLessonResourceKey(lesson);
  const urls = collectLessonAssetUrls(lesson, pkg);
  const stats = await checkUrlsInCache(CACHE_LESSON, urls);
  const record: OfflineCacheRecord = {
    status:
      stats.totalCount > 0 && stats.cachedCount >= stats.totalCount
        ? 'ready'
        : getLessonOfflineStatus(resourceId).status,
    cachedCount: stats.cachedCount,
    totalCount: stats.totalCount,
  };
  setStatusRecord(`lesson:${resourceId}`, record);
  return record;
}

/**
 * Pre-caches the active lesson package's API payload, cover art, activity options,
 * match pairs, and pre-recorded audio into the Service Worker Cache API.
 */
export async function precacheActiveLessonAssets(
  lesson: ResolvedLessonPayload,
  pkg?: LearningPackageSummary | null
): Promise<void> {
  const urls = collectLessonAssetUrls(lesson, pkg);
  await dispatchPrecache('lesson', getLessonResourceKey(lesson), urls);
}

/**
 * Verifies Cache API status for a storybook (works offline too).
 */
export async function verifyStoryOfflineReady(
  story: StoryBook,
  narrationLocale: string
): Promise<OfflineCacheRecord> {
  const resourceId = getStoryResourceKey(story.id, narrationLocale);
  const urls = collectStoryAssetUrls(story, narrationLocale);
  const stats = await checkUrlsInCache(CACHE_STORY, urls);
  const record: OfflineCacheRecord = {
    status:
      stats.totalCount > 0 && stats.cachedCount >= stats.totalCount
        ? 'ready'
        : getStoryOfflineStatus(resourceId).status,
    cachedCount: stats.cachedCount,
    totalCount: stats.totalCount,
  };
  setStatusRecord(`story:${resourceId}`, record);
  return record;
}

/**
 * Checks which stories in a library list have their core story payload cached offline.
 */
export async function getCachedStoryIds(stories: StoryBook[]): Promise<string[]> {
  if (
    typeof window === 'undefined' ||
    !('caches' in window) ||
    stories.length === 0
  ) {
    return [];
  }
  try {
    const cache = await window.caches.open(CACHE_STORY);
    const registryStoryIds = new Set(
      readPackRegistry()
        .filter((p) => p.kind === 'story')
        .map((p) => p.resourceId)
    );
    const checks = await Promise.all(
      stories.map(async (s) => {
        if (registryStoryIds.has(s.id)) return s.id;
        const storyUrl = new URL(
          `/api/v1/stories/${encodeURIComponent(s.id)}`,
          window.location.origin
        ).toString();
        const hit =
          (await cache.match(storyUrl)) || (await window.caches.match(storyUrl));
        return hit ? s.id : null;
      })
    );
    return checks.filter((id): id is string => Boolean(id));
  } catch {
    return [];
  }
}

/**
 * Pre-caches a storybook's API payload, cover image, page illustrations, and
 * narration audio URLs into the Service Worker Cache API.
 */
export async function precacheStorybookAssets(
  story: StoryBook,
  narrationLocale: string,
  options: { force?: boolean } = {}
): Promise<void> {
  const urls = collectStoryAssetUrls(story, narrationLocale);
  await dispatchPrecache(
    'story',
    getStoryResourceKey(story.id, narrationLocale),
    urls,
    options
  );
}

// ---------- Multi-Pack Explicit Download & Management APIs ----------

/**
 * Explicitly downloads a complete offline lesson pack (guided + flashcards payloads
 * in IndexedDB, all images/API responses in Cache Storage, and optional TTS audio clips).
 */
export async function downloadLessonOfflinePack(params: {
  packageId: string;
  title: string;
  learningLocale: string;
  explanationLocale: string;
  pkg?: LearningPackageSummary | null;
  activeLesson?: ResolvedLessonPayload | null;
  includeAudio?: boolean;
  accent?: string;
  voiceProfile?: VoiceProfile | null;
  onProgress?: (progress: OfflineDownloadProgress) => void;
}): Promise<OfflinePackEntry> {
  const {
    packageId,
    title,
    learningLocale,
    explanationLocale,
    pkg,
    activeLesson,
    includeAudio = true,
    accent,
    voiceProfile,
    onProgress,
  } = params;

  const modesToFetch: ExperienceMode[] = ['guided', 'flashcards'];
  if (
    activeLesson &&
    !modesToFetch.includes(activeLesson.mode)
  ) {
    modesToFetch.unshift(activeLesson.mode);
  }

  const payloads: ResolvedLessonPayload[] = [];
  const idbKeys: string[] = [];

  for (const mode of modesToFetch) {
    const idbKey = `lesson:${packageId}:${mode}:${learningLocale}:${explanationLocale}`;
    if (
      activeLesson &&
      activeLesson.lessonId === packageId &&
      activeLesson.mode === mode &&
      activeLesson.learningLocale === learningLocale &&
      activeLesson.explanationLocale === explanationLocale
    ) {
      payloads.push(activeLesson);
      await cacheContent(idbKey, activeLesson);
      idbKeys.push(idbKey);
      continue;
    }

    try {
      const res = await apiClient.getLesson({
        lessonId: packageId,
        mode,
        learningLocale,
        explanationLocale,
      });
      payloads.push(res.lesson);
      await cacheContent(idbKey, res.lesson);
      idbKeys.push(idbKey);
    } catch {
      // If secondary mode fails, keep primary payload
    }
  }

  if (payloads.length === 0) {
    throw new Error('Could not fetch lesson content for offline download.');
  }

  const allUrls = new Set<string>();
  for (const lessonPayload of payloads) {
    for (const url of collectLessonAssetUrls(lessonPayload, pkg)) {
      allUrls.add(url);
    }
  }

  const urlList = Array.from(allUrls);
  const storeStats = await directCacheStore('lesson', urlList, (done, total) => {
    onProgress?.({ phase: 'assets', done, total });
  });

  // Prefetch TTS audio for unique spoken phrases so listening works offline
  let audioCount = 0;
  if (includeAudio) {
    const uniqueSpoken = new Map<string, { text: string; locale: string }>();
    for (const payload of payloads) {
      for (const act of payload.activities) {
        if (act.spokenText?.trim() && !act.spokenAudioUrl) {
          const loc = act.spokenLocale || learningLocale;
          const key = `${loc}:${act.spokenText.trim().toLowerCase()}`;
          if (!uniqueSpoken.has(key)) {
            uniqueSpoken.set(key, { text: act.spokenText.trim(), locale: loc });
          }
        }
      }
    }
    const items = Array.from(uniqueSpoken.values()).slice(0, 24);
    let done = 0;
    onProgress?.({ phase: 'audio', done: 0, total: items.length });
    for (const item of items) {
      try {
        await prefetchSpeech({
          text: item.text,
          locale: item.locale,
          accent,
          voiceProfile: voiceProfile ?? null,
        });
        audioCount += 1;
      } catch {
        // continue with remaining audio clips
      }
      done += 1;
      onProgress?.({ phase: 'audio', done, total: items.length });
    }
  }

  // Update per-lesson status records for any fetched mode
  for (const payload of payloads) {
    const resourceKey = getLessonResourceKey(payload);
    setStatusRecord(`lesson:${resourceKey}`, {
      status: 'ready',
      cachedCount: storeStats.cachedCount,
      totalCount: storeStats.totalCount,
    });
  }

  const measuredAssetBytes = await measureUrlsBytes(
    CACHE_LESSON,
    storeStats.normalizedUrls
  );
  // Rough 22KB average for prefetched short TTS phrases when audio is included
  const estimatedBytes = measuredAssetBytes + audioCount * 22 * 1024;

  const entry: OfflinePackEntry = {
    id: buildLessonPackId(packageId, learningLocale),
    kind: 'lesson',
    resourceId: packageId,
    title,
    locale: learningLocale,
    explanationLocale,
    assetCount: storeStats.cachedCount,
    audioCount,
    estimatedBytes,
    urls: storeStats.normalizedUrls,
    idbKeys,
    downloadedAt: new Date().toISOString(),
  };

  upsertPackRegistryEntry(entry);
  return entry;
}

/**
 * Registers an already-cached storybook into the multi-pack registry (used by StoryReader).
 */
export async function registerStoryOfflinePack(params: {
  story: StoryBook;
  narrationLocale: string;
  audioCount?: number;
}): Promise<OfflinePackEntry> {
  const { story, narrationLocale, audioCount = 0 } = params;
  const urls = collectStoryAssetUrls(story, narrationLocale);
  const normalizedUrls =
    typeof window !== 'undefined'
      ? urls.map((u) => new URL(u, window.location.origin).toString())
      : urls;
  const measuredAssetBytes = await measureUrlsBytes(CACHE_STORY, normalizedUrls);
  const estimatedBytes = measuredAssetBytes + audioCount * 42 * 1024;
  const title =
    story.titles[narrationLocale] ||
    story.titles.vi ||
    story.titles.en ||
    Object.values(story.titles)[0] ||
    story.id;

  const entry: OfflinePackEntry = {
    id: buildStoryPackId(story.id, narrationLocale),
    kind: 'story',
    resourceId: story.id,
    title,
    locale: narrationLocale,
    assetCount: normalizedUrls.length,
    audioCount,
    estimatedBytes,
    urls: normalizedUrls,
    idbKeys: [`story:${story.id}`],
    downloadedAt: new Date().toISOString(),
  };

  upsertPackRegistryEntry(entry);
  return entry;
}

/**
 * Explicitly downloads a full storybook offline pack (JSON in IndexedDB, cover &
 * segment images/audio in Cache Storage, plus optional per-page TTS narration).
 */
export async function downloadStoryOfflinePack(params: {
  story: StoryBook;
  narrationLocale: string;
  includeAudio?: boolean;
  accent?: string;
  voiceProfile?: VoiceProfile | null;
  onProgress?: (progress: OfflineDownloadProgress) => void;
}): Promise<OfflinePackEntry> {
  const {
    story,
    narrationLocale,
    includeAudio = true,
    accent,
    voiceProfile,
    onProgress,
  } = params;

  await cacheContent(`story:${story.id}`, story);

  const urls = collectStoryAssetUrls(story, narrationLocale);
  const storeStats = await directCacheStore('story', urls, (done, total) => {
    onProgress?.({ phase: 'assets', done, total });
  });

  let audioCount = 0;
  if (includeAudio) {
    const totalPages = story.segments.length;
    onProgress?.({ phase: 'audio', done: 0, total: totalPages });
    let done = 0;
    for (const seg of story.segments) {
      const text =
        seg.textByLocale[narrationLocale] ??
        seg.textByLocale.en ??
        Object.values(seg.textByLocale)[0] ??
        '';
      if (text && !seg.audioUrlByLocale?.[narrationLocale]) {
        try {
          await prefetchSpeech({
            text,
            locale: narrationLocale,
            accent,
            voiceProfile: voiceProfile ?? null,
          });
          audioCount += 1;
        } catch {
          // continue caching remaining pages
        }
      } else if (seg.audioUrlByLocale?.[narrationLocale]) {
        audioCount += 1;
      }
      done += 1;
      onProgress?.({ phase: 'audio', done, total: totalPages });
    }
  }

  const resourceKey = getStoryResourceKey(story.id, narrationLocale);
  setStatusRecord(`story:${resourceKey}`, {
    status:
      storeStats.totalCount > 0 && storeStats.cachedCount >= storeStats.totalCount
        ? 'ready'
        : 'idle',
    cachedCount: storeStats.cachedCount,
    totalCount: storeStats.totalCount,
  });

  return registerStoryOfflinePack({
    story,
    narrationLocale,
    audioCount,
  });
}

/**
 * Removes a single downloaded offline pack while preserving any assets shared with
 * other installed packs.
 */
export async function removeOfflinePack(packId: string): Promise<void> {
  const allPacks = readPackRegistry();
  const target = allPacks.find((p) => p.id === packId);
  if (!target) return;

  const remaining = allPacks.filter((p) => p.id !== packId);
  const sharedUrls = new Set<string>();
  const sharedIdbKeys = new Set<string>();

  for (const pack of remaining) {
    if (pack.kind === target.kind) {
      for (const u of pack.urls) sharedUrls.add(u);
    }
    for (const k of pack.idbKeys) sharedIdbKeys.add(k);
  }

  if (typeof window !== 'undefined' && 'caches' in window) {
    const cacheName = target.kind === 'story' ? CACHE_STORY : CACHE_LESSON;
    try {
      const cache = await window.caches.open(cacheName);
      await Promise.all(
        target.urls
          .filter((u) => !sharedUrls.has(u))
          .map((u) => cache.delete(u))
      );
    } catch {
      // ignore delete errors
    }
  }

  await Promise.all(
    target.idbKeys
      .filter((k) => !sharedIdbKeys.has(k))
      .map((k) => deleteCachedContent(k))
  );

  // Reset in-memory status entries matching this resource
  for (const key of Array.from(statusMap.keys())) {
    if (key.startsWith(`${target.kind}:${target.resourceId}:`)) {
      statusMap.set(key, DEFAULT_RECORD);
    }
  }

  writePackRegistry(remaining);
}

// ---------- Storage Quota & Cache Diagnostics ----------

export async function getOfflineStorageReport(): Promise<OfflineStorageReport> {
  const supported =
    typeof window !== 'undefined' && 'caches' in window;

  let quotaBytes: number | null = null;
  let usageBytes: number | null = null;
  let percentUsed: number | null = null;
  let persisted: boolean | null = null;

  if (typeof navigator !== 'undefined' && navigator.storage) {
    try {
      const est = await navigator.storage.estimate();
      if (typeof est.quota === 'number' && est.quota > 0) {
        quotaBytes = est.quota;
      }
      if (typeof est.usage === 'number' && est.usage >= 0) {
        usageBytes = est.usage;
      }
      if (quotaBytes && usageBytes !== null) {
        percentUsed = Math.min(100, Math.round((usageBytes / quotaBytes) * 1000) / 10);
      }
    } catch {
      // estimate unavailable
    }

    try {
      if (typeof navigator.storage.persisted === 'function') {
        persisted = await navigator.storage.persisted();
      }
    } catch {
      persisted = null;
    }
  }

  const [
    lessons,
    stories,
    ttsAudio,
    runtimeBucket,
    shellBucket,
    indexedDbContentCount,
    pendingSyncCount,
  ] = await Promise.all([
    measureCacheBucket(CACHE_LESSON),
    measureCacheBucket(CACHE_STORY),
    measureCacheBucket(CACHE_TTS),
    measureCacheBucket(CACHE_RUNTIME),
    measureCacheBucket(CACHE_SHELL),
    getCachedContentCount(),
    getPendingQueueCount(),
  ]);

  const runtimeMedia: OfflineStorageBucketStats = {
    entries: runtimeBucket.entries + shellBucket.entries,
    estimatedBytes: runtimeBucket.estimatedBytes + shellBucket.estimatedBytes,
  };

  const totalCachedBytes =
    lessons.estimatedBytes +
    stories.estimatedBytes +
    ttsAudio.estimatedBytes +
    runtimeMedia.estimatedBytes;

  const totalCachedEntries =
    lessons.entries +
    stories.entries +
    ttsAudio.entries +
    runtimeMedia.entries;

  return {
    supported,
    quotaBytes,
    usageBytes,
    percentUsed,
    persisted,
    totalCachedBytes,
    totalCachedEntries,
    lessons,
    stories,
    ttsAudio,
    runtimeMedia,
    indexedDbContentCount,
    pendingSyncCount,
    packs: readPackRegistry(),
  };
}

export async function requestPersistentStorage(): Promise<boolean> {
  if (
    typeof navigator === 'undefined' ||
    !navigator.storage ||
    typeof navigator.storage.persist !== 'function'
  ) {
    return false;
  }
  try {
    return await navigator.storage.persist();
  } catch {
    return false;
  }
}

export async function clearOfflineCacheBucket(
  bucket: 'lessons' | 'stories' | 'ttsAudio' | 'runtimeMedia' | 'all'
): Promise<void> {
  const hasCaches = typeof window !== 'undefined' && 'caches' in window;

  if (bucket === 'lessons' || bucket === 'all') {
    if (hasCaches) await window.caches.delete(CACHE_LESSON).catch(() => false);
    const remaining = readPackRegistry().filter((p) => p.kind !== 'lesson');
    writePackRegistry(remaining);
    for (const key of Array.from(statusMap.keys())) {
      if (key.startsWith('lesson:')) statusMap.set(key, DEFAULT_RECORD);
    }
  }

  if (bucket === 'stories' || bucket === 'all') {
    if (hasCaches) await window.caches.delete(CACHE_STORY).catch(() => false);
    const remaining = readPackRegistry().filter((p) => p.kind !== 'story');
    writePackRegistry(remaining);
    for (const key of Array.from(statusMap.keys())) {
      if (key.startsWith('story:')) statusMap.set(key, DEFAULT_RECORD);
    }
  }

  if (bucket === 'ttsAudio' || bucket === 'all') {
    if (hasCaches) await window.caches.delete(CACHE_TTS).catch(() => false);
  }

  if (bucket === 'runtimeMedia' || bucket === 'all') {
    if (hasCaches) await window.caches.delete(CACHE_RUNTIME).catch(() => false);
  }

  if (bucket === 'all') {
    // Only clears content_cache in IndexedDB — strictly preserves sync_queue & learner rewards!
    await clearAllCachedContent();
    writePackRegistry([]);
    statusMap.clear();
  }

  notifyListeners();
}
