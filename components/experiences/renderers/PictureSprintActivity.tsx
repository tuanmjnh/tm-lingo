'use client';

import { useEffect, useMemo, useState } from 'react';
import { RotateCcw, Sparkles, Timer, Trophy, Volume2 } from 'lucide-react';
import type { VoiceProfile } from '@/packages/contracts/types';
import type { UiMessages } from '@/lib/i18n/messages';
import { AssetImage } from '@/components/tm-ui/AssetImage';
import { speakText, stopSpeaking } from '@/lib/audio/speechPlayer';
import {
  playCelebrationFanfare,
  playGentleTryAgain,
  playSuccessChime,
} from '@/lib/audio/soundEffects';
import type { MemoryPairItem } from '@/components/experiences/renderers/MemoryMatchActivity';

const ROUND_SECONDS = 45;
const QUESTION_COUNT = 24;

function mulberry32(seed: number): () => number {
  let a = seed;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function shuffle<T>(list: T[], random: () => number): T[] {
  const copy = [...list];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(random() * (i + 1));
    const tmp = copy[i];
    copy[i] = copy[j];
    copy[j] = tmp;
  }
  return copy;
}

interface SprintQuestion {
  prompt: MemoryPairItem;
  choices: MemoryPairItem[];
}

function buildQuestions(
  items: MemoryPairItem[],
  seed: number,
  count: number
): SprintQuestion[] {
  const random = mulberry32(seed);
  const questions: SprintQuestion[] = [];
  if (items.length === 0) return questions;
  const maxDistractors = Math.min(3, Math.max(0, items.length - 1));
  let lastId: string | null = null;
  for (let i = 0; i < count; i += 1) {
    const candidates =
      items.length > 1 ? items.filter((item) => item.id !== lastId) : items;
    const prompt = candidates[Math.floor(random() * candidates.length)];
    lastId = prompt.id;
    const distractors = shuffle(
      items.filter((item) => item.id !== prompt.id),
      random
    ).slice(0, maxDistractors);
    questions.push({
      prompt,
      choices: shuffle([prompt, ...distractors], random),
    });
  }
  return questions;
}

interface PictureSprintActivityProps {
  items: MemoryPairItem[];
  messages: UiMessages;
  learningLocale: string;
  audioSpeed?: number;
  voiceProfile?: VoiceProfile | null;
  accent?: string;
  onComplete?: (correctAnswers: number) => void;
}

