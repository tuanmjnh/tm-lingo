'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { motion } from 'motion/react';
import { RotateCcw, Sparkles, Volume2 } from 'lucide-react';
import type { VoiceProfile } from '@/packages/contracts/types';
import { AssetImage } from '@/components/tm-ui/AssetImage';
import { speakText, stopSpeaking } from '@/lib/audio/speechPlayer';
import {
  playCardFlip,
  playCelebrationFanfare,
  playGentleTryAgain,
  playSuccessChime,
} from '@/lib/audio/soundEffects';

export interface MemoryPairItem {
  id: string;
  term: string;
  translation?: string;
  example?: string;
  exampleTranslation?: string;
  assetRef: string;
  audioUrl?: string;
}

interface MemoryCard {
  uid: string;
  pairId: string;
  variant: 'image' | 'word';
  term: string;
  translation?: string;
  assetRef: string;
  audioUrl?: string;
}

interface MemoryMatchActivityProps {
  items: MemoryPairItem[];
  learningLocale: string;
  isVi: boolean;
  audioSpeed?: number;
  voiceProfile?: VoiceProfile | null;
  accent?: string;
  preschoolAssist?: boolean;
  onComplete?: (moves: number) => void;
}

function buildDeck(items: MemoryPairItem[], seed: number): MemoryCard[] {
  const usable = items.slice(0, 6);
  const raw: MemoryCard[] = [];
  for (const item of usable) {
    raw.push({
      uid: `${item.id}-img`,
      pairId: item.id,
      variant: 'image',
      term: item.term,
      translation: item.translation,
      assetRef: item.assetRef,
      audioUrl: item.audioUrl,
    });
    raw.push({
      uid: `${item.id}-word`,
      pairId: item.id,
      variant: 'word',
      term: item.term,
      translation: item.translation,
      assetRef: item.assetRef,
      audioUrl: item.audioUrl,
    });
  }
  // Deterministic shuffle per round seed
  const copy = [...raw];
  let s = seed + 17;
  for (let i = copy.length - 1; i > 0; i -= 1) {
    s = (s * 9301 + 49297) % 233280;
    const j = s % (i + 1);
    const tmp = copy[i];
    copy[i] = copy[j];
    copy[j] = tmp;
  }
  return copy;
}

