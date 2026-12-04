'use client';

import {
  type PointerEvent as ReactPointerEvent,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import {
  CheckCircle2,
  Flame,
  Link2,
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
  playCardFlip,
  playCelebrationFanfare,
  playGentleTryAgain,
  playSuccessChime,
} from '@/lib/audio/soundEffects';
import type { MemoryPairItem } from '@/components/experiences/renderers/MemoryMatchActivity';

const PAIR_COLORS = [
  '#0ea5e9',
  '#10b981',
  '#f59e0b',
  '#ec4899',
  '#8b5cf6',
] as const;

interface Point {
  x: number;
  y: number;
}

interface ConnectRound {
  words: MemoryPairItem[];
  images: MemoryPairItem[];
}

function seededShuffle<T>(list: T[], seed: number): T[] {
  const copy = [...list];
  let s = seed * 97 + 19;
  for (let i = copy.length - 1; i > 0; i -= 1) {
    s = (s * 9301 + 49297) % 233280;
    const j = s % (i + 1);
    const tmp = copy[i];
    copy[i] = copy[j];
    copy[j] = tmp;
  }
  return copy;
}

function buildRounds(items: MemoryPairItem[], seed: number): ConnectRound[] {
  const usable = items.filter((item) => item.assetRef);
  if (usable.length < 2) return [];
  const shuffledAll = seededShuffle(usable, seed);
  const chunkSize = usable.length <= 5 ? usable.length : 4;
  const rounds: ConnectRound[] = [];

  for (let start = 0; start < shuffledAll.length; start += chunkSize) {
    let group = shuffledAll.slice(start, start + chunkSize);
    if (group.length === 1 && rounds.length > 0) {
      // Avoid a 1-item final round by merging into the previous round
      const prev = rounds[rounds.length - 1];
      const mergedWords = [...prev.words, ...group];
      rounds[rounds.length - 1] = {
        words: mergedWords,
        images: seededShuffle(mergedWords, seed + start * 13 + 7),
      };
      break;
    }
    let images = seededShuffle(group, seed + start * 23 + 11);
    // Ensure at least one item is not straight across so wires form an engaging puzzle
    if (
      images.length >= 2 &&
      images.every((img, idx) => img.id === group[idx].id)
    ) {
      images = [...images.slice(1), images[0]];
    }
    rounds.push({ words: group, images });
  }

  return rounds;
}

function bezierPath(from: Point, to: Point): string {
  const dx = Math.max(40, Math.abs(to.x - from.x) * 0.48);
  const c1x = from.x <= to.x ? from.x + dx : from.x - dx;
  const c2x = from.x <= to.x ? to.x - dx : to.x + dx;
  return `M ${from.x} ${from.y} C ${c1x} ${from.y}, ${c2x} ${to.y}, ${to.x} ${to.y}`;
}

interface DragState {
  side: 'word' | 'image';
  itemId: string;
  startPoint: Point;
  currentPoint: Point;
  color: string;
}

interface WordImageConnectActivityProps {
  items: MemoryPairItem[];
  messages: UiMessages;
  learningLocale: string;
  isVi: boolean;
  audioSpeed?: number;
  voiceProfile?: VoiceProfile | null;
  accent?: string;
  onComplete?: (matchedCount: number) => void;
}

/**
 * Interactive wire-connect matching game: drag a glowing curved cable (or tap)
 * to link each English word to its matching picture. Fits cleanly in a single
 * screen on phones, tablets, and desktops without scroll clipping.
 */
export function WordImageConnectActivity({
  items,
  messages,
  learningLocale,
  isVi,
  audioSpeed = 0.9,
  voiceProfile = null,
  accent,
  onComplete,
}: WordImageConnectActivityProps) {
  const t = messages.games;
  const [roundSeed, setRoundSeed] = useState(1);
  const [roundIndex, setRoundIndex] = useState(0);
  const [matchedIds, setMatchedIds] = useState<string[]>([]);
  const [selectedWordId, setSelectedWordId] = useState<string | null>(null);
  const [selectedImageId, setSelectedImageId] = useState<string | null>(null);
  const [mismatchPair, setMismatchPair] = useState<{
    wordId: string;
    imageId: string;
  } | null>(null);
  const [dragState, setDragState] = useState<DragState | null>(null);
  const [hoverTarget, setHoverTarget] = useState<{
    side: 'word' | 'image';
    id: string;
  } | null>(null);
  const [totalMatched, setTotalMatched] = useState(0);
  const [mistakes, setMistakes] = useState(0);
  const [combo, setCombo] = useState(0);
  const [bestCombo, setBestCombo] = useState(0);
  const [completedNotified, setCompletedNotified] = useState(false);
  const [anchors, setAnchors] = useState<{
    words: Record<string, Point>;
    images: Record<string, Point>;
    width: number;
    height: number;
  }>({ words: {}, images: {}, width: 0, height: 0 });

  const boardRef = useRef<HTMLDivElement | null>(null);
  const wordAnchorRefs = useRef<Record<string, HTMLSpanElement | null>>({});
  const imageAnchorRefs = useRef<Record<string, HTMLSpanElement | null>>({});
  const wordCardRefs = useRef<Record<string, HTMLButtonElement | null>>({});
  const imageCardRefs = useRef<Record<string, HTMLButtonElement | null>>({});
  const dragMovedRef = useRef(false);
  const mismatchTimerRef = useRef<number | null>(null);
  const nextRoundTimerRef = useRef<number | null>(null);

  const rounds = useMemo(
    () => buildRounds(items, roundSeed),
    [items, roundSeed]
  );

  const isGameOver = rounds.length > 0 && roundIndex >= rounds.length;
  const current = isGameOver ? undefined : rounds[roundIndex];

  const clearTimers = useCallback(() => {
    if (mismatchTimerRef.current !== null) {
      window.clearTimeout(mismatchTimerRef.current);
      mismatchTimerRef.current = null;
    }
    if (nextRoundTimerRef.current !== null) {
      window.clearTimeout(nextRoundTimerRef.current);
      nextRoundTimerRef.current = null;
    }
  }, []);

  useEffect(() => {
    return () => {
      clearTimers();
      stopSpeaking();
    };
  }, [clearTimers]);

  // Recalculate SVG anchor coordinates on layout/resize/round changes
  const measureAnchors = useCallback(() => {
    const board = boardRef.current;
    if (!board || !current) return;
    const rect = board.getBoundingClientRect();
    const nextWords: Record<string, Point> = {};
    const nextImages: Record<string, Point> = {};

    for (const item of current.words) {
      const dot = wordAnchorRefs.current[item.id];
      if (dot) {
        const r = dot.getBoundingClientRect();
        nextWords[item.id] = {
          x: r.left - rect.left + r.width / 2,
          y: r.top - rect.top + r.height / 2,
        };
      }
    }
    for (const item of current.images) {
      const dot = imageAnchorRefs.current[item.id];
      if (dot) {
        const r = dot.getBoundingClientRect();
        nextImages[item.id] = {
          x: r.left - rect.left + r.width / 2,
          y: r.top - rect.top + r.height / 2,
        };
      }
    }

    setAnchors({
      words: nextWords,
      images: nextImages,
      width: rect.width,
      height: rect.height,
    });
  }, [current]);

  useEffect(() => {
    if (!current) return;
    const raf = window.requestAnimationFrame(measureAnchors);
    const board = boardRef.current;
    let observer: ResizeObserver | null = null;
    if (board && typeof ResizeObserver !== 'undefined') {
      observer = new ResizeObserver(() => measureAnchors());
      observer.observe(board);
    }
    window.addEventListener('resize', measureAnchors);
    return () => {
      window.cancelAnimationFrame(raf);
      observer?.disconnect();
      window.removeEventListener('resize', measureAnchors);
    };
  }, [current, measureAnchors]);

  // Notify hub when all rounds finish
  useEffect(() => {
    if (!isGameOver || completedNotified) return;
    setCompletedNotified(true);
    playCelebrationFanfare();
    onComplete?.(Math.max(1, totalMatched));
  }, [isGameOver, completedNotified, totalMatched, onComplete]);

  const speakWord = useCallback(
    (item: MemoryPairItem) => {
      speakText({
        text: item.term,
        locale: learningLocale,
        accent,
        rate: audioSpeed,
        audioUrl: item.audioUrl,
        voiceProfile,
      });
    },
    [learningLocale, accent, audioSpeed, voiceProfile]
  );

  const attemptPair = useCallback(
    (wordId: string, imageId: string) => {
      if (!current) return;
      if (matchedIds.includes(wordId) || matchedIds.includes(imageId)) return;

      if (wordId === imageId) {
        playSuccessChime();
        const item = current.words.find((w) => w.id === wordId);
        if (item) speakWord(item);

        const nextMatched = [...matchedIds, wordId];
        setMatchedIds(nextMatched);
        setSelectedWordId(null);
        setSelectedImageId(null);
        setMismatchPair(null);
        setTotalMatched((prev) => prev + 1);
        setCombo((prev) => {
          const next = prev + 1;
          setBestCombo((best) => Math.max(best, next));
          return next;
        });

        if (nextMatched.length >= current.words.length) {
          clearTimers();
          nextRoundTimerRef.current = window.setTimeout(() => {
            nextRoundTimerRef.current = null;
            setMatchedIds([]);
            setSelectedWordId(null);
            setSelectedImageId(null);
            setRoundIndex((idx) => idx + 1);
          }, 900);
        }
      } else {
        playGentleTryAgain();
        setMistakes((prev) => prev + 1);
        setCombo(0);
        setMismatchPair({ wordId, imageId });
        setSelectedWordId(null);
        setSelectedImageId(null);
        if (mismatchTimerRef.current !== null) {
          window.clearTimeout(mismatchTimerRef.current);
        }
        mismatchTimerRef.current = window.setTimeout(() => {
          mismatchTimerRef.current = null;
          setMismatchPair(null);
        }, 650);
      }
    },
    [current, matchedIds, speakWord, clearTimers]
  );

  const colorForWord = useCallback(
    (wordId: string): string => {
      if (!current) return PAIR_COLORS[0];
      const idx = current.words.findIndex((w) => w.id === wordId);
      return PAIR_COLORS[(idx >= 0 ? idx : 0) % PAIR_COLORS.length];
    },
    [current]
  );

  const handleWordClick = (item: MemoryPairItem) => {
    if (dragMovedRef.current) {
      dragMovedRef.current = false;
      return;
    }
    if (matchedIds.includes(item.id)) {
      speakWord(item);
      return;
    }
    playCardFlip();
    speakWord(item);
    if (selectedImageId) {
      attemptPair(item.id, selectedImageId);
    } else {
      setSelectedWordId((prev) => (prev === item.id ? null : item.id));
    }
  };

  const handleImageClick = (item: MemoryPairItem) => {
    if (dragMovedRef.current) {
      dragMovedRef.current = false;
      return;
    }
    if (matchedIds.includes(item.id)) return;
    playCardFlip();
    if (selectedWordId) {
      attemptPair(selectedWordId, item.id);
    } else {
      setSelectedImageId((prev) => (prev === item.id ? null : item.id));
    }
  };

  const getBoardCoords = (clientX: number, clientY: number): Point | null => {
    const board = boardRef.current;
    if (!board) return null;
    const rect = board.getBoundingClientRect();
    return { x: clientX - rect.left, y: clientY - rect.top };
  };

  const findHitTarget = (
    clientX: number,
    clientY: number,
    targetSide: 'word' | 'image'
  ): string | null => {
    const map =
      targetSide === 'word' ? wordCardRefs.current : imageCardRefs.current;
    for (const [id, el] of Object.entries(map)) {
      if (!el || matchedIds.includes(id)) continue;
      const r = el.getBoundingClientRect();
      // Slightly generous hit padding (10px) for effortless touch drops
      if (
        clientX >= r.left - 10 &&
        clientX <= r.right + 10 &&
        clientY >= r.top - 10 &&
        clientY <= r.bottom + 10
      ) {
        return id;
      }
    }
    return null;
  };

  const handlePointerDownItem = (
    side: 'word' | 'image',
    item: MemoryPairItem,
    event: ReactPointerEvent<HTMLButtonElement>
  ) => {
    if (matchedIds.includes(item.id)) return;
    const startPoint =
      side === 'word' ? anchors.words[item.id] : anchors.images[item.id];
    const pointerPoint = getBoardCoords(event.clientX, event.clientY);
    if (!startPoint || !pointerPoint) return;

    dragMovedRef.current = false;
    const color =
      side === 'word' ? colorForWord(item.id) : PAIR_COLORS[0];

    setDragState({
      side,
      itemId: item.id,
      startPoint,
      currentPoint: pointerPoint,
      color,
    });

    if (side === 'word') {
      speakWord(item);
    }
  };

  useEffect(() => {
    if (!dragState) return;

    const onPointerMove = (event: PointerEvent) => {
      const pt = getBoardCoords(event.clientX, event.clientY);
      if (!pt) return;
      const dist = Math.hypot(
        pt.x - dragState.startPoint.x,
        pt.y - dragState.startPoint.y
      );
      if (dist > 14) {
        dragMovedRef.current = true;
      }
      setDragState((prev) => (prev ? { ...prev, currentPoint: pt } : null));

      const targetSide = dragState.side === 'word' ? 'image' : 'word';
      const hitId = findHitTarget(event.clientX, event.clientY, targetSide);
      setHoverTarget(hitId ? { side: targetSide, id: hitId } : null);
    };

    const onPointerUp = (event: PointerEvent) => {
      const targetSide = dragState.side === 'word' ? 'image' : 'word';
      const hitId = findHitTarget(event.clientX, event.clientY, targetSide);
      if (dragMovedRef.current && hitId) {
        if (dragState.side === 'word') {
          attemptPair(dragState.itemId, hitId);
        } else {
          attemptPair(hitId, dragState.itemId);
        }
      }
      setDragState(null);
      setHoverTarget(null);
    };

    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);
    window.addEventListener('pointercancel', onPointerUp);
    return () => {
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      window.removeEventListener('pointercancel', onPointerUp);
    };
  });

  const handleRestart = () => {
    clearTimers();
    stopSpeaking();
    setRoundSeed((s) => s + 1);
    setRoundIndex(0);
    setMatchedIds([]);
    setSelectedWordId(null);
    setSelectedImageId(null);
    setMismatchPair(null);
    setDragState(null);
    setHoverTarget(null);
    setTotalMatched(0);
    setMistakes(0);
    setCombo(0);
    setBestCombo(0);
    setCompletedNotified(false);
  };

  if (rounds.length === 0) {
    return (
      <div className="rounded-2xl border border-hairline surface-base p-6 text-center text-sm text-subtle">
        {t.needMoreWords}
      </div>
    );
  }

  if (isGameOver) {
    const attempts = totalMatched + mistakes;
    const accuracy =
      attempts > 0 ? Math.round((totalMatched / attempts) * 100) : 100;
    return (
      <div className="rounded-2xl border border-hairline glass p-6 text-center space-y-4 my-auto">
        <div className="inline-flex items-center justify-center w-12 h-12 rounded-2xl bg-accent-soft text-accent">
          <Trophy className="w-6 h-6" aria-hidden="true" />
        </div>
        <div className="space-y-1">
          <h3 className="text-lg font-bold text-strong">{t.connectOverTitle}</h3>
          <p className="text-sm text-muted">{t.connectOverBody}</p>
        </div>
        <div className="grid grid-cols-3 gap-3 max-w-md mx-auto">
          <div className="rounded-xl border border-hairline surface-base p-3">
            <p className="text-[11px] font-semibold text-subtle">
              {t.connectMatched}
            </p>
            <p className="text-xl font-bold text-strong tabular-nums">
              {totalMatched}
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

  const roundComplete = matchedIds.length >= current.words.length;

  return (
    <div className="flex flex-col gap-3 sm:gap-4 h-full">
      {/* Compact HUD header */}
      <div className="flex flex-wrap items-center justify-between gap-2 shrink-0">
        <div className="space-y-0.5 min-w-0">
          <h3 className="text-base sm:text-lg font-bold text-strong inline-flex items-center gap-2">
            <Link2 className="w-4 h-4 sm:w-5 sm:h-5 text-accent" aria-hidden="true" />
            {t.connectTitle}
          </h3>
          <p className="text-xs sm:text-sm text-muted">{t.connectPrompt}</p>
        </div>
        <div className="flex items-center gap-3 text-xs font-semibold text-muted tabular-nums">
          <span>
            {isVi ? 'Màn' : 'Board'} {roundIndex + 1}/{rounds.length}
          </span>
          {combo > 1 && (
            <span className="inline-flex items-center gap-1 text-warning">
              <Flame className="w-3.5 h-3.5" aria-hidden="true" />
              ×{combo}
            </span>
          )}
          <span className="text-strong">
            {matchedIds.length}/{current.words.length}
          </span>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={handleRestart}
            icon={<RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />}
          >
            {isVi ? 'Lại' : 'Reset'}
          </Button>
        </div>
      </div>

      {/* Interactive Two-Column Wire Board */}
      <div
        ref={boardRef}
        className="relative flex-1 min-h-[320px] rounded-2xl border border-hairline glass p-3 sm:p-5 select-none touch-none flex items-center"
      >
        {/* SVG Wire Overlay */}
        <svg
          className="absolute inset-0 w-full h-full pointer-events-none z-10 overflow-visible"
          viewBox={`0 0 ${Math.max(1, anchors.width)} ${Math.max(1, anchors.height)}`}
          aria-hidden="true"
        >
          {/* Locked matched glowing cables */}
          {matchedIds.map((id) => {
            const from = anchors.words[id];
            const to = anchors.images[id];
            if (!from || !to) return null;
            const color = colorForWord(id);
            const d = bezierPath(from, to);
            return (
              <g key={`wire-${id}`}>
                <path
                  d={d}
                  fill="none"
                  stroke={color}
                  strokeWidth={8}
                  strokeOpacity={0.2}
                  strokeLinecap="round"
                />
                <path
                  d={d}
                  fill="none"
                  stroke={color}
                  strokeWidth={3.5}
                  strokeLinecap="round"
                />
                <circle cx={from.x} cy={from.y} r={5} fill={color} />
                <circle cx={to.x} cy={to.y} r={5} fill={color} />
              </g>
            );
          })}

          {/* Active rubber-band drag cable */}
          {dragState && (
            <g>
              <path
                d={bezierPath(dragState.startPoint, dragState.currentPoint)}
                fill="none"
                stroke={dragState.color}
                strokeWidth={3.5}
                strokeDasharray="7 6"
                strokeLinecap="round"
              />
              <circle
                cx={dragState.startPoint.x}
                cy={dragState.startPoint.y}
                r={6}
                fill={dragState.color}
              />
              <circle
                cx={dragState.currentPoint.x}
                cy={dragState.currentPoint.y}
                r={6}
                fill={dragState.color}
                fillOpacity={0.85}
              />
            </g>
          )}
        </svg>

        <div className="relative z-20 w-full grid grid-cols-[minmax(0,1fr)_minmax(44px,92px)_minmax(0,1fr)] items-stretch gap-y-2.5 sm:gap-y-3.5">
          {/* Left Column: Words */}
          <div className="flex flex-col justify-between gap-2.5 sm:gap-3">
            {current.words.map((item, idx) => {
              const isMatched = matchedIds.includes(item.id);
              const isSelected =
                selectedWordId === item.id ||
                (dragState?.side === 'word' && dragState.itemId === item.id);
              const isHovered =
                hoverTarget?.side === 'word' && hoverTarget.id === item.id;
              const isMismatch = mismatchPair?.wordId === item.id;
              const pairColor = PAIR_COLORS[idx % PAIR_COLORS.length];

              return (
                <button
                  key={`word-${item.id}`}
                  ref={(el) => {
                    wordCardRefs.current[item.id] = el;
                  }}
                  type="button"
                  onPointerDown={(e) => handlePointerDownItem('word', item, e)}
                  onClick={() => handleWordClick(item)}
                  className={`relative min-h-[68px] sm:min-h-[82px] rounded-2xl border-2 pl-3 pr-5 sm:pl-4 sm:pr-6 py-2 text-left transition-all flex items-center justify-between gap-2 cursor-grab active:cursor-grabbing ${
                    isMatched
                      ? 'border-success bg-success-soft'
                      : isMismatch
                        ? 'border-warning bg-warning-soft'
                        : isSelected || isHovered
                          ? 'border-accent bg-accent-soft scale-[1.01]'
                          : 'border-hairline surface-base hover:border-accent'
                  }`}
                >
                  <div className="min-w-0 space-y-0.5">
                    <div className="flex items-center gap-1.5">
                      <Volume2
                        className="w-3.5 h-3.5 text-accent shrink-0"
                        aria-hidden="true"
                      />
                      <span className="text-sm sm:text-base font-bold text-strong truncate">
                        {item.term}
                      </span>
                    </div>
                    {isMatched && item.translation && (
                      <p className="text-[11px] text-success font-medium truncate pl-5">
                        {item.translation}
                      </p>
                    )}
                  </div>

                  {isMatched && (
                    <CheckCircle2
                      className="w-4 h-4 text-success shrink-0"
                      aria-hidden="true"
                    />
                  )}

                  {/* Right anchor socket */}
                  <span
                    ref={(el) => {
                      wordAnchorRefs.current[item.id] = el;
                    }}
                    className="absolute -right-2.5 top-1/2 -translate-y-1/2 w-5 h-5 rounded-full border-2 border-[var(--app-bg)] shadow-soft flex items-center justify-center"
                    style={{
                      backgroundColor:
                        isMatched || isSelected ? pairColor : 'var(--accent)',
                    }}
                    aria-hidden="true"
                  >
                    <span className="w-1.5 h-1.5 rounded-full bg-white" />
                  </span>
                </button>
              );
            })}
          </div>

          {/* Center Wire Channel Spacer */}
          <div aria-hidden="true" />

          {/* Right Column: Pictures */}
          <div className="flex flex-col justify-between gap-2.5 sm:gap-3">
            {current.images.map((item) => {
              const isMatched = matchedIds.includes(item.id);
              const isSelected =
                selectedImageId === item.id ||
                (dragState?.side === 'image' && dragState.itemId === item.id);
              const isHovered =
                hoverTarget?.side === 'image' && hoverTarget.id === item.id;
              const isMismatch = mismatchPair?.imageId === item.id;
              const matchedColor = colorForWord(item.id);

              return (
                <button
                  key={`img-${item.id}`}
                  ref={(el) => {
                    imageCardRefs.current[item.id] = el;
                  }}
                  type="button"
                  onPointerDown={(e) => handlePointerDownItem('image', item, e)}
                  onClick={() => handleImageClick(item)}
                  aria-label={isMatched ? item.term : isVi ? 'Hình ảnh cần nối' : 'Picture to connect'}
                  className={`relative min-h-[68px] sm:min-h-[82px] rounded-2xl border-2 pl-5 pr-2.5 sm:pl-6 sm:pr-3 py-1.5 transition-all flex items-center justify-center gap-2.5 cursor-grab active:cursor-grabbing ${
                    isMatched
                      ? 'border-success bg-success-soft'
                      : isMismatch
                        ? 'border-warning bg-warning-soft'
                        : isSelected || isHovered
                          ? 'border-accent bg-accent-soft scale-[1.01]'
                          : 'border-hairline surface-base hover:border-accent'
                  }`}
                >
                  {/* Left anchor socket */}
                  <span
                    ref={(el) => {
                      imageAnchorRefs.current[item.id] = el;
                    }}
                    className="absolute -left-2.5 top-1/2 -translate-y-1/2 w-5 h-5 rounded-full border-2 border-[var(--app-bg)] shadow-soft flex items-center justify-center"
                    style={{
                      backgroundColor: isMatched
                        ? matchedColor
                        : isSelected || isHovered
                          ? 'var(--accent)'
                          : 'var(--hairline-strong)',
                    }}
                    aria-hidden="true"
                  >
                    <span className="w-1.5 h-1.5 rounded-full bg-white" />
                  </span>

                  <div className="w-14 h-14 sm:w-16 sm:h-16 rounded-xl overflow-hidden surface-muted border border-hairline shrink-0">
                    <AssetImage
                      assetRef={item.assetRef}
                      altOverride={item.term}
                      className="w-full h-full object-contain p-1 pointer-events-none"
                    />
                  </div>

                  {isMatched && (
                    <span className="hidden sm:inline-block text-xs font-bold text-success truncate max-w-[110px]">
                      {item.term}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Bottom status tip */}
      <div className="shrink-0 flex items-center justify-center min-h-[22px] text-xs">
        {roundComplete ? (
          <span className="inline-flex items-center gap-1.5 font-semibold text-success">
            <Sparkles className="w-4 h-4" aria-hidden="true" />
            {isVi ? 'Nối chuẩn xác! Đang sang màn tiếp theo…' : 'All wired! Loading next board…'}
          </span>
        ) : (
          <span className="text-subtle">
            {isVi
              ? 'Kéo dây từ chữ sang hình hoặc chạm lần lượt hai thẻ để nối cặp.'
              : 'Drag a cable from a word to its picture, or tap both cards to connect.'}
          </span>
        )}
      </div>
    </div>
  );
}
