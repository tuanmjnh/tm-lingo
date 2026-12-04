import type { ResolvedLessonPayload } from '@/packages/contracts/types';
import type { MemoryPairItem } from '@/components/experiences/renderers/MemoryMatchActivity';
import type { TrickyWordItem } from '@/lib/learnerRewards';

const FALLBACK_VISUAL_ASSETS = [
  'img-story-fruit-market',
  'img-story-sunny-farm',
  'img-apple',
  'img-banana',
  'img-orange',
  'img-grape',
  'img-cat',
  'img-dog',
  'img-duck',
  'img-cow',
  'img-color-red',
  'img-weather-sun',
  'img-school-notebook',
  'img-science-ecosystem',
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
    const isFlashcardLike =
      activity.type === 'flashcard' || activity.type === 'repeat-after-me';

    if (activity.pairs) {
      for (const pair of activity.pairs) {
        const itemId = pair.conceptId || pair.id;
        const prev = map.get(itemId);
        map.set(itemId, {
          ...prev,
          id: itemId,
          term: pair.term || prev?.term || itemId,
          assetRef: pair.assetRef || prev?.assetRef || '',
        });
      }
    }

    if (activity.options) {
      for (const option of activity.options) {
        const itemId = option.conceptId || option.id;
        const prev = map.get(itemId);

        if (isFlashcardLike) {
          // On flashcard/repeat activities, option.label is the example sentence
          // while activity.promptText holds the vocabulary word itself.
          const termFromPrompt =
            activity.conceptId && activity.conceptId === option.conceptId
              ? activity.promptText.trim()
              : '';
          const explanationTerm = activity.promptExplanation
            ? activity.promptExplanation.split(/\s*[—-]\s*/)[0]?.trim()
            : undefined;
          map.set(itemId, {
            id: itemId,
            term: prev?.term || termFromPrompt || option.label,
            translation: prev?.translation || explanationTerm,
            example: prev?.example || option.exampleSentence || option.label,
            exampleTranslation:
              prev?.exampleTranslation ||
              option.explanationExample ||
              option.explanationLabel,
            assetRef: prev?.assetRef || option.assetRef,
            audioUrl:
              prev?.audioUrl ||
              (activity.conceptId && activity.conceptId === option.conceptId
                ? activity.spokenAudioUrl
                : undefined),
          });
        } else {
          map.set(itemId, {
            id: itemId,
            term: option.label || prev?.term || itemId,
            translation: option.explanationLabel || prev?.translation,
            example: option.exampleSentence || prev?.example,
            exampleTranslation:
              option.explanationExample || prev?.exampleTranslation,
            assetRef: option.assetRef || prev?.assetRef || '',
            audioUrl:
              prev?.audioUrl ||
              (activity.conceptId && activity.conceptId === option.conceptId
                ? activity.spokenAudioUrl
                : undefined),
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

/**
 * Builds a deterministic daily rotating vocabulary deck keyed by today's date
 * (YYYY-MM-DD) so learners get a fresh cross-topic Daily Challenge every day.
 */
export function buildDailyChallengeVocabulary(
  lessons: ResolvedLessonPayload[],
  dateKey: string,
  limit = 8
): MemoryPairItem[] {
  const pool = mergeMixedLessonsVocabulary(lessons, 40);
  if (pool.length <= limit) return pool;

  // Deterministic LCG seeded from YYYY-MM-DD
  let seed = 0;
  for (let i = 0; i < dateKey.length; i += 1) {
    seed = (seed * 31 + dateKey.charCodeAt(i)) % 233280;
  }

  const copy = [...pool];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    seed = (seed * 9301 + 49297) % 233280;
    const j = seed % (i + 1);
    const tmp = copy[i];
    copy[i] = copy[j];
    copy[j] = tmp;
  }
  return copy.slice(0, limit);
}
