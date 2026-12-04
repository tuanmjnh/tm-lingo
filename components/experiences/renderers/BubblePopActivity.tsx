'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import {
  CheckCircle2,
  CircleDot,
  Eye,
  EyeOff,
  RotateCcw,
  Sparkles,
  Trophy,
  Volume2,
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

interface BubbleRound {
  target: MemoryPairItem;
  bubbles: MemoryPairItem[];
}

function seededShuffle<T>(list: T[], seed: number): T[] {
  const copy = [...list];
  let s = seed * 79 + 31;
  for (let i = copy.length - 1; i > 0; i -= 1) {
    s = (s * 9301 + 49297) % 233280;
    const j = s % (i + 1);
    const tmp = copy[i];
    copy[i] = copy[j];
    copy[j] = tmp;
  }
  return copy;
}

function buildBubbleRounds(
  items: MemoryPairItem[],
  roundSeed: number
): BubbleRound[] {
  if (items.length < 2) return [];
  const targets = seededShuffle(items, roundSeed).slice(
    0,
    Math.min(7, Math.max(4, items.length))
  );

  return targets.map((target, idx) => {
    const others = seededShuffle(
      items.filter((item) => item.id !== target.id),
      roundSeed + idx * 17
    ).slice(0, Math.min(5, items.length - 1));
    const bubbles = seededShuffle([target, ...others], roundSeed + idx * 37);
    return { target, bubbles };
  });
}

interface BubblePopActivityProps {
  items: MemoryPairItem[];
  messages: UiMessages;
  learningLocale: string;
  isVi: boolean;
  audioSpeed?: number;
  voiceProfile?: VoiceProfile | null;
  accent?: string;
  preschoolAssist?: boolean;
  onComplete?: (poppedCount: number) => void;
}

