'use client';

import { useEffect, useMemo, useState } from 'react';
import {
  BookMarked,
  CalendarDays,
  Gamepad2,
  Layers,
  RotateCcw,
  Shuffle,
  Sparkles,
  Trophy,
  X,
} from 'lucide-react';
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
  getAllNotebookWords,
  getTrickyWordsForReview,
  LEARNER_REWARDS_UPDATED_EVENT,
  loadGameBestScores,
  recordGameBestScore,
  recordLearnerActivity,
  type StickerDefinition,
} from '@/lib/learnerRewards';
import {
  buildDailyChallengeVocabulary,
  buildGameVocabulary,
  buildTrickyWordsGameVocabulary,
  mergeMixedLessonsVocabulary,
} from '@/components/experiences/gameVocabulary';
import {
  MiniGameHub,
  type MiniGameId,
} from '@/components/experiences/MiniGameHub';
import { Select } from '@/components/tm-ui/Select';

export type GameDeckMode = 'package' | 'tricky' | 'mixed' | 'daily';

interface GamesHubViewProps {
  learner: LearnerProfile;
  packages: LearningPackageSummary[];
  activePackageId: string;
  onSelectPackage: (packageId: string) => void;
  messages: UiMessages;
  onOpenStickerBook?: () => void;
  initialDeckMode?: GameDeckMode;
  onDeckModeConsumed?: () => void;
}

