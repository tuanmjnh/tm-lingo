'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Check,
  Flame,
  RotateCcw,
  Sparkles,
  Trophy,
  Volume2,
  X,
  Zap,
} from 'lucide-react';
import type { VoiceProfile } from '@/packages/contracts/types';
import type { UiMessages } from '@/lib/i18n/messages';
import { AssetImage } from '@/components/tm-ui/AssetImage';
import { Button } from '@/components/tm-ui/Button';
import { speakText, stopSpeaking } from '@/lib/audio/speechPlayer';
import {
  playCelebrationFanfare,
  playGentleTryAgain,
  playSuccessChime,
} from '@/lib/audio/soundEffects';
import type { MemoryPairItem } from '@/components/experiences/renderers/MemoryMatchActivity';

interface BlitzQuestion {
  id: string;
  pictureItem: MemoryPairItem;
  shownItem: MemoryPairItem;
  isMatch: boolean;
}

function buildBlitzRounds(
  items: MemoryPairItem[],
  roundSeed: number
): BlitzQuestion[] {
  if (items.length < 2) return [];
  const totalRounds = Math.min(10, Math.max(6, items.length * 2));
  let seed = roundSeed * 97 + 13;
  const nextInt = (max: number) => {
    seed = (seed * 9301 + 49297) % 233280;
    return seed % max;
  };

  const rounds: BlitzQuestion[] = [];
  let lastPictureId: string | null = null;
  for (let i = 0; i < totalRounds; i += 1) {
    let picIdx = (i + nextInt(items.length)) % items.length;
    if (items.length > 1 && items[picIdx].id === lastPictureId) {
      picIdx = (picIdx + 1) % items.length;
    }
    const pictureItem = items[picIdx];
    lastPictureId = pictureItem.id;
    const isMatch = nextInt(2) === 0;
    let shownItem = pictureItem;
    if (!isMatch) {
      const offset = 1 + nextInt(items.length - 1);
      shownItem = items[(picIdx + offset) % items.length];
    }
    rounds.push({
      id: `${roundSeed}-${i}-${pictureItem.id}-${shownItem.id}`,
      pictureItem,
      shownItem,
      isMatch,
    });
  }
  return rounds;
}

interface TrueFalseBlitzActivityProps {
  items: MemoryPairItem[];
  messages: UiMessages;
  learningLocale: string;
  isVi: boolean;
  audioSpeed?: number;
  voiceProfile?: VoiceProfile | null;
  accent?: string;
  onComplete?: (correctAnswers: number) => void;
}

