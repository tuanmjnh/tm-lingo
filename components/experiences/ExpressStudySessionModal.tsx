'use client';

import { useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  BookOpen,
  Brain,
  CheckCircle2,
  Gamepad2,
  Headphones,
  Loader2,
  RotateCcw,
  Sparkles,
  Trophy,
  Volume2,
  Zap,
} from 'lucide-react';
import type {
  LearnerProfile,
  LearningPackageSummary,
} from '@/packages/contracts/types';
import type { MemoryPairItem } from '@/components/experiences/renderers/MemoryMatchActivity';
import { buildGameVocabulary } from '@/components/experiences/gameVocabulary';
import { apiClient } from '@/lib/apiClient';
import { speakText, stopSpeaking } from '@/lib/audio/speechPlayer';
import {
  playCelebrationFanfare,
  playGentleTryAgain,
  playSuccessChime,
} from '@/lib/audio/soundEffects';
import {
  getDefaultAccentForLocale,
  loadVoiceSelection,
} from '@/lib/voicePreferences';
import {
  getDueWordsForReview,
  getTrickyWordsForReview,
  recordExpressSessionComplete,
  reviewTrickyWord,
  type TrickyWordItem,
} from '@/lib/learnerRewards';
import { Modal } from '@/components/tm-ui/Modal';
import { Button } from '@/components/tm-ui/Button';
import { AssetImage } from '@/components/tm-ui/AssetImage';

interface ExpressStudySessionModalProps {
  open: boolean;
  learner: LearnerProfile;
  targetPackage: LearningPackageSummary | null;
  isVi: boolean;
  onClose: () => void;
  onStartFullPackage: (packageId: string) => void;
  onOpenGames: () => void;
  onSessionCompleted?: () => void;
}

type ExpressStep =
  | { kind: 'srs'; word: TrickyWordItem }
  | { kind: 'learn'; card: MemoryPairItem }
  | {
      kind: 'quiz';
      promptMode: 'listen' | 'meaning';
      target: MemoryPairItem;
      choices: MemoryPairItem[];
    };