export function GamesHubView({
  learner,
  packages,
  activePackageId,
  onSelectPackage,
  messages,
  onOpenStickerBook,
  initialDeckMode,
  onDeckModeConsumed,
}: GamesHubViewProps) {
  const isVi = learner.preferences.interfaceLocale === 'vi';
  const learningLocale = learner.preferences.learningLocale || 'en';
  const explanationLocale = learner.preferences.explanationLocale || 'vi';

  const [deckMode, setDeckMode] = useState<GameDeckMode>(
    initialDeckMode ?? 'package'
  );
  const [lesson, setLesson] = useState<ResolvedLessonPayload | null>(null);
  const [mixedLessons, setMixedLessons] = useState<ResolvedLessonPayload[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [reloadNonce, setReloadNonce] = useState(0);
  const [rewardsTick, setRewardsTick] = useState(0);
  const [unlockedSticker, setUnlockedSticker] =
    useState<StickerDefinition | null>(null);
  const [newBestBanner, setNewBestBanner] = useState<{
    game: MiniGameId;
    score: number;
  } | null>(null);

  useEffect(() => {
    if (initialDeckMode && initialDeckMode !== 'package') {
      setDeckMode(initialDeckMode);
      onDeckModeConsumed?.();
    }
  }, [initialDeckMode, onDeckModeConsumed]);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const onRewardsChanged = () => setRewardsTick((t) => t + 1);
    window.addEventListener(LEARNER_REWARDS_UPDATED_EVENT, onRewardsChanged);
    return () => {
      window.removeEventListener(
        LEARNER_REWARDS_UPDATED_EVENT,
        onRewardsChanged
      );
    };
  }, []);

  // Load active package lesson (used in 'package' mode and as fallback padding in 'tricky' mode)
  useEffect(() => {
    if (deckMode === 'mixed' || deckMode === 'daily') return;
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
        includeAll: true,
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
    deckMode,
    activePackageId,
    learningLocale,
    explanationLocale,
    learner.id,
    reloadNonce,
  ]);

  // Load up to 4 published packages in parallel for 'mixed' and 'daily' modes
  useEffect(() => {
    if (deckMode !== 'mixed' && deckMode !== 'daily') return;
    let cancelled = false;
    setLoading(true);
    setError(null);

    const ageBand = learner.ageBand;
    const ageMatched = packages.filter((p) => p.ageBand.includes(ageBand));
    const orderedIds = Array.from(
      new Set([
        ...ageMatched.map((p) => p.id),
        ...packages.map((p) => p.id),
      ])
    ).slice(0, 4);

    if (orderedIds.length === 0) {
      orderedIds.push(activePackageId || 'lp-fruits-a1');
    }

    Promise.all(
      orderedIds.map(async (lessonId) => {
        const cacheKey = `lesson:${lessonId}:game:${learningLocale}:${explanationLocale}`;
        try {
          const res = await apiClient.getLesson({
            lessonId,
            mode: 'game',
            learningLocale,
            explanationLocale,
            includeAll: true,
          });
          void cacheContent(cacheKey, res.lesson);
          return res.lesson;
        } catch {
          return (
            (await getCachedContent<ResolvedLessonPayload>(cacheKey)) ?? null
          );
        }
      })
    )
      .then((results) => {
        if (cancelled) return;
        const loaded = results.filter(
          (item): item is ResolvedLessonPayload => Boolean(item)
        );
        if (loaded.length === 0) {
          setError(messages.games.loadError);
        } else {
          setMixedLessons(loaded);
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [
    deckMode,
    packages,
    learner.ageBand,
    activePackageId,
    learningLocale,
    explanationLocale,
    reloadNonce,
    messages.games.loadError,
  ]);

  const personalWords = useMemo(() => {
    if (rewardsTick < 0) return [];
    const unmastered = getTrickyWordsForReview(learner.id);
    const all = getAllNotebookWords(learner.id);
    return unmastered.length > 0 ? unmastered : all;
  }, [learner.id, rewardsTick]);

  const packageItems = useMemo(
    () => buildGameVocabulary(lesson, 8),
    [lesson]
  );

  const trickyDeck = useMemo(
    () => buildTrickyWordsGameVocabulary(personalWords, packageItems, isVi, 8),
    [personalWords, packageItems, isVi]
  );

  const todayDateKey = useMemo(() => {
    const now = new Date();
    const y = now.getFullYear();
    const m = String(now.getMonth() + 1).padStart(2, '0');
    const d = String(now.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  }, []);

  const mixedItems = useMemo(
    () => mergeMixedLessonsVocabulary(mixedLessons, 10),
    [mixedLessons]
  );

  const dailyItems = useMemo(
    () => buildDailyChallengeVocabulary(mixedLessons, todayDateKey, 8),
    [mixedLessons, todayDateKey]
  );

  const gameItems = useMemo(() => {
    if (deckMode === 'tricky') return trickyDeck.items;
    if (deckMode === 'mixed') return mixedItems;
    if (deckMode === 'daily') return dailyItems;
    return packageItems;
  }, [deckMode, trickyDeck.items, mixedItems, dailyItems, packageItems]);

  const bestScores = useMemo(() => {
    if (rewardsTick < 0) return {};
    return loadGameBestScores(learner.id);
  }, [learner.id, rewardsTick]);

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

  const effectiveLearningLocale =
    deckMode === 'mixed' || deckMode === 'daily'
      ? mixedLessons[0]?.learningLocale || learningLocale
      : lesson?.learningLocale || learningLocale;

  const gameLabel = (game: MiniGameId) => {
    if (game === 'coplay')
      return isVi ? 'Chơi cùng con (2 người)' : 'Family Co-Play (2P)';
    if (game === 'connect') return messages.games.connectTitle;
    if (game === 'catch') return messages.games.catchTitle;
    if (game === 'blocks3d') return messages.games.blocks3dTitle;
    if (game === 'bubble') return messages.games.bubbleTitle;
    if (game === 'memory') return messages.games.memoryTitle;
    if (game === 'truefalse') return messages.games.trueFalseTitle;
    if (game === 'word') return messages.games.spellTitle;
    if (game === 'crossword') return messages.games.crosswordTitle;
    if (game === 'wordsearch') return messages.games.wordSearchTitle;
    if (game === 'sprint') return messages.games.sprintTitle;
    if (game === 'listen') return messages.games.listenTitle;
    if (game === 'fillblank') return messages.games.clozeTitle;
    if (game === 'mistake') return messages.games.mistakeTitle;
    if (game === 'sentence') return messages.games.sentenceTitle;
    if (game === 'dictation') return messages.games.dictationTitle;
    return messages.games.guessTitle;
  };

  return (
    <div className="space-y-5 sm:space-y-6 min-w-0 w-full">
      <section className="surface-card rounded-2xl p-4 sm:p-6 space-y-4">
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
            <span
              className="w-2 h-2 rounded-full bg-accent-solid"
              aria-hidden="true"
            />
            {learner.nickname}
          </span>
        </div>

        {/* Deck Source Mode Selector */}
        <div className="pt-2 border-t border-hairline space-y-3">
          <div
            role="tablist"
            aria-label={isVi ? 'Nguồn bộ từ chơi game' : 'Mini-game deck source'}
            className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2"
          >
            <button
              type="button"
              role="tab"
              aria-selected={deckMode === 'package'}
              onClick={() => setDeckMode('package')}
              className={`rounded-xl border px-3.5 py-2.5 text-left transition-colors cursor-pointer flex items-center gap-2.5 ${
                deckMode === 'package'
                  ? 'surface-selected'
                  : 'border-hairline glass hover:border-hairline-strong'
              }`}
            >
              <Layers className="w-4 h-4 text-accent shrink-0" aria-hidden="true" />
              <div className="min-w-0">
                <p className="text-xs font-semibold text-strong truncate">
                  {isVi ? 'Theo gói bài học' : 'By lesson package'}
                </p>
                <p className="text-[11px] text-subtle truncate">
                  {isVi ? 'Chơi đúng chủ đề đang chọn' : 'Play one selected topic'}
                </p>
              </div>
            </button>

            <button
              type="button"
              role="tab"
              aria-selected={deckMode === 'tricky'}
              onClick={() => setDeckMode('tricky')}
              className={`rounded-xl border px-3.5 py-2.5 text-left transition-colors cursor-pointer flex items-center gap-2.5 ${
                deckMode === 'tricky'
                  ? 'surface-selected'
                  : 'border-hairline glass hover:border-hairline-strong'
              }`}
            >
              <BookMarked className="w-4 h-4 text-warning shrink-0" aria-hidden="true" />
              <div className="min-w-0">
                <p className="text-xs font-semibold text-strong truncate">
                  {isVi ? 'Sổ từ hay quên' : 'Personal Tricky Words'}
                </p>
                <p className="text-[11px] text-subtle truncate tabular-nums">
                  {personalWords.length > 0
                    ? isVi
                      ? `${personalWords.length} từ trong sổ cá nhân`
                      : `${personalWords.length} saved notebook words`
                    : isVi
                      ? 'Sẽ ghép thêm từ bài học'
                      : 'Padded with lesson words'}
                </p>
              </div>
            </button>

            <button
              type="button"
              role="tab"
              aria-selected={deckMode === 'mixed'}
              onClick={() => setDeckMode('mixed')}
              className={`rounded-xl border px-3.5 py-2.5 text-left transition-colors cursor-pointer flex items-center gap-2.5 ${
                deckMode === 'mixed'
                  ? 'surface-selected'
                  : 'border-hairline glass hover:border-hairline-strong'
              }`}
            >
              <Shuffle className="w-4 h-4 text-success shrink-0" aria-hidden="true" />
              <div className="min-w-0">
                <p className="text-xs font-semibold text-strong truncate">
                  {isVi ? 'Trộn nhiều bài học' : 'Mixed All-Star Deck'}
                </p>
                <p className="text-[11px] text-subtle truncate">
                  {isVi ? 'Thử thách tổng hợp đa chủ đề' : 'Cross-topic challenge'}
                </p>
              </div>
            </button>

            <button
              type="button"
              role="tab"
              aria-selected={deckMode === 'daily'}
              onClick={() => setDeckMode('daily')}
              className={`rounded-xl border px-3.5 py-2.5 text-left transition-colors cursor-pointer flex items-center gap-2.5 ${
                deckMode === 'daily'
                  ? 'surface-selected'
                  : 'border-hairline glass hover:border-hairline-strong'
              }`}
            >
              <CalendarDays className="w-4 h-4 text-accent shrink-0" aria-hidden="true" />
              <div className="min-w-0">
                <p className="text-xs font-semibold text-strong truncate">
                  {isVi ? 'Thử thách hôm nay' : 'Daily Challenge'}
                </p>
                <p className="text-[11px] text-subtle truncate tabular-nums">
                  {todayDateKey}
                </p>
              </div>
            </button>
          </div>

          {deckMode === 'package' && (
            <div className="flex flex-wrap items-end gap-3 sm:gap-4">
              <label className="min-w-0 w-full sm:w-auto sm:flex-1 sm:min-w-[220px] space-y-1.5">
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
          )}

          {deckMode === 'tricky' && (
            <div className="rounded-xl surface-muted px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs text-muted">
              <span>
                {trickyDeck.personalCount > 0
                  ? isVi
                    ? `Đang dùng ${trickyDeck.personalCount} từ từ sổ tay cá nhân của ${learner.nickname}${gameItems.length > trickyDeck.personalCount ? ` (bổ sung ${gameItems.length - trickyDeck.personalCount} từ bài học để đủ bộ chơi)` : ''}.`
                    : `Playing with ${trickyDeck.personalCount} words from ${learner.nickname}'s notebook${gameItems.length > trickyDeck.personalCount ? ` (+${gameItems.length - trickyDeck.personalCount} lesson words to complete the deck)` : ''}.`
                  : isVi
                    ? 'Sổ từ của bé chưa có từ nào — tạm dùng bộ từ bài học hiện tại. Chạm tra từ trong truyện hoặc học bài để tích lũy sổ từ nhé!'
                    : 'No saved notebook words yet — using your active lesson deck for now. Tap words in stories or lessons to build your personal deck.'}
              </span>
              <span className="font-semibold text-strong tabular-nums">
                {gameItems.length} {isVi ? 'từ' : 'words'}
              </span>
            </div>
          )}

          {deckMode === 'mixed' && (
            <div className="rounded-xl surface-muted px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs text-muted">
              <span>
                {isVi
                  ? `Đang trộn từ vựng từ ${mixedLessons.length || 1} gói bài học phù hợp độ tuổi.`
                  : `Shuffling vocabulary across ${mixedLessons.length || 1} age-matched lesson packages.`}
              </span>
              <span className="font-semibold text-strong tabular-nums">
                {gameItems.length} {isVi ? 'từ' : 'words'}
              </span>
            </div>
          )}

          {deckMode === 'daily' && (
            <div className="rounded-xl surface-muted px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs text-muted">
              <span>
                {isVi
                  ? `Bộ từ thử thách riêng cho ngày ${todayDateKey} — tự động làm mới mỗi ngày từ các bài học phù hợp độ tuổi.`
                  : `Fresh daily vocabulary deck for ${todayDateKey} — automatically rotated every day across your age-matched lessons.`}
              </span>
              <span className="font-semibold text-strong tabular-nums">
                {gameItems.length} {isVi ? 'từ' : 'words'}
              </span>
            </div>
          )}
        </div>
      </section>

      {newBestBanner && (
        <div className="rounded-2xl border border-success bg-success-soft px-4 py-3 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <Trophy className="w-4 h-4 text-success shrink-0" aria-hidden="true" />
            <p className="text-xs font-semibold text-strong tabular-nums">
              {isVi
                ? `Kỷ lục mới ở trò "${gameLabel(newBestBanner.game)}": ${newBestBanner.score} từ!`
                : `New personal best in "${gameLabel(newBestBanner.game)}": ${newBestBanner.score} words!`}
            </p>
          </div>
          <button
            type="button"
            onClick={() => setNewBestBanner(null)}
            aria-label={isVi ? 'Đóng thông báo' : 'Dismiss'}
            className="p-1.5 rounded-lg text-muted hover:text-strong hover:bg-surface cursor-pointer"
          >
            <X className="w-3.5 h-3.5" aria-hidden="true" />
          </button>
        </div>
      )}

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
      ) : error || gameItems.length === 0 ? (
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
        <section className="surface-card rounded-2xl p-4 sm:p-6 min-w-0">
          <MiniGameHub
            key={`${deckMode}:${activePackageId}:${gameItems.length}`}
            items={gameItems}
            messages={messages}
            learningLocale={effectiveLearningLocale}
            isVi={isVi}
            audioSpeed={learner.preferences.audioSpeed}
            accent={accent}
            preschoolAssist={(learner.ageYears ?? 4) <= 6}
            learnerAgeYears={learner.ageYears}
            learnerName={learner.nickname}
            bestScores={bestScores}
            onGameComplete={(game, wordsCount) => {
              const sourceId =
                deckMode === 'tricky'
                  ? 'games-tricky'
                  : deckMode === 'mixed'
                    ? 'games-mixed'
                    : deckMode === 'daily'
                      ? `games-daily-${todayDateKey}`
                      : lesson?.lessonId || activePackageId;
              const best = recordGameBestScore(learner.id, game, wordsCount);
              if (best.isNewRecord) {
                setNewBestBanner({ game, score: best.best });
              }
              const res = recordLearnerActivity(learner.id, {
                kind: 'practice',
                sourceId,
                wordsCount,
              });
              if (res.newlyUnlocked) {
                setUnlockedSticker(res.newlyUnlocked);
              }
              setRewardsTick((t) => t + 1);
            }}
          />
        </section>
      )}
    </div>
  );
}