export function PictureSprintActivity({
  items,
  messages,
  learningLocale,
  audioSpeed = 0.9,
  voiceProfile = null,
  accent,
  onComplete,
}: PictureSprintActivityProps) {
  const t = messages.games;
  const playableItems = useMemo(
    () => items.filter((item) => item.assetRef).slice(0, 8),
    [items]
  );

  const [roundSeed, setRoundSeed] = useState(1);
  const [phase, setPhase] = useState<'running' | 'over'>('running');
  const [questionIndex, setQuestionIndex] = useState(0);
  const [timeLeft, setTimeLeft] = useState(ROUND_SECONDS);
  const [score, setScore] = useState(0);
  const [combo, setCombo] = useState(0);
  const [bestCombo, setBestCombo] = useState(0);
  const [correctCount, setCorrectCount] = useState(0);
  const [flash, setFlash] = useState<'correct' | 'wrong' | null>(null);
  const [completedNotified, setCompletedNotified] = useState(false);

  const questions = useMemo(
    () => buildQuestions(playableItems, roundSeed, QUESTION_COUNT),
    [playableItems, roundSeed]
  );
  const question = questions[questionIndex % Math.max(1, questions.length)];

  useEffect(() => {
    if (phase !== 'running') return;
    const timer = window.setInterval(() => {
      setTimeLeft((value) => (value > 0 ? value - 1 : 0));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [phase]);

  useEffect(() => {
    if (phase === 'running' && timeLeft === 0) {
      stopSpeaking();
      setPhase('over');
      playCelebrationFanfare();
    }
  }, [phase, timeLeft]);

  useEffect(() => {
    if (phase !== 'over' || completedNotified) return;
    setCompletedNotified(true);
    onComplete?.(correctCount);
  }, [phase, completedNotified, correctCount, onComplete]);

  useEffect(() => {
    if (!question || phase !== 'running') return;
    speakText({
      text: question.prompt.term,
      locale: learningLocale,
      accent,
      rate: audioSpeed,
      audioUrl: question.prompt.audioUrl,
      voiceProfile,
    });
  }, [question, phase, learningLocale, accent, audioSpeed, voiceProfile]);

  useEffect(() => {
    if (!flash) return;
    const timer = window.setTimeout(() => {
      setFlash(null);
      if (flash === 'correct') {
        setQuestionIndex((index) => index + 1);
      }
    }, 550);
    return () => window.clearTimeout(timer);
  }, [flash]);

  useEffect(() => () => stopSpeaking(), []);

  const handlePick = (choice: MemoryPairItem) => {
    if (!question || phase !== 'running' || flash) return;
    if (choice.id === question.prompt.id) {
      playSuccessChime();
      setFlash('correct');
      setScore((value) => value + 10 + combo * 2);
      setCombo((value) => {
        const next = value + 1;
        setBestCombo((best) => Math.max(best, next));
        return next;
      });
      setCorrectCount((value) => value + 1);
    } else {
      playGentleTryAgain();
      setFlash('wrong');
      setCombo(0);
      speakText({
        text: question.prompt.term,
        locale: learningLocale,
        accent,
        rate: audioSpeed,
        audioUrl: question.prompt.audioUrl,
        voiceProfile,
      });
    }
  };

  const handleRestart = () => {
    setRoundSeed((seed) => seed + 1);
    setPhase('running');
    setQuestionIndex(0);
    setTimeLeft(ROUND_SECONDS);
    setScore(0);
    setCombo(0);
    setBestCombo(0);
    setCorrectCount(0);
    setFlash(null);
    setCompletedNotified(false);
  };

  if (playableItems.length < 3) {
    return (
      <div className="rounded-2xl border border-hairline surface-base p-6 text-center text-sm text-subtle">
        {t.needMoreWords}
      </div>
    );
  }

  if (phase === 'over') {
    return (
      <div className="rounded-2xl border border-hairline glass p-6 text-center space-y-4">
        <div className="inline-flex items-center justify-center w-12 h-12 rounded-2xl bg-accent-soft text-accent">
          <Trophy className="w-6 h-6" aria-hidden="true" />
        </div>
        <div className="space-y-1">
          <h3 className="text-lg font-bold text-strong">{t.sprintOverTitle}</h3>
          <p className="text-sm text-muted">{t.sprintOverBody}</p>
        </div>
        <div className="grid grid-cols-3 gap-3 max-w-sm mx-auto">
          <div className="rounded-xl border border-hairline surface-base p-3">
            <p className="text-[11px] font-semibold text-subtle">{t.score}</p>
            <p className="text-xl font-bold text-strong tabular-nums">{score}</p>
          </div>
          <div className="rounded-xl border border-hairline surface-base p-3">
            <p className="text-[11px] font-semibold text-subtle">
              {t.correctAnswers}
            </p>
            <p className="text-xl font-bold text-strong tabular-nums">
              {correctCount}
            </p>
          </div>
          <div className="rounded-xl border border-hairline surface-base p-3">
            <p className="text-[11px] font-semibold text-subtle">{t.combo}</p>
            <p className="text-xl font-bold text-strong tabular-nums">
              {bestCombo}
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={handleRestart}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-xl btn-accent text-sm font-semibold cursor-pointer"
        >
          <RotateCcw className="w-4 h-4" aria-hidden="true" />
          <span>{t.playAgain}</span>
        </button>
      </div>
    );
  }

  if (!question) return null;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="space-y-1">
          <h3 className="text-lg font-bold text-strong">{t.sprintTitle}</h3>
          <p className="text-sm text-muted">{t.sprintPrompt}</p>
        </div>
        <div className="flex items-center gap-3 text-xs font-semibold text-muted tabular-nums">
          <span
            className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border ${
              timeLeft <= 10
                ? 'border-warning bg-warning-soft text-warning'
                : 'border-hairline surface-base'
            }`}
            role="timer"
            aria-label={`${t.timeLeft}: ${timeLeft}`}
          >
            <Timer className="w-3.5 h-3.5" aria-hidden="true" />
            {timeLeft}s
          </span>
          <span>
            {t.score}: {score}
          </span>
          <span className="text-accent">
            {t.combo}: {combo}×
          </span>
        </div>
      </div>

      <div className="h-1.5 rounded-full track-inactive overflow-hidden">
        <div
          className="h-full rounded-full bg-accent-solid transition-[width] duration-1000 ease-linear"
          style={{ width: `${(timeLeft / ROUND_SECONDS) * 100}%` }}
        />
      </div>

      <div className="rounded-2xl border border-hairline glass p-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() =>
              speakText({
                text: question.prompt.term,
                locale: learningLocale,
                accent,
                rate: audioSpeed,
                audioUrl: question.prompt.audioUrl,
                voiceProfile,
              })
            }
            aria-label={t.listen}
            className="inline-flex items-center justify-center w-11 h-11 rounded-xl btn-accent cursor-pointer"
          >
            <Volume2 className="w-5 h-5" aria-hidden="true" />
          </button>
          <div>
            <p className="text-sm font-semibold text-strong">{t.listen}</p>
            {question.prompt.translation && (
              <p className="text-xs text-subtle">{question.prompt.translation}</p>
            )}
          </div>
        </div>
        {flash === 'correct' && (
          <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-success">
            <Sparkles className="w-4 h-4" aria-hidden="true" />
            {messages.player.greatJob}
          </span>
        )}
        {flash === 'wrong' && (
          <span className="text-sm font-semibold text-warning">
            {messages.player.tryAgain}
          </span>
        )}
      </div>

      <div className="grid grid-cols-2 gap-3 max-w-lg mx-auto">
        {question.choices.map((choice) => (
          <button
            key={choice.id}
            type="button"
            onClick={() => handlePick(choice)}
            disabled={flash !== null}
            className={`group rounded-2xl border glass p-2 transition-all cursor-pointer text-left ${
              flash === 'correct' && choice.id === question.prompt.id
                ? 'border-success bg-success-soft'
                : 'border-hairline hover:border-accent'
            }`}
          >
            <div className="aspect-[4/3] max-h-[156px] w-full rounded-xl overflow-hidden glass-subtle">
              <AssetImage
                assetRef={choice.assetRef}
                altOverride={choice.term}
                className="w-full h-full object-cover group-hover:scale-[1.02] transition-transform"
              />
            </div>
          </button>
        ))}
      </div>

      <p className="text-center text-xs text-subtle tabular-nums">
        {t.timeLeft}: {timeLeft}s · {t.score}: {score}
      </p>
    </div>
  );
}
