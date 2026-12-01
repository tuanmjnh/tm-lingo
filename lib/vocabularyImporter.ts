'use client';

import type {
  LearnerProfile,
  LearningPackageSummary,
} from '@/packages/contracts/types';
import { apiClient } from '@/lib/apiClient';
import { importWordsToNotebook } from '@/lib/learnerRewards';

/**
 * Fetches a published learning package's flashcards and imports all unique
 * vocabulary concepts into the learner's personal SM-2 notebook.
 */
export async function importPackageWordsForLearner(params: {
  learner: LearnerProfile;
  packageId: string;
  packages: LearningPackageSummary[];
  interfaceLocale: string;
}): Promise<{ added: number; skipped: number }> {
  const { learner, packageId, packages, interfaceLocale } = params;
  const learningLocale = learner.preferences.learningLocale || 'en';
  const explanationLocale =
    learner.preferences.explanationLocale || interfaceLocale || 'vi';
  const pkgMeta = packages.find((p) => p.id === packageId);
  const sourceTag =
    pkgMeta?.titles[interfaceLocale] ||
    pkgMeta?.titles[learningLocale] ||
    pkgMeta?.titles.en ||
    packageId;

  const res = await apiClient.getLesson({
    lessonId: packageId,
    mode: 'flashcards',
    learningLocale,
    explanationLocale,
  });

  const seen = new Map<
    string,
    {
      key: string;
      term: string;
      locale: string;
      meaningVi?: string;
      meaningEn?: string;
      phonetic?: string;
      example?: string;
      assetRef?: string;
      sourceTag: string;
    }
  >();

  for (const act of res.lesson.activities) {
    if (act.conceptId && act.spokenText?.trim()) {
      const key = `concept:${act.conceptId}`;
      const opt =
        act.options.find((o) => o.conceptId === act.conceptId) ??
        act.options[0];
      const explanationText =
        opt?.explanationLabel || act.promptExplanation || undefined;
      if (!seen.has(key)) {
        seen.set(key, {
          key,
          term: act.spokenText.trim(),
          locale: act.spokenLocale || learningLocale,
          meaningVi: explanationLocale.startsWith('vi')
            ? explanationText
            : undefined,
          meaningEn: explanationLocale.startsWith('en')
            ? explanationText
            : undefined,
          phonetic: act.pronunciationGuide,
          example:
            opt?.exampleSentence ||
            (act.promptText && act.promptText !== act.spokenText
              ? act.promptText
              : undefined),
          assetRef: opt?.assetRef,
          sourceTag,
        });
      }
    }

    for (const opt of act.options) {
      if (!opt.conceptId || !opt.label?.trim()) continue;
      const key = `concept:${opt.conceptId}`;
      if (!seen.has(key)) {
        seen.set(key, {
          key,
          term: opt.label.trim(),
          locale: act.spokenLocale || learningLocale,
          meaningVi: explanationLocale.startsWith('vi')
            ? opt.explanationLabel
            : undefined,
          meaningEn: explanationLocale.startsWith('en')
            ? opt.explanationLabel
            : undefined,
          example: opt.exampleSentence,
          assetRef: opt.assetRef,
          sourceTag,
        });
      }
    }
  }

  const result = importWordsToNotebook(learner.id, Array.from(seen.values()));
  return { added: result.added, skipped: result.skipped };
}
