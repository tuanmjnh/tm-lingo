'use client';

import type { DictionaryLookupResult } from '@/packages/contracts/types';
import { cacheContent, getCachedContent } from '@/lib/offlineQueue';

const memoryDictCache = new Map<string, DictionaryLookupResult>();

function makeCacheKey(
  normalizedWord: string,
  sourceLocale: string,
  targetLocale: string
): string {
  return `dict-v1:${sourceLocale.toLowerCase()}:${targetLocale.toLowerCase()}:${normalizedWord.toLowerCase()}`;
}

export function getMemoryDictionaryEntry(
  normalizedWord: string,
  sourceLocale: string,
  targetLocale: string
): DictionaryLookupResult | null {
  return (
    memoryDictCache.get(
      makeCacheKey(normalizedWord, sourceLocale, targetLocale)
    ) ?? null
  );
}

export async function getCachedDictionaryEntry(
  normalizedWord: string,
  sourceLocale: string,
  targetLocale: string
): Promise<DictionaryLookupResult | null> {
  const key = makeCacheKey(normalizedWord, sourceLocale, targetLocale);
  const mem = memoryDictCache.get(key);
  if (mem) return mem;
  const stored = await getCachedContent<DictionaryLookupResult>(key);
  if (stored) {
    memoryDictCache.set(key, stored);
  }
  return stored;
}

export async function saveCachedDictionaryEntry(
  entry: DictionaryLookupResult,
  sourceLocale: string,
  targetLocale: string
): Promise<void> {
  if (!entry.normalized) return;
  const key = makeCacheKey(entry.normalized, sourceLocale, targetLocale);
  memoryDictCache.set(key, entry);
  // Only persist meaningful definitions (not generic offline fallbacks) to IndexedDB
  if (entry.source !== 'fallback') {
    await cacheContent(key, entry);
  }
}
