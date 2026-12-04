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
  Eye,
  EyeOff,
  Flame,
  Heart,
  Pause,
  Play,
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

const MAX_HEARTS = 3;
const TARGET_GOAL = 8;
const BASKET_HALF_WIDTH_PCT = 10.5;
const CATCH_ZONE_Y_MIN = 76;
const CATCH_ZONE_Y_MAX = 93;

const CANOPY_COLORS = ['#0ea5e9', '#10b981', '#f59e0b', '#ec4899', '#8b5cf6'];

interface FallingDrop {
  uid: number;
  item: MemoryPairItem;
  isTarget: boolean;
  baseX: number; // 12..88 %
  x: number; // current x %
  y: number; // -8..105 %
  speed: number; // % per second
  swayAmp: number;
  swayPhase: number;
  canopyColor: string;
}

interface PopEffect {
  id: number;
  x: number;
  y: number;
  text: string;
  tone: 'good' | 'bad';
}

interface WordCatcherActivityProps {
  items: MemoryPairItem[];
  messages: UiMessages;
  learningLocale: string;
  isVi: boolean;
  audioSpeed?: number;
  voiceProfile?: VoiceProfile | null;
  accent?: string;
  preschoolAssist?: boolean;
  onComplete?: (caughtCount: number) => void;
}

/**
 * Interactive real-time arcade mini-game: picture/word parachutes drift gently
 * across the playfield while the learner steers a basket (pointer drag, tap, or
 * Left/Right keys) to catch the matching target word.
 */
