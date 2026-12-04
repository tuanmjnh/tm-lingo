'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import {
  CheckCircle2,
  Eraser,
  Headphones,
  Pencil,
  Sparkles,
  Volume2,
} from 'lucide-react';
import type { LearnerProfile } from '@/packages/contracts/types';
import { speakText, stopSpeaking } from '@/lib/audio/speechPlayer';
import {
  playCelebrationFanfare,
  playGentleTryAgain,
  playSuccessChime,
} from '@/lib/audio/soundEffects';
import { recordLearnerActivity } from '@/lib/learnerRewards';
import { Button } from '@/components/tm-ui/Button';

interface PhonicsTracingStudioProps {
  learner: LearnerProfile;
  onActivityCompleted?: () => void;
}

interface PhonicsCard {
  letter: string;
  pair: string;
  phoneme: string;
  word: string;
  meaningVi: string;
  spokenPhrase: string;
}

const PHONICS_DECK: PhonicsCard[] = [
  { letter: 'A', pair: 'A a', phoneme: '/æ/', word: 'Apple', meaningVi: 'Quả táo', spokenPhrase: 'A, a, apple' },
  { letter: 'B', pair: 'B b', phoneme: '/b/', word: 'Banana', meaningVi: 'Quả chuối', spokenPhrase: 'B, b, banana' },
  { letter: 'C', pair: 'C c', phoneme: '/k/', word: 'Cat', meaningVi: 'Con mèo', spokenPhrase: 'C, c, cat' },
  { letter: 'D', pair: 'D d', phoneme: '/d/', word: 'Dog', meaningVi: 'Con chó', spokenPhrase: 'D, d, dog' },
  { letter: 'F', pair: 'F f', phoneme: '/f/', word: 'Fish', meaningVi: 'Con cá', spokenPhrase: 'F, f, fish' },
  { letter: 'G', pair: 'G g', phoneme: '/g/', word: 'Grape', meaningVi: 'Quả nho', spokenPhrase: 'G, g, grape' },
  { letter: 'M', pair: 'M m', phoneme: '/m/', word: 'Milk', meaningVi: 'Sữa tươi', spokenPhrase: 'M, m, milk' },
  { letter: 'O', pair: 'O o', phoneme: '/ɒ/', word: 'Orange', meaningVi: 'Quả cam', spokenPhrase: 'O, o, orange' },
  { letter: 'P', pair: 'P p', phoneme: '/p/', word: 'Park', meaningVi: 'Công viên', spokenPhrase: 'P, p, park' },
  { letter: 'S', pair: 'S s', phoneme: '/s/', word: 'Sun', meaningVi: 'Mặt trời', spokenPhrase: 'S, s, sun' },
  { letter: 'T', pair: 'T t', phoneme: '/t/', word: 'Tree', meaningVi: 'Cái cây', spokenPhrase: 'T, t, tree' },
  { letter: 'W', pair: 'W w', phoneme: '/w/', word: 'Water', meaningVi: 'Nước uống', spokenPhrase: 'W, w, water' },
];

const INK_COLORS = [
  { id: 'sky', hex: '#0284c7', labelVi: 'Xanh trời', labelEn: 'Sky' },
  { id: 'emerald', hex: '#059669', labelVi: 'Xanh lá', labelEn: 'Green' },
  { id: 'amber', hex: '#d97706', labelVi: 'Cam vàng', labelEn: 'Amber' },
  { id: 'rose', hex: '#e11d48', labelVi: 'Đỏ dâu', labelEn: 'Berry' },
];

