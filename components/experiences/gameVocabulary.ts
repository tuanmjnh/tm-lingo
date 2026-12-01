import type { ResolvedLessonPayload } from '@/packages/contracts/types';
import type { MemoryPairItem } from '@/components/experiences/renderers/MemoryMatchActivity';
import type { TrickyWordItem } from '@/lib/learnerRewards';

const FALLBACK_VISUAL_ASSETS = [
  'img-story-fruit-market',
  'img-story-sunny-farm',
  'img-apple',
  'img-banana',
  'img-orange',
  'img-cat',
  'img-dog',
  'img-duck',
];

/**
 * Collects unique vocabulary pairs from a resolved lesson so every mini-game
 * (memory match, word builder, picture sprint) plays with the same word set.
 */
export function buildGameVocabulary(
  lesson: ResolvedLessonPayload | null,
  limit = 8
): MemoryPairItem[] {
  if (!lesson) return [];
  const map = new Map<string, MemoryPairItem>();

  for (const activity of lesson.activities) {
    if (activity.options) {
      for (const option of activity.options) {
        const itemId = option.conceptId || option.id;
        if (!map.has(itemId)) {
          map.set(itemId, {
            id: itemId,
            term: option.label,
            translation: option.explanationLabel,
            example: option.exampleSentence,
            exampleTranslation: option.explanationExample,
            assetRef: option.assetRef,
            audioUrl:
              activity.conceptId && activity.conceptId === option.conceptId
                ? activity.spokenAudioUrl
                : undefined,
          });
        }
      }
    }
    if (activity.pairs) {
      for (const pair of activity.pairs) {
        const itemId = pair.conceptId || pair.id;
        if (!map.has(itemId)) {
          map.set(itemId, {
            id: itemId,
            term: pair.term,
            assetRef: pair.assetRef,
          });
        }
      }
    }
  }

  return Array.from(map.values()).slice(0, limit);
}

/**
 * Builds a playable mini-game vocabulary deck from the learner's personal
 * tricky/notebook words, padding gently with fallback lesson items when
 * fewer than 4 personal words exist so every mini-game stays playable.
 */
export function buildTrickyWordsGameVocabulary(
  trickyWords: TrickyWordItem[],
  fallbackItems: MemoryPairItem[],
  isVi: boolean,
  limit = 8
): { items: MemoryPairItem[]; personalCount: number } {
  const map = new Map<string, MemoryPairItem>();
  const seenTerms = new Set<string>();

  trickyWords.forEach((entry, index) => {
    const cleanTerm = entry.term.trim();
    if (!cleanTerm) return;
    const normalized = cleanTerm.toLowerCase();
    if (seenTerms.has(normalized)) return;
    seenTerms.add(normalized);

    const translation = isVi
      ? entry.meaningVi || entry.meaningEn || undefined
      : entry.meaningEn || entry.meaningVi || undefined;

    map.set(entry.key, {
      id: entry.key,
      term: cleanTerm,
      translation,
      example: entry.example?.trim() || undefined,
      assetRef:
        entry.assetRef ||
        FALLBACK_VISUAL_ASSETS[index % FALLBACK_VISUAL_ASSETS.length],
    });
  });

  const personalCount = map.size;

  // Pad to at least 4 cards when possible so sprint/listen-pick stay playable
  const minTarget = Math.min(4, limit);
  if (map.size < minTarget) {
    for (const fallback of fallbackItems) {
      if (map.size >= minTarget) break;
      const normalized = fallback.term.trim().toLowerCase();
      if (seenTerms.has(normalized) || map.has(fallback.id)) continue;
      seenTerms.add(normalized);
      map.set(fallback.id, fallback);
    }
  }

  return {
    items: Array.from(map.values()).slice(0, limit),
    personalCount,
  };
}

/**
 * Merges vocabulary across multiple lessons into one shuffled mixed deck.
 */
export function mergeMixedLessonsVocabulary(
  lessons: ResolvedLessonPayload[],
  limit = 10
): MemoryPairItem[] {
  const map = new Map<string, MemoryPairItem>();
  const seenTerms = new Set<string>();

  for (const lesson of lessons) {
    for (const item of buildGameVocabulary(lesson, 12)) {
      const normalized = item.term.trim().toLowerCase();
      if (!normalized || seenTerms.has(normalized)) continue;
      seenTerms.add(normalized);
      map.set(`${lesson.lessonId}:${item.id}`, item);
    }
  }

  const all = Array.from(map.values());
  // Deterministic interleave/mix across lessons without impure Math.random during render
  const mixed: MemoryPairItem[] = [];
  const half = Math.ceil(all.length / 2);
  for (let i = 0; i < half; i += 1) {
    if (all[i]) mixed.push(all[i]);
    if (all[i + half]) mixed.push(all[i + half]);
  }
  return mixed.slice(0, limit);
}
