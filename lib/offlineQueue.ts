'use client';

import type {
  ExperienceMode,
  LearnerGoalPreferences,
  LearnerStudyPlan,
} from '@/packages/contracts/types';
import type { LearnerRewardState } from '@/lib/learnerRewards';

export type OfflineMutation =
  | {
      id: string;
      kind: 'lesson_progress';
      lessonId: string;
      payload: {
        learnerId: string;
        learningLocale: string;
        mode: ExperienceMode;
        completedActivityIds: string[];
        totalActivities: number;
        lastActivityIndex: number;
        completed: boolean;
      };
      createdAt: string;
    }
  | {
      id: string;
      kind: 'story_position';
      storyId: string;
      payload: {
        learnerId: string;
        narrationLocale: string;
        segmentIndex: number;
      };
      createdAt: string;
    }
  | {
      id: string;
      kind: 'learner_rewards';
      learnerId: string;
      payload: LearnerRewardState;
      createdAt: string;
    }
  | {
      id: string;
      kind: 'learner_goals';
      learnerId: string;
      payload: LearnerGoalPreferences;
      createdAt: string;
    }
  | {
      id: string;
      kind: 'study_plan';
      learnerId: string;
      payload: LearnerStudyPlan;
      createdAt: string;
    };

const DB_NAME = 'tm_lingo_offline_v1';
const DB_VERSION = 1;
const STORE_QUEUE = 'sync_queue';
const STORE_CACHE = 'content_cache';

const listeners = new Set<() => void>();

function notifyListeners(): void {
  listeners.forEach((fn) => {
    try {
      fn();
    } catch {
      // ignore
    }
  });
}