export function BubblePopActivity({
  items,
  messages,
  learningLocale,
  isVi,
  audioSpeed = 0.85,
  voiceProfile = null,
  accent,
  preschoolAssist = true,
  onComplete,
}: BubblePopActivityProps) {
  const t = messages.games;
  const [roundSeed, setRoundSeed] = useState(1);
  const [roundIndex, setRoundIndex] = useState(0);
  const [poppedId, setPoppedId] = useState<string | null>(null);
  const [missedId, setMissedId] = useState<string | null>(null);
  const [showLabels, setShowLabels] = useState(preschoolAssist);
  const [score, setScore] = useState(0);
  const [misses, setMisses] = useState(0);
  const [completedNotified, setCompletedNotified] = useState(false);

  const rounds = useMemo(
    () => buildBubbleRounds(items, roundSeed),
    [items, roundSeed]
  );

  const current = rounds[roundIndex];
  const isGameOver = rounds.length > 0 && roundIndex >= rounds.length;

  useEffect(() => {
    if (!current || isGameOver) return;
    speakText({
      text: current.target.term,
      locale: learningLocale,
      accent,
      rate: audioSpeed,
      audioUrl: current.target.audioUrl,
      voiceProfile,
    });
  }, [current, isGameOver, learningLocale, accent, audioSpeed, voiceProfile]);

  useEffect(() => {
    if (!isGameOver || completedNotified) return;
    setCompletedNotified(true);
    playCelebrationFanfare();
    onComplete?.(Math.max(1, score));
  }, [isGameOver, completedNotified, score, onComplete]);

  const popTimerRef = useRef<number | null>(null);
  const missTimerRef = useRef<number | null>(null);

  const clearTimers = () => {
    if (popTimerRef.current !== null) {
      window.clearTimeout(popTimerRef.current);
      popTimerRef.current = null;
    }
    if (missTimerRef.current !== null) {
      window.clearTimeout(missTimerRef.current);
      missTimerRef.current = null;
    }
  };

  useEffect(() => {
    return () => {
      clearTimers();
      stopSpeaking();
    };
  }, []);

  const handlePop = (bubble: MemoryPairItem) => {
    if (!current || poppedId !== null || isGameOver) return;
    if (bubble.id === current.target.id) {
      playSuccessChime();
      setPoppedId(bubble.id);
      setMissedId(null);
      setScore((prev) => prev + 1);
      clearTimers();
      popTimerRef.current = window.setTimeout(() => {
        popTimerRef.current = null;
        setPoppedId(null);
        setRoundIndex((idx) => idx + 1);
      }, 850);
    } else {
      playGentleTryAgain();
      setMissedId(bubble.id);
      setMisses((prev) => prev + 1);
      speakText({
        text: bubble.term,
        locale: learningLocale,
        accent,
        rate: audioSpeed,
        audioUrl: bubble.audioUrl,
        voiceProfile,
      });
      if (missTimerRef.current !== null) {
        window.clearTimeout(missTimerRef.current);
      }
      missTimerRef.current = window.setTimeout(() => {
        missTimerRef.current = null;
        setMissedId((prev) => (prev === bubble.id ? null : prev));
      }, 750);
    }
  };

  const handleRestart = () => {
    clearTimers();
    stopSpeaking();
    setRoundSeed((seed) => seed + 1);
    setRoundIndex(0);
    setPoppedId(null);
    setMissedId(null);
    setScore(0);
    setMisses(0);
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
    return (
      <div className="rounded-2xl border border-hairline glass p-6 text-center space-y-4">
        <div className="inline-flex items-center justify-center w-12 h-12 rounded-2xl bg-accent-soft text-accent">
          <Trophy className="w-6 h-6" aria-hidden="true" />
        </div>
        <div className="space-y-1">
          <h3 className="text-lg font-bold text-strong">{t.bubbleOverTitle}</h3>
          <p className="text-sm text-muted">{t.bubbleOverBody}</p>
        </div>
        <div className="grid grid-cols-2 gap-3 max-w-sm mx-auto">
          <div className="rounded-xl border border-hairline surface-base p-3">
            <p className="text-[11px] font-semibold text-subtle">
              {t.bubblePopped}
            </p>
            <p className="text-xl font-bold text-strong tabular-nums">
              {score}/{rounds.length}
            </p>
          </div>
          <div className="rounded-xl border border-hairline surface-base p-3">
            <p className="text-[11px] font-semibold text-subtle">
              {isVi ? 'Chạm thử lại' : 'Retries'}
            </p>
            <p className="text-xl font-bold text-strong tabular-nums">
              {misses}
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
            <CircleDot className="w-5 h-5 text-accent" aria-hidden="true" />
            {t.bubbleTitle}
          </h3>
          <p className="text-sm text-muted">{t.bubblePrompt}</p>
        </div>
        <div className="flex items-center gap-2 text-xs font-semibold text-muted tabular-nums">
          <span>
            {roundIndex + 1}/{rounds.length}
          </span>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => setShowLabels((v) => !v)}
            icon={
              showLabels ? (
                <EyeOff className="w-3.5 h-3.5" aria-hidden="true" />
              ) : (
                <Eye className="w-3.5 h-3.5" aria-hidden="true" />
              )
            }
          >
            {showLabels
              ? isVi
                ? 'Ẩn chữ'
                : 'Hide words'
              : isVi
                ? 'Hiện chữ'
                : 'Show words'}
          </Button>
        </div>
      </div>

      {/* Audio target prompt banner */}
      <div className="rounded-2xl border border-hairline glass p-4 flex flex-wrap items-center justify-between gap-3">
        <div className="space-y-0.5 min-w-0">
          <p className="text-xs font-semibold text-subtle">
            {isVi ? 'Hãy chạm vào bong bóng chứa:' : 'Pop the bubble for:'}
          </p>
          <p className="text-xl font-bold text-strong">
            {current.target.term}
            {current.target.translation && (
              <span className="text-sm font-normal text-muted ml-2">
                ({current.target.translation})
              </span>
            )}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button
            type="button"
            variant="primary"
            size="md"
            onClick={() =>
              speakText({
                text: current.target.term,
                locale: learningLocale,
                accent,
                rate: audioSpeed,
                audioUrl: current.target.audioUrl,
                voiceProfile,
              })
            }
            icon={<Volume2 className="w-4 h-4" aria-hidden="true" />}
          >
            {t.listen}
          </Button>
          <Button
            type="button"
            variant="secondary"
            size="md"
            onClick={() =>
              speakText({
                text: current.target.term,
                locale: learningLocale,
                accent,
                rate: Math.max(0.65, audioSpeed * 0.78),
                voiceProfile,
              })
            }
          >
            {t.dictationSlow}
          </Button>
        </div>
      </div>

      {/* Tactile Bubble Arena */}
      <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 sm:gap-4 py-2">
        {current.bubbles.map((bubble, idx) => {
          const isPopped = poppedId === bubble.id;
          const isMissed = missedId === bubble.id;
          const offsetClass =
            idx % 3 === 1
              ? 'sm:translate-y-3'
              : idx % 3 === 2
                ? 'sm:-translate-y-1'
                : '';
          return (
            <button
              key={`${roundIndex}-${bubble.id}`}
              type="button"
              onClick={() => handlePop(bubble)}
              disabled={poppedId !== null}
              aria-label={bubble.term}
              className={`group relative rounded-3xl border-2 p-4 min-h-[132px] flex flex-col items-center justify-center gap-2 transition-all duration-200 cursor-pointer ${offsetClass} ${
                isPopped
                  ? 'border-success bg-success-soft scale-95 opacity-80'
                  : isMissed
                    ? 'border-warning bg-warning-soft'
                    : 'border-hairline glass-strong hover:border-accent hover:bg-accent-soft hover:-translate-y-0.5 active:scale-95'
              }`}
            >
              <div className="w-20 h-20 sm:w-24 sm:h-24 rounded-full overflow-hidden surface-muted border border-hairline flex items-center justify-center shrink-0">
                <AssetImage
                  assetRef={bubble.assetRef}
                  altOverride={bubble.term}
                  className="w-full h-full object-contain p-2"
                />
              </div>

              {(showLabels || isPopped || isMissed) && (
                <p className="text-sm font-bold text-strong text-center truncate max-w-full">
                  {bubble.term}
                </p>
              )}

              {isPopped && (
                <span className="inline-flex items-center gap-1 text-xs font-semibold text-success">
                  <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                  {isVi ? 'Bốp! Đúng rồi' : 'Pop! Great'}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {poppedId && (
        <p className="text-center text-sm font-semibold text-success inline-flex items-center justify-center gap-1.5 w-full">
          <Sparkles className="w-4 h-4" aria-hidden="true" />
          {t.bubbleCorrect}
        </p>
      )}
    </div>
  );
}