export function MemoryMatchActivity({
  items,
  learningLocale,
  isVi,
  audioSpeed = 0.9,
  voiceProfile = null,
  accent,
  preschoolAssist = true,
  onComplete,
}: MemoryMatchActivityProps) {
  const [roundSeed, setRoundSeed] = useState(1);
  const [flippedUids, setFlippedUids] = useState<string[]>([]);
  const [matchedPairIds, setMatchedPairIds] = useState<string[]>([]);
  const [moves, setMoves] = useState(0);
  const [locked, setLocked] = useState(false);
  const [completedNotified, setCompletedNotified] = useState(false);

  const deck = useMemo(
    () => buildDeck(items, roundSeed),
    [items, roundSeed]
  );

  const totalPairs = Math.min(items.length, 6);
  const allMatched = totalPairs > 0 && matchedPairIds.length >= totalPairs;

  useEffect(() => {
    if (allMatched && !completedNotified) {
      setCompletedNotified(true);
      playCelebrationFanfare();
      onComplete?.(moves);
    }
  }, [allMatched, completedNotified, moves, onComplete]);

  const mismatchTimerRef = useRef<number | null>(null);

  const clearMismatchTimer = () => {
    if (mismatchTimerRef.current !== null) {
      window.clearTimeout(mismatchTimerRef.current);
      mismatchTimerRef.current = null;
    }
  };

  useEffect(() => {
    return () => {
      clearMismatchTimer();
      stopSpeaking();
    };
  }, []);

  const handleRestart = () => {
    clearMismatchTimer();
    stopSpeaking();
    setRoundSeed((s) => s + 1);
    setFlippedUids([]);
    setMatchedPairIds([]);
    setMoves(0);
    setLocked(false);
    setCompletedNotified(false);
  };

  const handleCardTap = (card: MemoryCard) => {
    if (locked) return;
    if (matchedPairIds.includes(card.pairId)) return;
    if (flippedUids.includes(card.uid)) return;

    playCardFlip();
    speakText({
      text: card.term,
      locale: learningLocale,
      accent,
      rate: audioSpeed,
      audioUrl: card.audioUrl,
      voiceProfile,
    });

    const nextFlipped = [...flippedUids, card.uid];
    setFlippedUids(nextFlipped);

    if (nextFlipped.length === 2) {
      setMoves((m) => m + 1);
      const firstCard = deck.find((c) => c.uid === nextFlipped[0]);
      if (firstCard && firstCard.pairId === card.pairId) {
        playSuccessChime();
        setMatchedPairIds((prev) =>
          prev.includes(card.pairId) ? prev : [...prev, card.pairId]
        );
        setFlippedUids([]);
      } else {
        setLocked(true);
        clearMismatchTimer();
        mismatchTimerRef.current = window.setTimeout(() => {
          mismatchTimerRef.current = null;
          playGentleTryAgain();
          setFlippedUids([]);
          setLocked(false);
        }, 850);
      }
    }
  };

  if (totalPairs < 2) {
    return (
      <div className="rounded-2xl border border-hairline surface-base p-6 text-center text-sm text-subtle">
        {isVi
          ? 'Bài học này cần ít nhất 2 từ vựng để chơi trò lật thẻ ghi nhớ.'
          : 'This lesson needs at least 2 words to play Memory Match.'}
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="text-lg font-bold text-strong">
            {isVi ? 'Trò chơi lật thẻ ghi nhớ' : 'Memory Match'}
          </h3>
          <p className="text-sm text-muted">
            {isVi
              ? 'Chạm vào hai thẻ để ghép hình minh họa với từ vựng tương ứng.'
              : 'Tap two cards to match each picture with its word.'}
          </p>
        </div>

        <div className="flex items-center gap-4 text-xs font-semibold text-muted tabular-nums">
          <span>
            {isVi ? 'Đã ghép:' : 'Matched:'} {matchedPairIds.length}/{totalPairs}
          </span>
          <span>
            {isVi ? 'Lượt lật:' : 'Moves:'} {moves}
          </span>
          <button
            type="button"
            onClick={handleRestart}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-hairline surface-base text-muted hover:bg-surface cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
            <span>{isVi ? 'Chơi lại' : 'Play again'}</span>
          </button>
        </div>
      </div>

      {allMatched && (
        <motion.div
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          className="rounded-2xl border border-success bg-success-soft p-4 flex flex-wrap items-center justify-between gap-3"
        >
          <div className="flex items-center gap-2.5 text-strong">
            <Sparkles className="w-5 h-5 text-success shrink-0" aria-hidden="true" />
            <div className="text-sm">
              <p className="font-bold">
                {isVi
                  ? 'Tuyệt vời! Con đã ghép đúng tất cả các thẻ!'
                  : 'Wonderful! You matched every pair!'}
              </p>
              <p className="text-xs text-muted tabular-nums">
                {isVi
                  ? `Hoàn thành trong ${moves} lượt lật và đã mở thêm phần thưởng học tập.`
                  : `Finished in ${moves} moves and recorded your practice reward.`}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={handleRestart}
            className="px-4 py-2 rounded-xl btn-accent text-xs font-semibold cursor-pointer"
          >
            {isVi ? 'Chơi ván mới' : 'New round'}
          </button>
        </motion.div>
      )}

      <div
        className={`grid gap-2.5 sm:gap-3 ${
          totalPairs <= 3
            ? 'grid-cols-2 sm:grid-cols-3'
            : 'grid-cols-2 sm:grid-cols-3 md:grid-cols-4'
        }`}
      >
        {deck.map((card, index) => {
          const isMatched = matchedPairIds.includes(card.pairId);
          const isRevealed = isMatched || flippedUids.includes(card.uid);

          return (
            <motion.button
              key={card.uid}
              type="button"
              whileTap={{ scale: 0.97 }}
              onClick={() => handleCardTap(card)}
              disabled={isMatched}
              aria-label={
                isRevealed
                  ? card.term
                  : isVi
                    ? `Thẻ số ${index + 1}`
                    : `Card ${index + 1}`
              }
              className={`relative min-h-[112px] sm:min-h-[130px] rounded-2xl border-2 p-2.5 text-center transition-colors flex flex-col items-center justify-center gap-1.5 cursor-pointer ${
                isMatched
                  ? 'border-success bg-success-soft'
                  : isRevealed
                    ? 'border-accent surface-base'
                    : 'border-hairline glass hover:border-accent hover:bg-accent-soft'
              }`}
            >
              {!isRevealed ? (
                <div className="flex flex-col items-center justify-center gap-1 text-subtle">
                  <div className="w-9 h-9 rounded-full surface-base border border-hairline flex items-center justify-center text-sm font-bold text-accent tabular-nums">
                    {index + 1}
                  </div>
                  <span className="text-[11px] font-medium text-subtle">
                    {isVi ? 'Chạm để mở' : 'Tap to flip'}
                  </span>
                </div>
              ) : card.variant === 'image' ? (
                <>
                  <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-xl overflow-hidden surface-muted border border-hairline">
                    <AssetImage
                      assetRef={card.assetRef}
                      className="w-full h-full object-contain p-1"
                    />
                  </div>
                  {preschoolAssist && (
                    <span className="text-xs font-semibold text-muted">
                      {card.term}
                    </span>
                  )}
                </>
              ) : (
                <div className="space-y-1 px-1">
                  <div className="inline-flex items-center justify-center w-7 h-7 rounded-full bg-accent-soft text-accent">
                    <Volume2 className="w-3.5 h-3.5" aria-hidden="true" />
                  </div>
                  <p className="text-base sm:text-lg font-bold text-strong leading-tight">
                    {card.term}
                  </p>
                  {card.translation && (
                    <p className="text-[11px] text-subtle">{card.translation}</p>
                  )}
                </div>
              )}
            </motion.button>
          );
        })}
      </div>
    </div>
  );
}