export function WordCatcherActivity({
  items,
  messages,
  learningLocale,
  isVi,
  audioSpeed = 0.9,
  voiceProfile = null,
  accent,
  preschoolAssist = true,
  onComplete,
}: WordCatcherActivityProps) {
  const t = messages.games;
  const playableItems = useMemo(
    () => items.filter((item) => item.assetRef).slice(0, 8),
    [items]
  );

  const [phase, setPhase] = useState<'playing' | 'paused' | 'over'>('playing');
  const [hearts, setHearts] = useState(MAX_HEARTS);
  const [caughtCount, setCaughtCount] = useState(0);
  const [score, setScore] = useState(0);
  const [combo, setCombo] = useState(0);
  const [bestCombo, setBestCombo] = useState(0);
  const [showLabels, setShowLabels] = useState(preschoolAssist);
  const [targetItem, setTargetItem] = useState<MemoryPairItem | null>(
    () => playableItems[0] ?? null
  );
  const [drops, setDrops] = useState<FallingDrop[]>([]);
  const [basketX, setBasketX] = useState(50);
  const [basketFlash, setBasketFlash] = useState<'good' | 'bad' | null>(null);
  const [pops, setPops] = useState<PopEffect[]>([]);
  const [completedNotified, setCompletedNotified] = useState(false);

  const arenaRef = useRef<HTMLDivElement | null>(null);
  const basketXRef = useRef(50);
  const basketTargetXRef = useRef<number | null>(null);
  const keysRef = useRef<{ left: boolean; right: boolean }>({
    left: false,
    right: false,
  });
  const dropsRef = useRef<FallingDrop[]>([]);
  const targetRef = useRef<MemoryPairItem | null>(playableItems[0] ?? null);
  const heartsRef = useRef(MAX_HEARTS);
  const caughtRef = useRef(0);
  const comboRef = useRef(0);
  const nextUidRef = useRef(1);
  const spawnAccumRef = useRef(0.9);
  const elapsedRef = useRef(0);
  const pointerActiveRef = useRef(false);
  const flashTimerRef = useRef<number | null>(null);

  const pickNextTarget = useCallback(
    (avoidId?: string): MemoryPairItem | null => {
      if (playableItems.length === 0) return null;
      const pool =
        playableItems.length > 1 && avoidId
          ? playableItems.filter((item) => item.id !== avoidId)
          : playableItems;
      const chosen = pool[Math.floor(Math.random() * pool.length)];
      targetRef.current = chosen;
      setTargetItem(chosen);
      return chosen;
    },
    [playableItems]
  );

  const speakTarget = useCallback(
    (item: MemoryPairItem | null) => {
      if (!item) return;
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

  const triggerFlash = useCallback((tone: 'good' | 'bad') => {
    setBasketFlash(tone);
    if (flashTimerRef.current !== null) {
      window.clearTimeout(flashTimerRef.current);
    }
    flashTimerRef.current = window.setTimeout(() => {
      flashTimerRef.current = null;
      setBasketFlash(null);
    }, 360);
  }, []);

  const addPop = useCallback((x: number, y: number, text: string, tone: 'good' | 'bad') => {
    const id = nextUidRef.current++;
    setPops((prev) => [...prev.slice(-4), { id, x, y, text, tone }]);
    window.setTimeout(() => {
      setPops((prev) => prev.filter((p) => p.id !== id));
    }, 750);
  }, []);

  // Announce target when targetItem changes during play
  useEffect(() => {
    if (phase !== 'playing' || !targetItem) return;
    speakTarget(targetItem);
  }, [phase, targetItem, speakTarget]);

  // Notify hub when game ends
  useEffect(() => {
    if (phase !== 'over' || completedNotified) return;
    setCompletedNotified(true);
    playCelebrationFanfare();
    onComplete?.(Math.max(1, caughtCount));
  }, [phase, completedNotified, caughtCount, onComplete]);

  useEffect(() => {
    return () => {
      if (flashTimerRef.current !== null) {
        window.clearTimeout(flashTimerRef.current);
      }
      stopSpeaking();
    };
  }, []);

  // Keyboard controls (Left / Right / A / D)
  useEffect(() => {
    if (phase !== 'playing') return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'ArrowLeft' || e.key.toLowerCase() === 'a') {
        keysRef.current.left = true;
        basketTargetXRef.current = null;
      } else if (e.key === 'ArrowRight' || e.key.toLowerCase() === 'd') {
        keysRef.current.right = true;
        basketTargetXRef.current = null;
      }
    };
    const onKeyUp = (e: KeyboardEvent) => {
      if (e.key === 'ArrowLeft' || e.key.toLowerCase() === 'a') {
        keysRef.current.left = false;
      } else if (e.key === 'ArrowRight' || e.key.toLowerCase() === 'd') {
        keysRef.current.right = false;
      }
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    return () => {
      keysRef.current = { left: false, right: false };
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  }, [phase]);

  // Real-time arcade loop
  useEffect(() => {
    if (phase !== 'playing' || playableItems.length < 2) return;

    let rafId = 0;
    let lastTime = performance.now();

    const spawnDrop = () => {
      const currentTarget = targetRef.current ?? playableItems[0];
      const existingTargetCount = dropsRef.current.filter(
        (d) => d.item.id === currentTarget.id
      ).length;
      const shouldSpawnTarget =
        existingTargetCount === 0 || Math.random() < 0.45;

      let chosen = currentTarget;
      if (!shouldSpawnTarget) {
        const distractors = playableItems.filter(
          (item) => item.id !== currentTarget.id
        );
        if (distractors.length > 0) {
          chosen = distractors[Math.floor(Math.random() * distractors.length)];
        }
      }

      // Pick a lane well spaced from recently spawned top drops
      const topDrops = dropsRef.current.filter((d) => d.y < 24);
      let baseX = 16 + Math.random() * 68;
      for (let tries = 0; tries < 6; tries += 1) {
        const candidate = 14 + Math.random() * 72;
        if (topDrops.every((d) => Math.abs(d.baseX - candidate) > 19)) {
          baseX = candidate;
          break;
        }
      }

      const difficultyBoost = Math.min(8, caughtRef.current * 0.85);
      const baseSpeed = (preschoolAssist ? 14 : 18) + difficultyBoost;
      const uid = nextUidRef.current++;

      dropsRef.current.push({
        uid,
        item: chosen,
        isTarget: chosen.id === currentTarget.id,
        baseX,
        x: baseX,
        y: -8,
        speed: baseSpeed + Math.random() * 4.5,
        swayAmp: 2.2 + Math.random() * 2.4,
        swayPhase: Math.random() * Math.PI * 2,
        canopyColor: CANOPY_COLORS[uid % CANOPY_COLORS.length],
      });
    };

    const tick = (now: number) => {
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
      lastTime = now;
      elapsedRef.current += dt;

      // Move basket smoothly via keyboard or tap target
      const moveSpeed = 78; // % per sec
      if (keysRef.current.left) {
        basketXRef.current = Math.max(10, basketXRef.current - moveSpeed * dt);
      }
      if (keysRef.current.right) {
        basketXRef.current = Math.min(90, basketXRef.current + moveSpeed * dt);
      }
      if (basketTargetXRef.current !== null && !pointerActiveRef.current) {
        const diff = basketTargetXRef.current - basketXRef.current;
        if (Math.abs(diff) < 1) {
          basketXRef.current = basketTargetXRef.current;
          basketTargetXRef.current = null;
        } else {
          basketXRef.current += diff * Math.min(1, dt * 14);
        }
      }

      // Spawn new parachutes steadily
      const spawnInterval = Math.max(
        1.05,
        (preschoolAssist ? 1.85 : 1.55) - caughtRef.current * 0.05
      );
      spawnAccumRef.current += dt;
      if (spawnAccumRef.current >= spawnInterval && dropsRef.current.length < 5) {
        spawnAccumRef.current = 0;
        spawnDrop();
      }

      // Update falling drops & test basket collisions
      const currentTarget = targetRef.current;
      const survivors: FallingDrop[] = [];
      let gameEnded = false;

      for (const drop of dropsRef.current) {
        const nextY = drop.y + drop.speed * dt;
        const nextX = Math.max(
          9,
          Math.min(
            91,
            drop.baseX +
              Math.sin(elapsedRef.current * 2.1 + drop.swayPhase) * drop.swayAmp
          )
        );

        const inCatchY =
          nextY >= CATCH_ZONE_Y_MIN && nextY <= CATCH_ZONE_Y_MAX;
        const inCatchX =
          Math.abs(nextX - basketXRef.current) <= BASKET_HALF_WIDTH_PCT + 5;

        if (inCatchY && inCatchX) {
          const isMatch = Boolean(
            currentTarget && drop.item.id === currentTarget.id
          );
          if (isMatch) {
            playSuccessChime();
            triggerFlash('good');
            const nextCombo = comboRef.current + 1;
            comboRef.current = nextCombo;
            setCombo(nextCombo);
            setBestCombo((b) => Math.max(b, nextCombo));

            const points = 10 + (nextCombo - 1) * 5;
            setScore((s) => s + points);
            addPop(nextX, 74, `+${points}`, 'good');

            const nextCaught = caughtRef.current + 1;
            caughtRef.current = nextCaught;
            setCaughtCount(nextCaught);

            if (nextCaught >= TARGET_GOAL) {
              gameEnded = true;
              break;
            } else {
              // Pick next target & clear remaining drops gently so next round feels fresh
              const nextTarget = pickNextTarget(currentTarget?.id);
              // Keep existing drops updated against new target
              for (const other of survivors) {
                other.isTarget = Boolean(
                  nextTarget && other.item.id === nextTarget.id
                );
              }
            }
          } else {
            playGentleTryAgain();
            triggerFlash('bad');
            comboRef.current = 0;
            setCombo(0);
            addPop(nextX, 74, drop.item.term, 'bad');
            speakText({
              text: drop.item.term,
              locale: learningLocale,
              accent,
              rate: audioSpeed,
              audioUrl: drop.item.audioUrl,
              voiceProfile,
            });
            const nextHearts = Math.max(0, heartsRef.current - 1);
            heartsRef.current = nextHearts;
            setHearts(nextHearts);
            if (nextHearts <= 0) {
              gameEnded = true;
              break;
            }
          }
          continue;
        }

        if (nextY > 104) {
          // Missed off bottom
          continue;
        }

        survivors.push({
          ...drop,
          x: nextX,
          y: nextY,
          isTarget: Boolean(
            targetRef.current && drop.item.id === targetRef.current.id
          ),
        });
      }

      dropsRef.current = gameEnded ? [] : survivors;
      setDrops([...dropsRef.current]);
      setBasketX(basketXRef.current);

      if (gameEnded) {
        setPhase('over');
        return;
      }

      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, [
    phase,
    playableItems,
    preschoolAssist,
    pickNextTarget,
    triggerFlash,
    addPop,
    learningLocale,
    accent,
    audioSpeed,
    voiceProfile,
  ]);

  const steerFromClientX = (clientX: number, immediate: boolean) => {
    const arena = arenaRef.current;
    if (!arena) return;
    const rect = arena.getBoundingClientRect();
    const pct = Math.max(
      10,
      Math.min(90, ((clientX - rect.left) / Math.max(1, rect.width)) * 100)
    );
    if (immediate) {
      basketXRef.current = pct;
      basketTargetXRef.current = null;
      setBasketX(pct);
    } else {
      basketTargetXRef.current = pct;
    }
  };

  const handleArenaPointerDown = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (phase !== 'playing') return;
    pointerActiveRef.current = true;
    e.currentTarget.setPointerCapture?.(e.pointerId);
    steerFromClientX(e.clientX, false);
  };

  const handleArenaPointerMove = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (!pointerActiveRef.current || phase !== 'playing') return;
    steerFromClientX(e.clientX, true);
  };

  const handleArenaPointerUp = () => {
    pointerActiveRef.current = false;
  };

  const handleRestart = () => {
    stopSpeaking();
    dropsRef.current = [];
    heartsRef.current = MAX_HEARTS;
    caughtRef.current = 0;
    comboRef.current = 0;
    spawnAccumRef.current = 0.9;
    basketXRef.current = 50;
    basketTargetXRef.current = null;
    setDrops([]);
    setHearts(MAX_HEARTS);
    setCaughtCount(0);
    setScore(0);
    setCombo(0);
    setBestCombo(0);
    setBasketX(50);
    setBasketFlash(null);
    setPops([]);
    setCompletedNotified(false);
    pickNextTarget();
    setPhase('playing');
  };

  if (playableItems.length < 2) {
    return (
      <div className="rounded-2xl border border-hairline surface-base p-6 text-center text-sm text-subtle">
        {t.needMoreWords}
      </div>
    );
  }

  if (phase === 'over') {
    const won = caughtCount >= TARGET_GOAL;
    return (
      <div className="rounded-2xl border border-hairline glass p-6 text-center space-y-4 my-auto">
        <div className="inline-flex items-center justify-center w-12 h-12 rounded-2xl bg-accent-soft text-accent">
          <Trophy className="w-6 h-6" aria-hidden="true" />
        </div>
        <div className="space-y-1">
          <h3 className="text-lg font-bold text-strong">
            {won
              ? t.catchOverTitle
              : isVi
                ? 'Hết lượt rồi — thử lại nhé!'
                : 'Out of hearts — try again!'}
          </h3>
          <p className="text-sm text-muted">{t.catchOverBody}</p>
        </div>
        <div className="grid grid-cols-3 gap-3 max-w-md mx-auto">
          <div className="rounded-xl border border-hairline surface-base p-3">
            <p className="text-[11px] font-semibold text-subtle">{t.score}</p>
            <p className="text-xl font-bold text-strong tabular-nums">{score}</p>
          </div>
          <div className="rounded-xl border border-hairline surface-base p-3">
            <p className="text-[11px] font-semibold text-subtle">
              {t.catchCaught}
            </p>
            <p className="text-xl font-bold text-strong tabular-nums">
              {caughtCount}/{TARGET_GOAL}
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

  return (
    <div className="flex flex-col gap-2.5 sm:gap-3 h-full min-h-0">
      {/* Compact Arcade Target & Stats HUD */}
      <div className="shrink-0 rounded-2xl border border-hairline glass px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2.5 min-w-0">
          <button
            type="button"
            onClick={() => speakTarget(targetItem)}
            aria-label={t.listen}
            className="inline-flex items-center justify-center w-9 h-9 rounded-xl btn-accent shrink-0 cursor-pointer"
          >
            <Volume2 className="w-4 h-4" aria-hidden="true" />
          </button>
          <div className="min-w-0">
            <p className="text-[11px] font-semibold text-subtle leading-none">
              {isVi ? 'Hứng từ:' : 'Catch:'}
            </p>
            <p className="text-base sm:text-lg font-bold text-strong leading-tight truncate">
              {targetItem?.term}
              {targetItem?.translation && (
                <span className="text-xs font-normal text-muted ml-1.5">
                  ({targetItem.translation})
                </span>
              )}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2.5 text-xs font-semibold tabular-nums">
          {/* Hearts */}
          <div
            className="inline-flex items-center gap-0.5"
            aria-label={`${hearts}/${MAX_HEARTS}`}
          >
            {Array.from({ length: MAX_HEARTS }).map((_, idx) => (
              <Heart
                key={idx}
                className={`w-4 h-4 transition-opacity ${
                  idx < hearts
                    ? 'text-danger fill-current opacity-100'
                    : 'text-subtle opacity-25'
                }`}
                aria-hidden="true"
              />
            ))}
          </div>

          <span className="text-strong">
            {caughtCount}/{TARGET_GOAL}
          </span>

          {combo > 1 && (
            <span className="inline-flex items-center gap-0.5 text-warning">
              <Flame className="w-3.5 h-3.5" aria-hidden="true" />
              ×{combo}
            </span>
          )}

          <button
            type="button"
            onClick={() => setShowLabels((v) => !v)}
            className="inline-flex items-center gap-1 px-2 py-1 rounded-lg border border-hairline surface-base text-muted hover:text-strong cursor-pointer"
            title={showLabels ? (isVi ? 'Ẩn chữ' : 'Hide labels') : (isVi ? 'Hiện chữ' : 'Show labels')}
          >
            {showLabels ? (
              <EyeOff className="w-3.5 h-3.5" aria-hidden="true" />
            ) : (
              <Eye className="w-3.5 h-3.5" aria-hidden="true" />
            )}
          </button>

          <button
            type="button"
            onClick={() =>
              setPhase((p) => (p === 'playing' ? 'paused' : 'playing'))
            }
            className="inline-flex items-center justify-center w-7 h-7 rounded-lg border border-hairline surface-base text-muted hover:text-strong cursor-pointer"
            aria-label={phase === 'paused' ? (isVi ? 'Tiếp tục' : 'Resume') : (isVi ? 'Tạm dừng' : 'Pause')}
          >
            {phase === 'paused' ? (
              <Play className="w-3.5 h-3.5" aria-hidden="true" />
            ) : (
              <Pause className="w-3.5 h-3.5" aria-hidden="true" />
            )}
          </button>
        </div>
      </div>

      {/* Playable Arcade Sky Arena */}
      <div
        ref={arenaRef}
        onPointerDown={handleArenaPointerDown}
        onPointerMove={handleArenaPointerMove}
        onPointerUp={handleArenaPointerUp}
        onPointerCancel={handleArenaPointerUp}
        className="relative flex-1 min-h-[300px] rounded-2xl border border-hairline overflow-hidden select-none touch-none cursor-ew-resize"
        style={{
          background:
            'linear-gradient(180deg, rgba(14,165,233,0.14) 0%, rgba(99,102,241,0.06) 65%, rgba(16,185,129,0.14) 100%)',
        }}
      >
        {/* Subtle vertical track lines */}
        <div
          className="absolute inset-0 pointer-events-none opacity-25"
          style={{
            backgroundImage:
              'linear-gradient(to right, var(--hairline) 1px, transparent 1px)',
            backgroundSize: '20% 100%',
          }}
          aria-hidden="true"
        />

        {/* Falling Parachute Capsules */}
        {drops.map((drop) => (
          <div
            key={drop.uid}
            className="absolute -translate-x-1/2 -translate-y-1/2 pointer-events-none flex flex-col items-center"
            style={{
              left: `${drop.x}%`,
              top: `${drop.y}%`,
            }}
          >
            {/* Parachute canopy SVG */}
            <svg
              width="48"
              height="22"
              viewBox="0 0 48 22"
              className="shrink-0 -mb-1"
              aria-hidden="true"
            >
              <path
                d="M4 18 C4 4, 44 4, 44 18 Z"
                fill={drop.canopyColor}
                fillOpacity="0.88"
              />
              <line
                x1="8"
                y1="18"
                x2="20"
                y2="22"
                stroke="currentColor"
                strokeOpacity="0.35"
                strokeWidth="1.2"
              />
              <line
                x1="40"
                y1="18"
                x2="28"
                y2="22"
                stroke="currentColor"
                strokeOpacity="0.35"
                strokeWidth="1.2"
              />
            </svg>
            <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-2xl border border-hairline surface-base-strong shadow-soft p-1.5 flex flex-col items-center justify-center gap-0.5">
              <div className="w-11 h-11 sm:w-12 sm:h-12 rounded-xl overflow-hidden surface-muted shrink-0">
                <AssetImage
                  assetRef={drop.item.assetRef}
                  altOverride={drop.item.term}
                  className="w-full h-full object-contain p-0.5"
                />
              </div>
              {showLabels && (
                <span className="text-[10px] sm:text-[11px] font-bold text-strong leading-none truncate max-w-full">
                  {drop.item.term}
                </span>
              )}
            </div>
          </div>
        ))}

        {/* Score / Miss Floating Pops */}
        {pops.map((pop) => (
          <div
            key={pop.id}
            className={`absolute -translate-x-1/2 pointer-events-none text-sm font-extrabold drop-shadow-sm transition-transform ${
              pop.tone === 'good' ? 'text-success' : 'text-warning'
            }`}
            style={{ left: `${pop.x}%`, top: `${pop.y}%` }}
          >
            {pop.text}
          </div>
        ))}

        {/* Catcher Basket along bottom rail */}
        <div
          className="absolute bottom-3 -translate-x-1/2 pointer-events-none transition-colors"
          style={{
            left: `${basketX}%`,
            width: `${BASKET_HALF_WIDTH_PCT * 2}%`,
            minWidth: '88px',
            maxWidth: '148px',
          }}
        >
          <div
            className={`h-11 sm:h-12 rounded-2xl border-2 flex items-center justify-center gap-1.5 shadow-soft ${
              basketFlash === 'good'
                ? 'border-success bg-success-soft text-success'
                : basketFlash === 'bad'
                  ? 'border-warning bg-warning-soft text-warning'
                  : 'border-accent bg-accent-soft text-accent'
            }`}
          >
            <Sparkles className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span className="text-xs font-bold text-strong truncate px-1">
              {targetItem?.term}
            </span>
          </div>
        </div>

        {/* Pause Curtain */}
        {phase === 'paused' && (
          <div className="absolute inset-0 bg-[var(--app-bg)]/80 flex flex-col items-center justify-center gap-3 z-20">
            <p className="text-base font-bold text-strong">
              {isVi ? 'Đang tạm dừng' : 'Paused'}
            </p>
            <Button
              type="button"
              variant="primary"
              size="md"
              onClick={() => setPhase('playing')}
              icon={<Play className="w-4 h-4" aria-hidden="true" />}
            >
              {isVi ? 'Tiếp tục chơi' : 'Resume'}
            </Button>
          </div>
        )}
      </div>

      <p className="shrink-0 text-center text-[11px] text-subtle">
        {isVi
          ? 'Kéo ngón tay / chuột hoặc dùng phím mũi tên ← → để di chuyển giỏ hứng đúng từ.'
          : 'Drag anywhere or press ← → arrow keys to steer the basket and catch the target word.'}
      </p>
    </div>
  );
}