export function TrueFalseBlitzActivity({
  items,
  messages,
  learningLocale,
  isVi,
  audioSpeed = 0.9,
  voiceProfile = null,
  accent,
  onComplete,
}: TrueFalseBlitzActivityProps) {
  const t = messages.games;
  const [roundSeed, setRoundSeed] = useState(1);
  const [roundIndex, setRoundIndex] = useState(0);
  const [correctCount, setCorrectCount] = useState(0);
  const [combo, setCombo] = useState(0);
  const [bestCombo, setBestCombo] = useState(0);
  const [outcome, setOutcome] = useState<'correct' | 'wrong' | null>(null);
  const [completedNotified, setCompletedNotified] = useState(false);

  const rounds = useMemo(
    () => buildBlitzRounds(items, roundSeed),
    [items, roundSeed]
  );

  const current = rounds[roundIndex];
  const isGameOver = rounds.length > 0 && roundIndex >= rounds.length;

  useEffect(() => {
    if (!current || isGameOver) return;
    speakText({
      text: current.shownItem.term,
      locale: learningLocale,
      accent,
      rate: audioSpeed,
      audioUrl: current.shownItem.audioUrl,
      voiceProfile,
    });
  }, [current, isGameOver, learningLocale, accent, audioSpeed, voiceProfile]);

  useEffect(() => {
    if (!isGameOver || completedNotified) return;
    setCompletedNotified(true);
    playCelebrationFanfare();
    onComplete?.(Math.max(1, correctCount));
  }, [isGameOver, completedNotified, correctCount, onComplete]);

  const advanceTimerRef = useRef<number | null>(null);

  const clearAdvanceTimer = useCallback(() => {
    if (advanceTimerRef.current !== null) {
      window.clearTimeout(advanceTimerRef.current);
      advanceTimerRef.current = null;
    }
  }, []);

  useEffect(() => {
    return () => {
      clearAdvanceTimer();
      stopSpeaking();
    };
  }, [clearAdvanceTimer]);

  const handleAnswer = useCallback(
    (answerIsMatch: boolean) => {
      if (!current || outcome !== null || isGameOver) return;
      const isRight = answerIsMatch === current.isMatch;
      setOutcome(isRight ? 'correct' : 'wrong');

      if (isRight) {
        playSuccessChime();
        setCorrectCount((c) => c + 1);
        setCombo((prev) => {
          const next = prev + 1;
          setBestCombo((best) => Math.max(best, next));
          return next;
        });
      } else {
        playGentleTryAgain();
        setCombo(0);
        speakText({
          text: current.pictureItem.term,
          locale: learningLocale,
          accent,
          rate: audioSpeed,
          audioUrl: current.pictureItem.audioUrl,
          voiceProfile,
        });
      }

      clearAdvanceTimer();
      advanceTimerRef.current = window.setTimeout(() => {
        advanceTimerRef.current = null;
        setOutcome(null);
        setRoundIndex((idx) => idx + 1);
      }, isRight ? 650 : 1450);
    },
    [
      current,
      outcome,
      isGameOver,
      learningLocale,
      accent,
      audioSpeed,
      voiceProfile,
      clearAdvanceTimer,
    ]
  );

  useEffect(() => {
    if (isGameOver || !current) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'ArrowRight' || event.key.toLowerCase() === 't') {
        event.preventDefault();
        handleAnswer(true);
      } else if (event.key === 'ArrowLeft' || event.key.toLowerCase() === 'f') {
        event.preventDefault();
        handleAnswer(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isGameOver, current, handleAnswer]);

  const handleRestart = () => {
    clearAdvanceTimer();
    stopSpeaking();
    setRoundSeed((seed) => seed + 1);
    setRoundIndex(0);
    setCorrectCount(0);
    setCombo(0);
    setBestCombo(0);
    setOutcome(null);
    setCompletedNotified(false);
  };

  if (items.length < 2) {
    return (
      <div className="rounded-2xl border border-hairline surface-base p-6 text-center text-sm text-subtle">
        {t.needMoreWords}
      </div>
    );
  }

  if (isGameOver) {
    const accuracy = Math.round((correctCount / Math.max(1, rounds.length)) * 100);
    return (
      <div className="rounded-2xl border border-hairline glass p-6 text-center space-y-4">
        <div className="inline-flex items-center justify-center w-12 h-12 rounded-2xl bg-accent-soft text-accent">
          <Trophy className="w-6 h-6" aria-hidden="true" />
        </div>
        <div className="space-y-1">
          <h3 className="text-lg font-bold text-strong">{t.trueFalseOverTitle}</h3>
          <p className="text-sm text-muted">{t.trueFalseOverBody}</p>
        </div>
        <div className="grid grid-cols-3 gap-3 max-w-md mx-auto">
          <div className="rounded-xl border border-hairline surface-base p-3">
            <p className="text-[11px] font-semibold text-subtle">
              {t.correctAnswers}
            </p>
            <p className="text-xl font-bold text-strong tabular-nums">
              {correctCount}/{rounds.length}
            </p>
          </div>
          <div className="rounded-xl border border-hairline surface-base p-3">
            <p className="text-[11px] font-semibold text-subtle">
              {isVi ? 'Chính xác' : 'Accuracy'}
            </p>
            <p className="text-xl font-bold text-strong tabular-nums">
              {accuracy}%
            </p>
          </div>
          <div className="rounded-xl border border-hairline surface-base p-3">
            <p className="text-[11px] font-semibold text-subtle">{t.combo}</p>
            <p className="text-xl font-bold text-strong tabular-nums">
              ×{bestCombo}
            </p>
          </div>
        </div>
        <Button
          type="button"
          variant="primary"
          size="lg"
          onClick={handleRestart}
          icon={<RotateCcw className="w-4 h-4" aria-hidden="true" />}
        >
          {t.playAgain}
        </Button>
      </div>
    );
  }

  if (!current) return null;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="space-y-1">
          <h3 className="text-lg font-bold text-strong inline-flex items-center gap-2">
            <Zap className="w-5 h-5 text-accent" aria-hidden="true" />
            {t.trueFalseTitle}
          </h3>
          <p className="text-sm text-muted">{t.trueFalsePrompt}</p>
        </div>
        <div className="flex items-center gap-3 text-xs font-semibold text-muted tabular-nums">
          <span>
            {roundIndex + 1}/{rounds.length}
          </span>
          {combo > 1 && (
            <span className="inline-flex items-center gap-1 text-warning">
              <Flame className="w-3.5 h-3.5" aria-hidden="true" />
              ×{combo}
            </span>
          )}
          <span className="text-strong">
            {t.score}: {correctCount}
          </span>
        </div>
      </div>

      {/* Progress strip */}
      <div className="h-1.5 rounded-full track-inactive overflow-hidden">
        <div
          className="h-full bg-accent-solid transition-transform origin-left duration-200"
          style={{
            transform: `scaleX(${Math.min(1, (roundIndex + (outcome ? 1 : 0)) / rounds.length)})`,
          }}
        />
      </div>

      {/* Match card */}
      <div
        className={`rounded-2xl border p-5 sm:p-6 flex flex-col items-center text-center gap-4 transition-colors ${
          outcome === 'correct'
            ? 'border-success bg-success-soft'
            : outcome === 'wrong'
              ? 'border-warning bg-warning-soft'
              : 'border-hairline glass'
        }`}
      >
        <div className="w-36 h-36 sm:w-44 sm:h-44 rounded-2xl overflow-hidden surface-muted border border-hairline">
          <AssetImage
            assetRef={current.pictureItem.assetRef}
            altOverride={current.pictureItem.term}
            className="w-full h-full object-contain p-2"
          />
        </div>

        <div className="space-y-1">
          <p className="text-2xl sm:text-3xl font-bold text-strong tracking-tight">
            {current.shownItem.term}
          </p>
          {current.shownItem.translation && (
            <p className="text-sm text-muted">{current.shownItem.translation}</p>
          )}
          <button
            type="button"
            onClick={() =>
              speakText({
                text: current.shownItem.term,
                locale: learningLocale,
                accent,
                rate: audioSpeed,
                audioUrl: current.shownItem.audioUrl,
                voiceProfile,
              })
            }
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-accent pt-1 cursor-pointer"
          >
            <Volume2 className="w-3.5 h-3.5" aria-hidden="true" />
            {t.listen}
          </button>
        </div>

        {outcome === 'correct' && (
          <p className="text-sm font-semibold text-success inline-flex items-center gap-1.5">
            <Sparkles className="w-4 h-4" aria-hidden="true" />
            {t.trueFalseRight}
          </p>
        )}
        {outcome === 'wrong' && (
          <p className="text-sm font-semibold text-warning">
            {isVi
              ? `Hình này là "${current.pictureItem.term}"${current.pictureItem.translation ? ` (${current.pictureItem.translation})` : ''}.`
              : `This picture is "${current.pictureItem.term}"${current.pictureItem.translation ? ` (${current.pictureItem.translation})` : ''}.`}
          </p>
        )}
      </div>

      {/* Two large touch-friendly decision buttons */}
      <div className="grid grid-cols-2 gap-3 max-w-md mx-auto">
        <button
          type="button"
          disabled={outcome !== null}
          onClick={() => handleAnswer(false)}
          className="min-h-[54px] rounded-2xl border border-hairline surface-base hover:border-warning hover:bg-warning-soft text-strong font-bold text-sm sm:text-base inline-flex items-center justify-center gap-2 transition-colors cursor-pointer disabled:opacity-50"
        >
          <X className="w-5 h-5 text-warning" aria-hidden="true" />
          <span>{t.trueFalseNo}</span>
        </button>

        <button
          type="button"
          disabled={outcome !== null}
          onClick={() => handleAnswer(true)}
          className="min-h-[54px] rounded-2xl border border-hairline surface-base hover:border-success hover:bg-success-soft text-strong font-bold text-sm sm:text-base inline-flex items-center justify-center gap-2 transition-colors cursor-pointer disabled:opacity-50"
        >
          <Check className="w-5 h-5 text-success" aria-hidden="true" />
          <span>{t.trueFalseYes}</span>
        </button>
      </div>

      <p className="text-center text-[11px] text-subtle">
        {isVi
          ? 'Mẹo bàn phím: mũi tên trái (←) = Không khớp · mũi tên phải (→) = Khớp đúng'
          : 'Keyboard tip: Left arrow (←) = Mismatch · Right arrow (→) = Match'}
      </p>
    </div>
  );
}
