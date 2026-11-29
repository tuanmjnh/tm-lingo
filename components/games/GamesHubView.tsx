'use client';

import { useEffect, useMemo, useState } from 'react';
import { Gamepad2, RotateCcw, Sparkles, X } from 'lucide-react';
import type {
  LearnerProfile,
  LearningPackageSummary,
  ResolvedLessonPayload,
} from '@/packages/contracts/types';
import type { UiMessages } from '@/lib/i18n/messages';
import { apiClient } from '@/lib/apiClient';
import { cacheContent, getCachedContent } from '@/lib/offlineQueue';
import { getDefaultAccentForLocale } from '@/lib/voicePreferences';
import {
  recordLearnerActivity,
  type StickerDefinition,
} from '@/lib/learnerRewards';
import { buildGameVocabulary } from '@/components/experiences/gameVocabulary';
import { MiniGameHub } from '@/components/experiences/MiniGameHub';
import { Select } from '@/components/tm-ui/Select';

interface GamesHubViewProps {
  learner: LearnerProfile;
  packages: LearningPackageSummary[];
  activePackageId: string;
  onSelectPackage: (packageId: string) => void;
  messages: UiMessages;
  onOpenStickerBook?: () => void;
}

export function GamesHubView({
  learner,
  packages,
  activePackageId,
  onSelectPackage,
  messages,
  onOpenStickerBook,
}: GamesHubViewProps) {
  const isVi = learner.preferences.interfaceLocale === 'vi';
  const learningLocale = learner.preferences.learningLocale || 'en';
  const explanationLocale = learner.preferences.explanationLocale || 'vi';

  const [lesson, setLesson] = useState<ResolvedLessonPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [reloadNonce, setReloadNonce] = useState(0);
  const [unlockedSticker, setUnlockedSticker] =
    useState<StickerDefinition | null>(null);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError(null);
    const lessonId = activePackageId || 'lp-fruits-a1';
    const cacheKey = `lesson:${lessonId}:game:${learningLocale}:${explanationLocale}`;

    apiClient
      .getLesson({
        lessonId,
        mode: 'game',
        learningLocale,
        explanationLocale,
      })
      .then((res) => {
        if (cancelled) return;
        setLesson(res.lesson);
        void cacheContent(cacheKey, res.lesson);
      })
      .catch(async (err: Error) => {
        const cached =
          await getCachedContent<ResolvedLessonPayload>(cacheKey);
        if (cancelled) return;
        if (cached) {
          setLesson(cached);
        } else {
          setError(err.message);
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [
    activePackageId,
    learningLocale,
    explanationLocale,
    learner.id,
    reloadNonce,
  ]);

  const gameItems = useMemo(
    () => buildGameVocabulary(lesson, 8),
    [lesson]
  );

  const accent = getDefaultAccentForLocale(learningLocale);
  const activePackage = packages.find((pkg) => pkg.id === activePackageId);
  const lessonTitle =
    lesson?.title ||
    (activePackage
      ? activePackage.titles[learner.preferences.interfaceLocale] ||
        activePackage.titles.en ||
        Object.values(activePackage.titles)[0] ||
        activePackage.id
      : '');

  return (
    <div className="space-y-5 sm:space-y-6">
      <section className="surface-card rounded-2xl p-5 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-1.5 min-w-0">
            <p className="text-xs font-semibold text-accent inline-flex items-center gap-1.5">
              <Gamepad2 className="w-3.5 h-3.5" aria-hidden="true" />
              {isVi ? 'Khu vui chơi học tập' : 'Learning playground'}
            </p>
            <h1 className="text-xl sm:text-2xl font-bold text-strong">
              {messages.games.pageTitle}
            </h1>
            <p className="text-sm text-muted leading-relaxed max-w-2xl">
              {messages.games.pageSubtitle}
            </p>
          </div>
          <span className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl border border-hairline glass text-xs font-semibold text-muted">
            <span className="w-2 h-2 rounded-full bg-accent-solid" aria-hidden="true" />
            {learner.nickname}
          </span>
        </div>

        <div className="flex flex-wrap items-end gap-4 pt-1 border-t border-hairline">
          <label className="flex-1 min-w-[220px] space-y-1.5 pt-3">
            <span className="text-xs font-semibold text-muted">
              {messages.games.packageLabel}
            </span>
            <Select
              value={activePackageId}
              onChange={onSelectPackage}
              size="sm"
              className="font-medium"
            >
              {packages.map((pkg) => (
                <option key={pkg.id} value={pkg.id}>
                  {pkg.titles[learner.preferences.interfaceLocale] ||
                    pkg.titles.en ||
                    Object.values(pkg.titles)[0] ||
                    pkg.id}
                </option>
              ))}
            </Select>
          </label>
          {lessonTitle && (
            <p className="text-xs text-subtle pb-2.5">
              {isVi ? 'Bộ từ đang chơi' : 'Playing with'}:{' '}
              <span className="font-semibold text-strong">{lessonTitle}</span>
              {gameItems.length > 0 && (
                <span className="tabular-nums">
                  {' '}
                  · {gameItems.length} {isVi ? 'từ' : 'words'}
                </span>
              )}
            </p>
          )}
        </div>
      </section>

      {unlockedSticker && (
        <div className="rounded-2xl border border-warning bg-warning-soft px-4 py-3 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <Sparkles className="w-4 h-4 text-warning shrink-0" aria-hidden="true" />
            <p className="text-xs font-semibold text-strong">
              {isVi
                ? `Nhãn dán mới vừa mở khóa: ${unlockedSticker.labelVi}`
                : `New sticker unlocked: ${unlockedSticker.labelEn}`}
            </p>
          </div>
          <div className="flex items-center gap-2">
            {onOpenStickerBook && (
              <button
                type="button"
                onClick={onOpenStickerBook}
                className="px-3 py-1.5 rounded-lg border border-warning text-xs font-semibold text-strong surface-base hover:bg-surface cursor-pointer"
              >
                {isVi ? 'Mở sổ sticker' : 'Open sticker book'}
              </button>
            )}
            <button
              type="button"
              onClick={() => setUnlockedSticker(null)}
              aria-label={isVi ? 'Đóng thông báo' : 'Dismiss'}
              className="p-1.5 rounded-lg text-muted hover:text-strong hover:bg-surface cursor-pointer"
            >
              <X className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          </div>
        </div>
      )}

      {loading ? (
        <section className="surface-card rounded-2xl p-6 space-y-4 animate-pulse">
          <div className="h-5 w-52 rounded track-inactive" />
          <div className="h-3 w-80 max-w-full rounded surface-muted-strong" />
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            <div className="h-32 rounded-2xl surface-muted-strong" />
            <div className="h-32 rounded-2xl surface-muted-strong" />
            <div className="h-32 rounded-2xl surface-muted-strong" />
          </div>
        </section>
      ) : error || !lesson ? (
        <section className="rounded-2xl border border-warning bg-warning-soft p-6 space-y-4 text-strong">
          <p className="text-sm font-semibold">
            {error ?? messages.games.loadError}
          </p>
          <button
            type="button"
            onClick={() => setReloadNonce((value) => value + 1)}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-invert text-sm font-semibold cursor-pointer"
          >
            <RotateCcw className="w-4 h-4" aria-hidden="true" />
            <span>{messages.games.retry}</span>
          </button>
        </section>
      ) : (
        <section className="surface-card rounded-2xl p-5 sm:p-6">
          <MiniGameHub
            items={gameItems}
            messages={messages}
            learningLocale={lesson.learningLocale}
            isVi={isVi}
            audioSpeed={learner.preferences.audioSpeed}
            accent={accent}
            preschoolAssist={(learner.ageYears ?? 4) <= 6}
            onGameComplete={(_game, wordsCount) => {
              const res = recordLearnerActivity(learner.id, {
                kind: 'practice',
                sourceId: lesson.lessonId,
                wordsCount,
              });
              if (res.newlyUnlocked) {
                setUnlockedSticker(res.newlyUnlocked);
              }
            }}
          />
        </section>
      )}
    </div>
  );
}