export function ExpressStudySessionModal({
  open,
  learner,
  targetPackage,
  isVi,
  onClose,
  onStartFullPackage,
  onOpenGames,
  onSessionCompleted,
}: ExpressStudySessionModalProps) {
  const learningLocale = learner.preferences.learningLocale || 'en';
  const explanationLocale = learner.preferences.explanationLocale || (isVi ? 'vi' : 'en');
  const audioSpeed = learner.preferences.audioSpeed || 1;

  const [loading, setLoading] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [steps, setSteps] = useState<ExpressStep[]>([]);
  const [stepIndex, setStepIndex] = useState(0);
  const [srsRevealed, setSrsRevealed] = useState(false);
  const [selectedChoiceId, setSelectedChoiceId] = useState<string | null>(null);
  const [quizCorrectCount, setQuizCorrectCount] = useState(0);
  const [quizTotalCount, setQuizTotalCount] = useState(0);
  const [wordsReviewedCount, setWordsReviewedCount] = useState(0);
  const [finished, setFinished] = useState(false);
  const [speaking, setSpeaking] = useState(false);

  const packageTitle = useMemo(() => {
    if (!targetPackage) return isVi ? 'Bài học gợi ý' : 'Recommended Unit';
    return (
      targetPackage.titles[isVi ? 'vi' : 'en'] ||
      targetPackage.titles.vi ||
      targetPackage.titles.en ||
      targetPackage.id
    );
  }, [targetPackage, isVi]);

  const speakWord = (text: string, audioUrl?: string) => {
    if (!text.trim()) return;
    stopSpeaking();
    setSpeaking(true);
    const voicePref = loadVoiceSelection(learner.id, learningLocale);
    speakText({
      text,
      locale: learningLocale,
      rate: audioSpeed,
      audioUrl,
      accent: voicePref?.accent ?? getDefaultAccentForLocale(learningLocale),
      onEnd: () => setSpeaking(false),
      onError: () => setSpeaking(false),
    });
  };

  useEffect(() => {
    if (!open) {
      stopSpeaking();
      return;
    }

    let cancelled = false;

    const buildSession = async () => {
      setLoading(true);
      setLoadError(null);
      setStepIndex(0);
      setSrsRevealed(false);
      setSelectedChoiceId(null);
      setQuizCorrectCount(0);
      setQuizTotalCount(0);
      setWordsReviewedCount(0);
      setFinished(false);

      try {
        // 1. Collect up to 2 due/tricky SRS words for rapid warm-up
        const due = getDueWordsForReview(learner.id).slice(0, 2);
        const srsPool =
          due.length > 0 ? due : getTrickyWordsForReview(learner.id).slice(0, 2);

        // 2. Fetch real vocabulary concepts from the target unit
        let lessonCards: MemoryPairItem[] = [];
        if (targetPackage) {
          const res = await apiClient.getLesson({
            lessonId: targetPackage.id,
            mode: 'flashcards',
            learningLocale,
            explanationLocale,
          });
          lessonCards = buildGameVocabulary(res.lesson, 6);
        }

        if (cancelled) return;

        const built: ExpressStep[] = [];

        // Stage 1: SRS Warm-up (0..2 cards)
        for (const word of srsPool.slice(0, 2)) {
          built.push({ kind: 'srs', word });
        }

        // Stage 2: 3 Fresh Vocabulary Cards
        const learnCards = lessonCards.slice(0, 3);
        for (const card of learnCards) {
          built.push({ kind: 'learn', card });
        }

        // Stage 3: 3 Rapid Interactive Checks
        const quizSource = lessonCards.length >= 3 ? lessonCards : learnCards;
        const quizTargets = quizSource.slice(0, 3);
        quizTargets.forEach((target, idx) => {
          const distractors = quizSource
            .filter((item) => item.id !== target.id)
            .slice(0, 3);
          const choices = [target, ...distractors];
          // Deterministic rotation so the right answer isn't always first
          const rotateBy = (idx + 1) % Math.max(1, choices.length);
          const rotated = [
            ...choices.slice(rotateBy),
            ...choices.slice(0, rotateBy),
          ];
          built.push({
            kind: 'quiz',
            promptMode: idx % 2 === 0 ? 'listen' : 'meaning',
            target,
            choices: rotated,
          });
        });

        if (built.length === 0) {
          setLoadError(
            isVi
              ? 'Chưa tải được thẻ từ cho phiên học nhanh. Bạn hãy thử chọn một chuyên đề khác nhé.'
              : 'Could not load cards for this express session. Please try another unit.'
          );
        } else {
          setSteps(built);
          setQuizTotalCount(built.filter((s) => s.kind === 'quiz').length);
        }
      } catch {
        if (!cancelled) {
          setLoadError(
            isVi
              ? 'Không thể tải dữ liệu phiên Học nhanh 5 phút. Vui lòng thử lại.'
              : 'Unable to load your 5-minute Express session. Please retry.'
          );
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    void buildSession();

    return () => {
      cancelled = true;
      stopSpeaking();
    };
  }, [open, learner.id, targetPackage, learningLocale, explanationLocale, isVi]);

  const currentStep = steps[stepIndex] ?? null;

  // Auto-play audio on listen-mode quiz steps for smooth flow
  useEffect(() => {
    if (!open || loading || finished || !currentStep) return;
    if (currentStep.kind === 'quiz' && currentStep.promptMode === 'listen') {
      void speakWord(currentStep.target.term, currentStep.target.audioUrl);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [stepIndex, open, loading, finished]);

  const advanceStep = (extraWordsPracticed = 0) => {
    stopSpeaking();
    const nextWordsTotal = wordsReviewedCount + extraWordsPracticed;
    setWordsReviewedCount(nextWordsTotal);
    setSrsRevealed(false);
    setSelectedChoiceId(null);

    if (stepIndex + 1 >= steps.length) {
      recordExpressSessionComplete(learner.id, Math.max(3, nextWordsTotal));
      playCelebrationFanfare();
      setFinished(true);
      onSessionCompleted?.();
    } else {
      setStepIndex((prev) => prev + 1);
    }
  };

  const handleSrsRate = (rating: 'again' | 'good') => {
    if (!currentStep || currentStep.kind !== 'srs') return;
    reviewTrickyWord(learner.id, currentStep.word.key, rating);
    if (rating === 'good') {
      playSuccessChime();
    } else {
      playGentleTryAgain();
    }
    advanceStep(1);
  };

  const handleQuizSelect = (choiceId: string) => {
    if (!currentStep || currentStep.kind !== 'quiz' || selectedChoiceId) return;
    setSelectedChoiceId(choiceId);
    const correct = choiceId === currentStep.target.id;
    if (correct) {
      playSuccessChime();
      setQuizCorrectCount((c) => c + 1);
    } else {
      playGentleTryAgain();
    }
  };

  const stageLabel = useMemo(() => {
    if (!currentStep) return '';
    if (currentStep.kind === 'srs') {
      return isVi ? 'Chặng 1 · Ôn nhanh SRS' : 'Stage 1 · SRS Warm-up';
    }
    if (currentStep.kind === 'learn') {
      return isVi ? 'Chặng 2 · Thẻ từ mới' : 'Stage 2 · Fresh Vocabulary';
    }
    return isVi ? 'Chặng 3 · Kiểm tra nhanh' : 'Stage 3 · Rapid Check';
  }, [currentStep, isVi]);

  const progressPct =
    steps.length > 0
      ? Math.round(((finished ? steps.length : stepIndex) / steps.length) * 100)
      : 0;

  return (
    <Modal
      open={open}
      onClose={onClose}
      sizeClassName="max-w-xl"
      title={isVi ? 'Học nhanh 5 phút' : '5-Minute Express Session'}
      description={`${packageTitle} · ${learner.nickname}`}
      closeLabel={isVi ? 'Đóng' : 'Close'}
    >
      {loading ? (
        <div className="py-12 flex flex-col items-center justify-center gap-3 text-center">
          <Loader2 className="w-7 h-7 text-accent animate-spin" aria-hidden="true" />
          <p className="text-sm font-medium text-muted">
            {isVi
              ? 'Đang ghép lộ trình 5 phút tối ưu cho bạn...'
              : 'Assembling your personalized 5-minute session...'}
          </p>
        </div>
      ) : loadError ? (
        <div className="py-8 text-center space-y-4">
          <p className="text-sm text-danger">{loadError}</p>
          <Button variant="secondary" onClick={onClose}>
            {isVi ? 'Quay lại trang chủ' : 'Back to home'}
          </Button>
        </div>
      ) : finished ? (
        <div className="py-4 space-y-6 text-center">
          <div className="inline-flex items-center justify-center w-14 h-14 rounded-2xl bg-accent-soft text-accent">
            <Trophy className="w-7 h-7" aria-hidden="true" />
          </div>
          <div className="space-y-1.5">
            <h3 className="text-xl font-bold text-strong">
              {isVi
                ? `Tuyệt vời, ${learner.nickname}! Hoàn thành phiên 5 phút`
                : `Great job, ${learner.nickname}! 5-Minute Express Complete`}
            </h3>
            <p className="text-sm text-muted">
              {isVi
                ? 'Tiến độ bài học, lượt luyện từ và Nhiệm vụ hằng ngày đã được cập nhật.'
                : 'Your lesson count, practiced words, and Daily Quests have been updated.'}
            </p>
          </div>

          <div className="grid grid-cols-3 gap-3 py-4 border-y border-hairline tabular-nums">
            <div>
              <p className="text-xs text-subtle">{isVi ? 'Độ chính xác' : 'Accuracy'}</p>
              <p className="text-2xl font-bold text-strong">
                {quizTotalCount > 0
                  ? `${Math.round((quizCorrectCount / quizTotalCount) * 100)}%`
                  : '100%'}
              </p>
            </div>
            <div>
              <p className="text-xs text-subtle">{isVi ? 'Từ đã luyện' : 'Words'}</p>
              <p className="text-2xl font-bold text-strong">
                {Math.max(3, wordsReviewedCount)}
              </p>
            </div>
            <div>
              <p className="text-xs text-subtle">{isVi ? 'Nhiệm vụ' : 'Quest'}</p>
              <p className="text-2xl font-bold text-success">+1</p>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-2.5">
            {targetPackage && (
              <Button
                variant="primary"
                size="lg"
                icon={<BookOpen className="w-4 h-4" />}
                onClick={() => {
                  onClose();
                  onStartFullPackage(targetPackage.id);
                }}
              >
                {isVi ? 'Học trọn chuyên đề này' : 'Open full unit'}
              </Button>
            )}
            <Button
              variant="secondary"
              size="lg"
              icon={<Gamepad2 className="w-4 h-4" />}
              onClick={() => {
                onClose();
                onOpenGames();
              }}
            >
              {isVi ? 'Chơi Mini-Game' : 'Play Mini-Games'}
            </Button>
            <Button variant="ghost" size="lg" onClick={onClose}>
              {isVi ? 'Xong' : 'Done'}
            </Button>
          </div>
        </div>
      ) : currentStep ? (
        <div className="space-y-5 pt-1">
          {/* Progress header */}
          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs text-muted tabular-nums">
              <span className="font-semibold text-strong inline-flex items-center gap-1.5">
                <Zap className="w-3.5 h-3.5 text-accent" aria-hidden="true" />
                {stageLabel}
              </span>
              <span>
                {stepIndex + 1}/{steps.length}
              </span>
            </div>
            <div className="h-1.5 rounded-full surface-muted-strong overflow-hidden">
              <div
                className="h-full rounded-full bg-accent-solid transition-all duration-200"
                style={{ width: `${Math.max(8, progressPct)}%` }}
              />
            </div>
          </div>

          {/* STAGE 1: SRS WARM-UP */}
          {currentStep.kind === 'srs' && (
            <div className="space-y-5">
              <div className="surface-muted rounded-2xl p-6 text-center space-y-3 border border-hairline">
                <div className="inline-flex items-center gap-1.5 text-xs font-medium text-accent">
                  <Brain className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{isVi ? 'Ôn từ sổ tay SRS' : 'Spaced Repetition Recall'}</span>
                </div>
                <p className="text-3xl font-bold text-strong tracking-tight">
                  {currentStep.word.term}
                </p>
                {currentStep.word.phonetic && (
                  <p className="text-xs text-subtle font-mono">
                    {currentStep.word.phonetic}
                  </p>
                )}
                <div className="pt-1">
                  <Button
                    variant="secondary"
                    size="md"
                    icon={<Volume2 className="w-4 h-4" />}
                    onClick={() => void speakWord(currentStep.word.term)}
                    disabled={speaking}
                  >
                    {isVi ? 'Nghe phát âm' : 'Listen'}
                  </Button>
                </div>

                {srsRevealed && (
                  <div className="pt-4 mt-4 border-t border-hairline space-y-1.5">
                    <p className="text-base font-semibold text-strong">
                      {isVi
                        ? currentStep.word.meaningVi ||
                          currentStep.word.meaningEn ||
                          '—'
                        : currentStep.word.meaningEn ||
                          currentStep.word.meaningVi ||
                          '—'}
                    </p>
                    {currentStep.word.example && (
                      <p className="text-xs text-muted italic">
                        “{currentStep.word.example}”
                      </p>
                    )}
                  </div>
                )}
              </div>

              {!srsRevealed ? (
                <div className="flex justify-end">
                  <Button
                    variant="primary"
                    size="lg"
                    onClick={() => setSrsRevealed(true)}
                  >
                    {isVi ? 'Xem nghĩa & Tự chấm' : 'Reveal meaning'}
                  </Button>
                </div>
              ) : (
                <div className="grid grid-cols-2 gap-3">
                  <Button
                    variant="secondary"
                    size="lg"
                    block
                    icon={<RotateCcw className="w-4 h-4" />}
                    onClick={() => handleSrsRate('again')}
                  >
                    {isVi ? 'Cần ôn thêm' : 'Review again'}
                  </Button>
                  <Button
                    variant="primary"
                    size="lg"
                    block
                    icon={<CheckCircle2 className="w-4 h-4" />}
                    onClick={() => handleSrsRate('good')}
                  >
                    {isVi ? 'Đã nhớ rõ' : 'I know this'}
                  </Button>
                </div>
              )}
            </div>
          )}

          {/* STAGE 2: FLASH LEARN CARD */}
          {currentStep.kind === 'learn' && (
            <div className="space-y-5">
              <div className="grid grid-cols-1 sm:grid-cols-12 gap-4 items-center surface-muted rounded-2xl p-4 sm:p-5 border border-hairline">
                <div className="sm:col-span-5 aspect-[4/3] rounded-xl overflow-hidden surface-base border border-hairline flex items-center justify-center">
                  {currentStep.card.assetRef ? (
                    <AssetImage
                      assetRef={currentStep.card.assetRef}
                      altOverride={currentStep.card.term}
                      className="w-full h-full object-contain p-2"
                    />
                  ) : (
                    <Sparkles className="w-8 h-8 text-accent" aria-hidden="true" />
                  )}
                </div>
                <div className="sm:col-span-7 space-y-2.5">
                  <p className="text-xs font-medium text-subtle">
                    {isVi ? 'Từ vựng trọng tâm' : 'Focus Vocabulary'}
                  </p>
                  <h3 className="text-2xl font-bold text-strong tracking-tight">
                    {currentStep.card.term}
                  </h3>
                  {currentStep.card.translation && (
                    <p className="text-sm font-medium text-accent">
                      {currentStep.card.translation}
                    </p>
                  )}
                  {currentStep.card.example && (
                    <p className="text-xs text-muted leading-relaxed">
                      “{currentStep.card.example}”
                    </p>
                  )}
                  <div className="pt-1">
                    <Button
                      variant="secondary"
                      size="md"
                      icon={<Volume2 className="w-4 h-4" />}
                      onClick={() =>
                        void speakWord(
                          currentStep.card.term,
                          currentStep.card.audioUrl
                        )
                      }
                      disabled={speaking}
                    >
                      {isVi ? 'Nghe từ này' : 'Pronounce'}
                    </Button>
                  </div>
                </div>
              </div>

              <div className="flex justify-end">
                <Button
                  variant="primary"
                  size="lg"
                  iconRight={<ArrowRight className="w-4 h-4" />}
                  onClick={() => {
                    playSuccessChime();
                    advanceStep(1);
                  }}
                >
                  {isVi ? 'Tiếp theo' : 'Continue'}
                </Button>
              </div>
            </div>
          )}

          {/* STAGE 3: RAPID INTERACTIVE QUIZ */}
          {currentStep.kind === 'quiz' && (
            <div className="space-y-4">
              <div className="surface-muted rounded-2xl p-5 border border-hairline flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="space-y-1">
                  <p className="text-xs font-medium text-subtle inline-flex items-center gap-1.5">
                    <Headphones className="w-3.5 h-3.5 text-accent" aria-hidden="true" />
                    {currentStep.promptMode === 'listen'
                      ? isVi
                        ? 'Nghe và chọn đúng từ tương ứng'
                        : 'Listen and pick the matching word'
                      : isVi
                        ? 'Chọn từ tiếng Anh đúng với nghĩa sau'
                        : 'Pick the English word matching this meaning'}
                  </p>
                  <p className="text-lg font-bold text-strong">
                    {currentStep.promptMode === 'listen'
                      ? isVi
                        ? 'Nhấn nút loa để nghe lại'
                        : 'Tap speaker to replay audio'
                      : currentStep.target.translation ||
                        currentStep.target.example ||
                        currentStep.target.term}
                  </p>
                </div>
                <Button
                  variant="secondary"
                  size="md"
                  icon={<Volume2 className="w-4 h-4" />}
                  onClick={() =>
                    void speakWord(
                      currentStep.target.term,
                      currentStep.target.audioUrl
                    )
                  }
                  disabled={speaking}
                >
                  {isVi ? 'Nghe' : 'Play'}
                </Button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {currentStep.choices.map((choice) => {
                  const isPicked = selectedChoiceId === choice.id;
                  const isRight = choice.id === currentStep.target.id;
                  let stateClass =
                    'border-hairline surface-base hover:border-hairline-strong';
                  if (selectedChoiceId) {
                    if (isRight) {
                      stateClass = 'border-success bg-success-soft text-success';
                    } else if (isPicked && !isRight) {
                      stateClass = 'border-danger bg-danger-soft text-danger';
                    } else {
                      stateClass = 'border-hairline surface-muted opacity-65';
                    }
                  }

                  return (
                    <button
                      key={choice.id}
                      type="button"
                      disabled={Boolean(selectedChoiceId)}
                      onClick={() => handleQuizSelect(choice.id)}
                      className={`p-3.5 rounded-xl border text-left transition-colors cursor-pointer disabled:cursor-default flex items-center gap-3 ${stateClass}`}
                    >
                      {choice.assetRef && (
                        <div className="w-11 h-11 rounded-lg overflow-hidden surface-muted shrink-0 flex items-center justify-center">
                          <AssetImage
                            assetRef={choice.assetRef}
                            altOverride={choice.term}
                            className="w-full h-full object-contain p-1"
                          />
                        </div>
                      )}
                      <div className="min-w-0">
                        <p className="text-sm font-bold text-strong truncate">
                          {choice.term}
                        </p>
                        {selectedChoiceId && choice.translation && (
                          <p className="text-xs text-muted truncate">
                            {choice.translation}
                          </p>
                        )}
                      </div>
                    </button>
                  );
                })}
              </div>

              {selectedChoiceId && (
                <div className="flex items-center justify-between gap-3 pt-2 border-t border-hairline">
                  <p
                    className={`text-xs font-semibold ${
                      selectedChoiceId === currentStep.target.id
                        ? 'text-success'
                        : 'text-warning'
                    }`}
                  >
                    {selectedChoiceId === currentStep.target.id
                      ? isVi
                        ? 'Chính xác! Phản xạ rất tốt.'
                        : 'Spot on! Great recall.'
                      : isVi
                        ? `Đáp án đúng là “${currentStep.target.term}”.`
                        : `The correct answer is “${currentStep.target.term}”.`}
                  </p>
                  <Button
                    variant="primary"
                    size="lg"
                    iconRight={<ArrowRight className="w-4 h-4" />}
                    onClick={() => advanceStep(1)}
                  >
                    {stepIndex + 1 >= steps.length
                      ? isVi
                        ? 'Xem kết quả'
                        : 'Finish'
                      : isVi
                        ? 'Câu tiếp'
                        : 'Next'}
                  </Button>
                </div>
              )}
            </div>
          )}
        </div>
      ) : null}
    </Modal>
  );
}