export function PhonicsTracingStudio({
  learner,
  onActivityCompleted,
}: PhonicsTracingStudioProps) {
  const isVi = learner.preferences.interfaceLocale === 'vi';
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [inkHex, setInkHex] = useState(INK_COLORS[0].hex);
  const [strokeCount, setStrokeCount] = useState(0);
  const [completedLetters, setCompletedLetters] = useState<string[]>([]);
  const [feedback, setFeedback] = useState<{
    ok: boolean;
    message: string;
  } | null>(null);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const drawingRef = useRef(false);
  const lastPointRef = useRef<{ x: number; y: number } | null>(null);

  const card = PHONICS_DECK[selectedIndex] ?? PHONICS_DECK[0];

  const drawGuide = useCallback((ctx: CanvasRenderingContext2D, w: number, h: number, pairText: string) => {
    ctx.clearRect(0, 0, w, h);

    // Subtle primary notebook guide lines
    ctx.save();
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.35)';
    ctx.lineWidth = 1.5;
    ctx.setLineDash([6, 6]);
    [h * 0.25, h * 0.5, h * 0.78].forEach((y) => {
      ctx.beginPath();
      ctx.moveTo(20, y);
      ctx.lineTo(w - 20, y);
      ctx.stroke();
    });
    ctx.restore();

    // Faint dashed letter template
    ctx.save();
    ctx.font = `700 ${Math.round(h * 0.56)}px "Plus Jakarta Sans", system-ui, sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = 'rgba(148, 163, 184, 0.16)';
    ctx.fillText(pairText, w / 2, h * 0.53);
    ctx.strokeStyle = 'rgba(100, 116, 139, 0.45)';
    ctx.lineWidth = 2.5;
    ctx.setLineDash([7, 7]);
    ctx.strokeText(pairText, w / 2, h * 0.53);
    ctx.restore();
  }, []);

  const resetCanvas = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    drawGuide(ctx, canvas.width, canvas.height, card.pair);
    setStrokeCount(0);
    setFeedback(null);
  }, [card.pair, drawGuide]);

  useEffect(() => {
    resetCanvas();
  }, [resetCanvas]);

  const getCanvasPoint = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return { x: 0, y: 0 };
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / Math.max(1, rect.width);
    const scaleY = canvas.height / Math.max(1, rect.height);
    return {
      x: (e.clientX - rect.left) * scaleX,
      y: (e.clientY - rect.top) * scaleY,
    };
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    drawingRef.current = true;
    const pt = getCanvasPoint(e);
    lastPointRef.current = pt;
    const ctx = canvasRef.current?.getContext('2d');
    if (ctx) {
      ctx.fillStyle = inkHex;
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, 7, 0, Math.PI * 2);
      ctx.fill();
    }
    setStrokeCount((c) => c + 1);
    setFeedback(null);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!drawingRef.current) return;
    const pt = getCanvasPoint(e);
    const prev = lastPointRef.current;
    const ctx = canvasRef.current?.getContext('2d');
    if (ctx && prev) {
      ctx.save();
      ctx.strokeStyle = inkHex;
      ctx.lineWidth = 14;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.beginPath();
      ctx.moveTo(prev.x, prev.y);
      ctx.lineTo(pt.x, pt.y);
      ctx.stroke();
      ctx.restore();
    }
    lastPointRef.current = pt;
  };

  const handlePointerUp = () => {
    drawingRef.current = false;
    lastPointRef.current = null;
  };

  const playPhonicsAudio = (slow = false) => {
    stopSpeaking();
    speakText({
      text: card.spokenPhrase,
      locale: 'en',
      rate: slow ? 0.72 : 0.9,
    });
  };

  const handleCheckTrace = () => {
    if (strokeCount < 2) {
      playGentleTryAgain();
      setFeedback({
        ok: false,
        message: isVi
          ? `Bé hãy dùng tay hoặc chuột tô theo nét chữ “${card.pair}” trước nhé!`
          : `Trace over “${card.pair}” with your finger or mouse first!`,
      });
      return;
    }

    const alreadyDone = completedLetters.includes(card.letter);
    if (!alreadyDone) {
      setCompletedLetters((prev) => [...prev, card.letter]);
      recordLearnerActivity(learner.id, {
        kind: 'practice',
        sourceId: `phonics-${card.letter}`,
        wordsCount: 1,
      });
      onActivityCompleted?.();
    }

    if (completedLetters.length + (alreadyDone ? 0 : 1) >= 3 && !alreadyDone) {
      playCelebrationFanfare();
    } else {
      playSuccessChime();
    }
    playPhonicsAudio(false);

    setFeedback({
      ok: true,
      message: isVi
        ? `Rất khéo tay! Bé đã luyện xong chữ ${card.pair} — ${card.word} (${card.meaningVi}).`
        : `Awesome tracing! You practiced ${card.pair} for ${card.word}.`,
    });
  };

  return (
    <section
      aria-label={isVi ? 'Phonics & Tập viết chữ' : 'Phonics & Letter Tracing'}
      className="surface-card rounded-2xl p-5 sm:p-6 space-y-5"
    >
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 pb-4 border-b border-hairline">
        <div className="space-y-1">
          <p className="text-xs text-subtle tabular-nums">
            {isVi ? 'Ngữ âm & Tập tô nét cho 3–8 tuổi' : 'Phonics & Tracing · Ages 3–8'} ·{' '}
            {completedLetters.length}/{PHONICS_DECK.length}{' '}
            {isVi ? 'chữ đã luyện' : 'letters practiced'}
          </p>
          <h2 className="text-lg sm:text-xl font-bold text-strong tracking-tight">
            {isVi ? 'Phòng tập Phonics & Viết chữ cái' : 'Phonics & Letter Tracing Studio'}
          </h2>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            variant="secondary"
            size="md"
            icon={<Volume2 className="w-4 h-4" />}
            onClick={() => playPhonicsAudio(false)}
          >
            {isVi ? 'Nghe âm chuẩn' : 'Hear phonics'}
          </Button>
          <Button
            variant="ghost"
            size="md"
            icon={<Headphones className="w-4 h-4" />}
            onClick={() => playPhonicsAudio(true)}
          >
            {isVi ? 'Đọc chậm 0.75x' : 'Slow 0.75x'}
          </Button>
        </div>
      </div>

      {/* Letter Selector Bar */}
      <div className="flex flex-wrap items-center gap-1.5">
        {PHONICS_DECK.map((item, idx) => {
          const active = idx === selectedIndex;
          const done = completedLetters.includes(item.letter);
          return (
            <button
              key={item.letter}
              type="button"
              onClick={() => {
                setSelectedIndex(idx);
                speakText({ text: item.spokenPhrase, locale: 'en', rate: 0.9 });
              }}
              className={`w-10 h-10 rounded-xl border text-sm font-bold transition-colors cursor-pointer relative ${
                active
                  ? 'border-accent bg-accent-soft text-accent'
                  : done
                    ? 'border-success bg-success-soft text-success'
                    : 'border-hairline surface-muted text-strong hover:border-hairline-strong'
              }`}
            >
              {item.letter}
            </button>
          );
        })}
      </div>

      {/* Two-zone Educational Sandbox: Tracing Canvas + Phonics Deck */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        <div className="lg:col-span-8 space-y-3">
          <div className="rounded-2xl border border-hairline surface-base overflow-hidden">
            <canvas
              ref={canvasRef}
              width={640}
              height={260}
              onPointerDown={handlePointerDown}
              onPointerMove={handlePointerMove}
              onPointerUp={handlePointerUp}
              onPointerCancel={handlePointerUp}
              className="w-full h-[220px] sm:h-[260px] touch-none cursor-crosshair block"
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <span className="text-xs text-subtle inline-flex items-center gap-1">
                <Pencil className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{isVi ? 'Màu bút:' : 'Ink:'}</span>
              </span>
              {INK_COLORS.map((c) => (
                <button
                  key={c.id}
                  type="button"
                  aria-label={isVi ? c.labelVi : c.labelEn}
                  onClick={() => setInkHex(c.hex)}
                  className={`w-7 h-7 rounded-full border-2 transition-transform cursor-pointer ${
                    inkHex === c.hex ? 'scale-110 border-strong' : 'border-transparent'
                  }`}
                  style={{ backgroundColor: c.hex }}
                />
              ))}
            </div>

            <div className="flex items-center gap-2">
              <Button
                variant="secondary"
                size="md"
                icon={<Eraser className="w-4 h-4" />}
                onClick={resetCanvas}
              >
                {isVi ? 'Xóa bảng' : 'Clear'}
              </Button>
              <Button
                variant="primary"
                size="md"
                icon={<CheckCircle2 className="w-4 h-4" />}
                onClick={handleCheckTrace}
              >
                {isVi ? 'Hoàn thành nét chữ' : 'Check tracing'}
              </Button>
            </div>
          </div>

          {feedback && (
            <p
              className={`text-xs font-semibold flex items-center gap-1.5 ${
                feedback.ok ? 'text-success' : 'text-warning'
              }`}
            >
              <Sparkles className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>{feedback.message}</span>
            </p>
          )}
        </div>

        {/* Right Concept Card */}
        <div className="lg:col-span-4 rounded-2xl border border-hairline surface-muted p-5 flex flex-col justify-between gap-4">
          <div className="space-y-3">
            <p className="text-xs text-subtle">
              {isVi ? 'Thẻ âm vị đang tập' : 'Active Phonics Card'}
            </p>
            <div className="flex items-baseline gap-3">
              <span className="text-5xl font-bold text-strong tracking-tight">
                {card.pair}
              </span>
              <span className="text-lg font-mono text-accent">{card.phoneme}</span>
            </div>
            <div className="pt-3 border-t border-hairline space-y-1">
              <p className="text-xl font-bold text-strong">{card.word}</p>
              <p className="text-sm text-muted">{card.meaningVi}</p>
            </div>
          </div>

          <Button
            variant="secondary"
            size="md"
            block
            onClick={() =>
              setSelectedIndex((prev) => (prev + 1) % PHONICS_DECK.length)
            }
          >
            {isVi ? 'Chữ cái tiếp theo →' : 'Next letter →'}
          </Button>
        </div>
      </div>
    </section>
  );
}