export function subscribeOfflineQueue(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

function openDb(): Promise<IDBDatabase | null> {
  if (typeof window === 'undefined' || !('indexedDB' in window)) {
    return Promise.resolve(null);
  }
  return new Promise((resolve) => {
    try {
      const req = window.indexedDB.open(DB_NAME, DB_VERSION);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(STORE_QUEUE)) {
          db.createObjectStore(STORE_QUEUE, { keyPath: 'id' });
        }
        if (!db.objectStoreNames.contains(STORE_CACHE)) {
          db.createObjectStore(STORE_CACHE, { keyPath: 'key' });
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

export type OfflineMutationInput =
  | Omit<Extract<OfflineMutation, { kind: 'lesson_progress' }>, 'id' | 'createdAt'>
  | Omit<Extract<OfflineMutation, { kind: 'story_position' }>, 'id' | 'createdAt'>
  | Omit<Extract<OfflineMutation, { kind: 'learner_rewards' }>, 'id' | 'createdAt'>
  | Omit<Extract<OfflineMutation, { kind: 'learner_goals' }>, 'id' | 'createdAt'>
  | Omit<Extract<OfflineMutation, { kind: 'study_plan' }>, 'id' | 'createdAt'>;

export async function enqueueOfflineMutation(
  mutation: OfflineMutationInput
): Promise<void> {
  const db = await openDb();
  if (!db) return;
  // Coalesce learner-level snapshots per learnerId so repeated offline actions stay compact
  const recordId =
    mutation.kind === 'learner_rewards'
      ? `rewards:${mutation.learnerId}`
      : mutation.kind === 'learner_goals'
        ? `goals:${mutation.learnerId}`
        : mutation.kind === 'study_plan'
          ? `study_plan:${mutation.learnerId}`
          : `mut-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
  const record = {
    ...mutation,
    id: recordId,
    createdAt: new Date().toISOString(),
  } as OfflineMutation;

  await new Promise<void>((resolve) => {
    const tx = db.transaction(STORE_QUEUE, 'readwrite');
    tx.objectStore(STORE_QUEUE).put(record);
    tx.oncomplete = () => resolve();
    tx.onerror = () => resolve();
  });
  notifyListeners();
}

export async function listOfflineMutations(): Promise<OfflineMutation[]> {
  const db = await openDb();
  if (!db) return [];
  return new Promise((resolve) => {
    const tx = db.transaction(STORE_QUEUE, 'readonly');
    const req = tx.objectStore(STORE_QUEUE).getAll();
    req.onsuccess = () => {
      const rows = (req.result as OfflineMutation[]) ?? [];
      rows.sort((a, b) => a.createdAt.localeCompare(b.createdAt));
      resolve(rows);
    };
    req.onerror = () => resolve([]);
  });
}

export async function getPendingQueueCount(): Promise<number> {
  const items = await listOfflineMutations();
  return items.length;
}

export function isPermanentSyncError(err: unknown): boolean {
  if (!err) return false;
  const code =
    typeof err === 'object' && 'code' in err
      ? String((err as { code?: unknown }).code ?? '').toLowerCase()
      : '';
  const msg = (
    err instanceof Error ? err.message : String(err)
  ).toLowerCase();

  if (
    code.includes('permission-denied') ||
    code.includes('invalid-argument') ||
    code.includes('not-found') ||
    code.includes('unauthenticated') ||
    code.includes('failed-precondition')
  ) {
    return true;
  }

  return (
    msg.includes('permission-denied') ||
    msg.includes('missing or insufficient permissions') ||
    msg.includes('invalid-argument') ||
    msg.includes('unauthenticated') ||
    msg.includes('(400)') ||
    msg.includes('(401)') ||
    msg.includes('(403)') ||
    msg.includes('(404)')
  );
}

export function shouldQueueOfflineError(err: unknown): boolean {
  if (typeof navigator !== 'undefined' && !navigator.onLine) {
    return true;
  }
  if (isPermanentSyncError(err)) {
    return false;
  }
  const code =
    err !== null && typeof err === 'object' && 'code' in err
      ? String((err as { code?: unknown }).code ?? '').toLowerCase()
      : '';
  const msg = (
    err instanceof Error ? err.message : String(err)
  ).toLowerCase();

  return (
    code.includes('unavailable') ||
    code.includes('deadline-exceeded') ||
    code.includes('aborted') ||
    msg.includes('network') ||
    msg.includes('failed to fetch') ||
    msg.includes('offline') ||
    msg.includes('timeout') ||
    msg.includes('unavailable')
  );
}

async function removeOfflineMutation(id: string): Promise<void> {
  const db = await openDb();
  if (!db) return;
  await new Promise<void>((resolve) => {
    const tx = db.transaction(STORE_QUEUE, 'readwrite');
    tx.objectStore(STORE_QUEUE).delete(id);
    tx.oncomplete = () => resolve();
    tx.onerror = () => resolve();
  });
}

export async function clearOfflineQueue(): Promise<void> {
  const db = await openDb();
  if (!db) return;
  await new Promise<void>((resolve) => {
    const tx = db.transaction(STORE_QUEUE, 'readwrite');
    tx.objectStore(STORE_QUEUE).clear();
    tx.oncomplete = () => resolve();
    tx.onerror = () => resolve();
  });
  notifyListeners();
}

export async function flushOfflineQueue(handlers: {
  syncProgress: (
    lessonId: string,
    payload: Extract<OfflineMutation, { kind: 'lesson_progress' }>['payload']
  ) => Promise<unknown>;
  syncStoryPosition: (
    storyId: string,
    payload: Extract<OfflineMutation, { kind: 'story_position' }>['payload']
  ) => Promise<unknown>;
  syncLearnerRewards?: (
    learnerId: string,
    payload: LearnerRewardState
  ) => Promise<unknown>;
  syncLearnerGoals?: (
    learnerId: string,
    payload: LearnerGoalPreferences
  ) => Promise<unknown>;
  syncStudyPlan?: (
    learnerId: string,
    payload: LearnerStudyPlan
  ) => Promise<unknown>;
}): Promise<{ synced: number; remaining: number }> {
  if (typeof navigator !== 'undefined' && !navigator.onLine) {
    const pending = await getPendingQueueCount();
    return { synced: 0, remaining: pending };
  }

  const items = await listOfflineMutations();
  let synced = 0;
  let dropped = 0;
  for (const item of items) {
    try {
      if (item.kind === 'lesson_progress') {
        await handlers.syncProgress(item.lessonId, item.payload);
      } else if (item.kind === 'story_position') {
        await handlers.syncStoryPosition(item.storyId, item.payload);
      } else if (item.kind === 'learner_rewards') {
        if (!handlers.syncLearnerRewards) {
          // Drop stale rewards mutation when user is not in a cloud-synced session
          await removeOfflineMutation(item.id);
          dropped += 1;
          continue;
        }
        await handlers.syncLearnerRewards(item.learnerId, item.payload);
      } else if (item.kind === 'learner_goals') {
        if (!handlers.syncLearnerGoals) {
          await removeOfflineMutation(item.id);
          dropped += 1;
          continue;
        }
        await handlers.syncLearnerGoals(item.learnerId, item.payload);
      } else if (item.kind === 'study_plan') {
        if (!handlers.syncStudyPlan) {
          await removeOfflineMutation(item.id);
          dropped += 1;
          continue;
        }
        await handlers.syncStudyPlan(item.learnerId, item.payload);
      }
      await removeOfflineMutation(item.id);
      synced += 1;
    } catch (err) {
      if (isPermanentSyncError(err)) {
        await removeOfflineMutation(item.id);
        dropped += 1;
        continue;
      }
      // Keep transient network failures for next online cycle
      break;
    }
  }

  const remaining = await getPendingQueueCount();
  if (synced > 0 || dropped > 0) {
    notifyListeners();
  }
  return { synced, remaining };
}

export async function cacheContent<T>(key: string, data: T): Promise<void> {
  const db = await openDb();
  if (!db) return;
  await new Promise<void>((resolve) => {
    const tx = db.transaction(STORE_CACHE, 'readwrite');
    tx.objectStore(STORE_CACHE).put({
      key,
      data,
      updatedAt: new Date().toISOString(),
    });
    tx.oncomplete = () => resolve();
    tx.onerror = () => resolve();
  });
}

export async function getCachedContent<T>(key: string): Promise<T | null> {
  const db = await openDb();
  if (!db) return null;
  return new Promise((resolve) => {
    const tx = db.transaction(STORE_CACHE, 'readonly');
    const req = tx.objectStore(STORE_CACHE).get(key);
    req.onsuccess = () => {
      const row = req.result as { data?: T } | undefined;
      resolve(row?.data ?? null);
    };
    req.onerror = () => resolve(null);
  });
}

export async function deleteCachedContent(key: string): Promise<void> {
  const db = await openDb();
  if (!db) return;
  await new Promise<void>((resolve) => {
    const tx = db.transaction(STORE_CACHE, 'readwrite');
    tx.objectStore(STORE_CACHE).delete(key);
    tx.oncomplete = () => resolve();
    tx.onerror = () => resolve();
  });
}

export async function clearAllCachedContent(): Promise<void> {
  const db = await openDb();
  if (!db) return;
  await new Promise<void>((resolve) => {
    const tx = db.transaction(STORE_CACHE, 'readwrite');
    tx.objectStore(STORE_CACHE).clear();
    tx.oncomplete = () => resolve();
    tx.onerror = () => resolve();
  });
}

export async function getCachedContentCount(): Promise<number> {
  const db = await openDb();
  if (!db) return 0;
  return new Promise((resolve) => {
    const tx = db.transaction(STORE_CACHE, 'readonly');
    const req = tx.objectStore(STORE_CACHE).count();
    req.onsuccess = () => resolve(Number(req.result) || 0);
    req.onerror = () => resolve(0);
  });
}

