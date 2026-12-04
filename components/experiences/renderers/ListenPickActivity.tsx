'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { Ear, RotateCcw, Sparkles, Trophy, Volume2 } from 'lucide-react';
import type { VoiceProfile } from '@/packages/contracts/types';
import type { UiMessages } from '@/lib/i18n/messages';
import { speakText, stopSpeaking } from '@/lib/audio/speechPlayer';
import {
  playCelebrationFanfare,
  playGentleTryAgain,
  playSuccessChime,
} from '@/lib/audio/soundEffects';
import type { MemoryPairItem } from '@/components/experiences/renderers/MemoryMatchActivity';

const QUESTION_COUNT = 10;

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

interface ListenQuestion {
  prompt: MemoryPairItem;
  choices: MemoryPairItem[];
}

function buildQuestions(
  items: MemoryPairItem[],
  seed: number,
  count: number
): ListenQuestion[] {
  const random = mulberry32(seed);
  const questions: ListenQuestion[] = [];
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

interface ListenPickActivityProps {
  items: MemoryPairItem[];
  messages: UiMessages;
  learningLocale: string;
  audioSpeed?: number;
  voiceProfile?: VoiceProfile | null;
  accent?: string;
  onComplete?: (correctAnswers: number) => void;
}

export function ListenPickActivity({
  items,
  messages,
  learningLocale,
  audioSpeed = 0.9,
  voiceProfile = null,
  accent,
  onComplete,
}: ListenPickActivityProps) {
  const t = messages.games;
  const playableItems = useMemo(() => items.slice(0, 8), [items]);

  const [roundSeed, setRoundSeed] = useState(1);
  const [questionIndex, setQuestionIndex] = useState(0);
  const [correctCount, setCorrectCount] = useState(0);
  const [streak, setStreak] = useState(0);
  const [bestStreak, setBestStreak] = useState(0);
  const [lastPickId, setLastPickId] = useState<string | null>(null);
  const [completedNotified, setCompletedNotified] = useState(false);

  const questions = useMemo(
    () => buildQuestions(playableItems, roundSeed, QUESTION_COUNT),
    [playableItems, roundSeed]
  );
  const isOver = questions.length > 0 && questionIndex >= questions.length;
  const question = isOver ? undefined : questions[questionIndex];

  useEffect(() => {
    if (!question) return;
    speakText({
      text: question.prompt.term,
      locale: learningLocale,
      accent,
      rate: audioSpeed,
      audioUrl: question.prompt.audioUrl,
      voiceProfile,
    });
  }, [question, learningLocale, accent, audioSpeed, voiceProfile]);

  useEffect(() => {
    if (!isOver || completedNotified) return;
    setCompletedNotified(true);
    playCelebrationFanfare();
    onComplete?.(Math.max(1, correctCount));
  }, [isOver, completedNotified, correctCount, onComplete]);

  const advanceTimerRef = useRef<number | null>(null);

  const clearAdvanceTimer = () => {
    if (advanceTimerRef.current !== null) {
      window.clearTimeout(advanceTimerRef.current);
      advanceTimerRef.current = null;
    }
  };

  useEffect(() => {
    return () => {
      clearAdvanceTimer();
      stopSpeaking();
    };
  }, []);

  const speakPrompt = () => {
    if (!question) return;
    speakText({
      text: question.prompt.term,
      locale: learningLocale,
      accent,
      rate: audioSpeed,
      audioUrl: question.prompt.audioUrl,
      voiceProfile,
    });
  };

  const handlePick = (choice: MemoryPairItem) => {
    if (!question || lastPickId) return;
    setLastPickId(choice.id);
    if (choice.id === question.prompt.id) {
      playSuccessChime();
      setCorrectCount((value) => value + 1);
      setStreak((value) => {
        const next = value + 1;
        setBestStreak((best) => Math.max(best, next));
        return next;
      });
    } else {
      playGentleTryAgain();
      setStreak(0);
    }
    clearAdvanceTimer();
    advanceTimerRef.current = window.setTimeout(() => {
      advanceTimerRef.current = null;
      setLastPickId(null);
      setQuestionIndex((index) => index + 1);
    }, 850);
  };

  const handleRestart = () => {
    clearAdvanceTimer();
    stopSpeaking();
    setRoundSeed((seed) => seed + 1);
    setQuestionIndex(0);
    setCorrectCount(0);
    setStreak(0);
    setBestStreak(0);
    setLastPickId(null);
    setCompletedNotified(false);
  };

  if (playableItems.length < 3) {
    return (
      <div className="rounded-2xl border border-hairline surface-base p-6 text-center text-sm text-subtle">
        {t.needMoreWords}
      </div>
    );
  }

  if (isOver) {
    return (
      <div className="rounded-2xl border border-hairline glass p-6 text-center space-y-4">
        <div className="inline-flex items-center justify-center w-12 h-12 rounded-2xl bg-accent-soft text-accent">
          <Trophy className="w-6 h-6" aria-hidden="true" />
        </div>
        <div className="space-y-1">
          <h3 className="text-lg font-bold text-strong">{t.listenOverTitle}</h3>
          <p className="text-sm text-muted">{t.listenOverBody}</p>
        </div>
        <div className="grid grid-cols-3 gap-3 max-w-sm mx-auto">
          <div className="rounded-xl border border-hairline surface-base p-3">
            <p className="text-[11px] font-semibold text-subtle">
              {t.correctAnswers}
            </p>
            <p className="text-xl font-bold text-strong tabular-nums">
              {correctCount}/{questions.length}
            </p>
          </div>
          <div className="rounded-xl border border-hairline surface-base p-3">
            <p className="text-[11px] font-semibold text-subtle">{t.combo}</p>
            <p className="text-xl font-bold text-strong tabular-nums">
              {bestStreak}
            </p>
          </div>
          <div className="rounded-xl border border-hairline surface-base p-3">
            <p className="text-[11px] font-semibold text-subtle">{t.score}</p>
            <p className="text-xl font-bold text-strong tabular-nums">
              {correctCount * 10}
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
          <h3 className="text-lg font-bold text-strong inline-flex items-center gap-2">
            <Ear className="w-5 h-5 text-accent" aria-hidden="true" />
            {t.listenTitle}
          </h3>
          <p className="text-sm text-muted">{t.listenPrompt}</p>
        </div>
        <div className="flex items-center gap-3 text-xs font-semibold text-muted tabular-nums">
          <span>
            {questionIndex + 1}/{questions.length}
          </span>
          <span className="text-accent">
            {t.combo}: {streak}×
          </span>
        </div>
      </div>

      <div className="rounded-2xl border border-hairline glass p-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={speakPrompt}
            aria-label={t.listen}
            className="inline-flex items-center justify-center w-11 h-11 rounded-xl btn-accent cursor-pointer"
          >
            <Volume2 className="w-5 h-5" aria-hidden="true" />
          </button>
          <div>
            <p className="text-sm font-semibold text-strong">{t.listen}</p>
            <p className="text-xs text-subtle">
              {lastPickId && question.prompt.translation
                ? question.prompt.translation
                : t.listenPrompt}
            </p>
          </div>
        </div>
        {lastPickId === question.prompt.id && (
          <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-success">
            <Sparkles className="w-4 h-4" aria-hidden="true" />
            {messages.player.greatJob}
          </span>
        )}
        {lastPickId !== null && lastPickId !== question.prompt.id && (
          <span className="text-sm font-semibold text-warning">
            {messages.player.tryAgain}
          </span>
        )}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        {question.choices.map((choice) => {
          const isCorrect = choice.id === question.prompt.id;
          const picked = lastPickId === choice.id;
          return (
            <button
              key={choice.id}
              type="button"
              onClick={() => handlePick(choice)}
              disabled={lastPickId !== null}
              className={`rounded-2xl border p-4 text-left transition-colors cursor-pointer ${
                lastPickId !== null && isCorrect
                  ? 'border-success bg-success-soft'
                  : picked
                    ? 'border-warning bg-warning-soft'
                    : 'border-hairline glass hover:border-accent hover:bg-accent-soft'
              }`}
            >
              <p className="text-base font-bold text-strong">{choice.term}</p>
              {lastPickId !== null && choice.translation && (
                <p className="text-xs text-subtle pt-0.5">{choice.translation}</p>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}
