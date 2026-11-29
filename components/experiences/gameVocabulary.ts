import type { ResolvedLessonPayload } from '@/packages/contracts/types';
import type { MemoryPairItem } from '@/components/experiences/renderers/MemoryMatchActivity';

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
