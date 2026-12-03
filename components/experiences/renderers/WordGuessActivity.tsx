'use client';

import { useEffect, useMemo, useState } from 'react';
import { Puzzle, RotateCcw, Sparkles, Trophy, Volume2 } from 'lucide-react';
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

const MAX_WRONG = 6;
const ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('');

function letterKey(char: string): string {
  return char.toUpperCase();
}

function seededShuffle<T>(list: T[], seed: number): T[] {
  const copy = [...list];
  let s = seed + 23;
  for (let i = copy.length - 1; i > 0; i -= 1) {
    s = (s * 9301 + 49297) % 233280;
    const j = s % (i + 1);
    const tmp = copy[i];
    copy[i] = copy[j];
    copy[j] = tmp;
  }
  return copy;
}

/**
 * Hangman-style game: the picture and its meaning are shown, the learner taps
 * letters to reveal the word before running out of guesses.
 */
interface WordGuessActivityProps {
  items: MemoryPairItem[];
  messages: UiMessages;
  learningLocale: string;
  audioSpeed?: number;
  voiceProfile?: VoiceProfile | null;
  accent?: string;
  onComplete?: (wordsSolved: number) => void;
}

export function WordGuessActivity({
  items,
  messages,
  learningLocale,
  audioSpeed = 0.9,
  voiceProfile = null,
  accent,
  onComplete,
}: WordGuessActivityProps) {
  const t = messages.games;
  const [roundSeed, setRoundSeed] = useState(1);

  const playableItems = useMemo(
    () =>
      seededShuffle(
        items.filter(
          (item) => Array.from(item.term.replace(/\s/g, '')).length >= 2
        ),
        roundSeed
      ).slice(0, 6),
    [items, roundSeed]
  );
  const [wordIndex, setWordIndex] = useState(0);
  const [guessed, setGuessed] = useState<string[]>([]);
  const [wrongCount, setWrongCount] = useState(0);
  const [solvedCount, setSolvedCount] = useState(0);
  const [missedCount, setMissedCount] = useState(0);
  const [completedNotified, setCompletedNotified] = useState(false);

  const currentItem = playableItems[wordIndex];

  const letters = useMemo(() => {
    if (!currentItem) return [] as string[];
    return Array.from(currentItem.term).map((char) => letterKey(char));
  }, [currentItem]);

  const uniqueLetters = useMemo(
    () => Array.from(new Set(letters.filter((char) => /[^\s]/.test(char)))),
    [letters]
  );

  const alphabet = useMemo(() => {
    const extras = uniqueLetters.filter(
      (char) => !ALPHABET.includes(char) && char !== '-'
    );
    return [...ALPHABET, ...extras];
  }, [uniqueLetters]);

  const revealed = letters.map(
    (char) => /[^\p{L}]/u.test(char) || guessed.includes(char)
  );
  const isWordComplete = letters.length > 0 && revealed.every(Boolean);
  const isOutOfGuesses = wrongCount >= MAX_WRONG;
  const isRoundOver = isWordComplete || isOutOfGuesses;
  const isGameOver = playableItems.length > 0 && wordIndex >= playableItems.length;

  useEffect(() => {
    if (!currentItem) return;
    speakText({
      text: currentItem.term,
      locale: learningLocale,
      accent,
      rate: audioSpeed,
      audioUrl: currentItem.audioUrl,
      voiceProfile,
    });
  }, [currentItem, learningLocale, accent, audioSpeed, voiceProfile]);

  useEffect(() => {
    if (!isWordComplete) return;
    playSuccessChime();
    setSolvedCount((value) => value + 1);
    const timer = window.setTimeout(() => {
      setWordIndex((index) => index + 1);
    }, 1100);
    return () => window.clearTimeout(timer);
  }, [isWordComplete]);

  useEffect(() => {
    if (!isOutOfGuesses) return;
    playGentleTryAgain();
    setMissedCount((value) => value + 1);
    const timer = window.setTimeout(() => {
      setWordIndex((index) => index + 1);
    }, 1600);
    return () => window.clearTimeout(timer);
  }, [isOutOfGuesses]);

  useEffect(() => {
    if (!isGameOver || completedNotified) return;
    setCompletedNotified(true);
    playCelebrationFanfare();
    onComplete?.(Math.max(1, solvedCount));
  }, [isGameOver, completedNotified, solvedCount, onComplete]);

  useEffect(() => () => stopSpeaking(), []);

  const handleLetter = (letter: string) => {
    if (!currentItem || isRoundOver) return;
    if (guessed.includes(letter)) return;
    setGuessed((value) => [...value, letter]);
    if (!letters.includes(letter)) {
      playGentleTryAgain();
      setWrongCount((value) => value + 1);
    }
  };

  const handleRestart = () => {
    stopSpeaking();
    setRoundSeed((seed) => seed + 1);
    setWordIndex(0);
    setGuessed([]);
    setWrongCount(0);
    setSolvedCount(0);
    setMissedCount(0);
    setCompletedNotified(false);
  };

  if (playableItems.length === 0) {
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
          <h3 className="text-lg font-bold text-strong">{t.guessOverTitle}</h3>
          <p className="text-sm text-muted">{t.guessOverBody}</p>
        </div>
        <div className="grid grid-cols-2 gap-3 max-w-sm mx-auto">
          <div className="rounded-xl border border-hairline surface-base p-3">
            <p className="text-[11px] font-semibold text-subtle">
              {t.guessSolved}
            </p>
            <p className="text-xl font-bold text-strong tabular-nums">
              {solvedCount}/{playableItems.length}
            </p>
          </div>
          <div className="rounded-xl border border-hairline surface-base p-3">
            <p className="text-[11px] font-semibold text-subtle">
              {t.guessMissed}
            </p>
            <p className="text-xl font-bold text-strong tabular-nums">
              {missedCount}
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

  if (!currentItem) return null;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="space-y-1">
          <h3 className="text-lg font-bold text-strong inline-flex items-center gap-2">
            <Puzzle className="w-5 h-5 text-accent" aria-hidden="true" />
            {t.guessTitle}
          </h3>
          <p className="text-sm text-muted">{t.guessPrompt}</p>
        </div>
        <div className="flex items-center gap-3 text-xs font-semibold text-muted tabular-nums">
          <span>
            {wordIndex + 1}/{playableItems.length}
          </span>
          <span
            className={wrongCount >= MAX_WRONG - 1 ? 'text-warning' : 'text-subtle'}
          >
            {t.guessLives}: {Math.max(0, MAX_WRONG - wrongCount)}
          </span>
        </div>
      </div>

      <div className="rounded-2xl border border-hairline glass p-4 flex flex-wrap items-center gap-4">
        <div className="w-20 h-20 rounded-xl overflow-hidden surface-muted border border-hairline shrink-0">
          <AssetImage
            assetRef={currentItem.assetRef}
            altOverride={currentItem.term}
            className="w-full h-full object-contain p-1"
          />
        </div>
        <div className="flex-1 min-w-0 space-y-1">
          {currentItem.translation && (
            <p className="text-sm font-semibold text-strong">
              {t.spellHint}: {currentItem.translation}
            </p>
          )}
          <button
            type="button"
            onClick={() =>
              speakText({
                text: currentItem.term,
                locale: learningLocale,
                accent,
                rate: audioSpeed,
                audioUrl: currentItem.audioUrl,
                voiceProfile,
              })
            }
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-accent cursor-pointer"
          >
            <Volume2 className="w-3.5 h-3.5" aria-hidden="true" />
            {t.listen}
          </button>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-center gap-2">
        {letters.map((letter, index) =>
          letter.trim() === '' ? (
            <span key={`gap-${index}`} className="w-3" aria-hidden="true" />
          ) : (
            <span
              key={`${letter}-${index}`}
              className={`inline-flex items-center justify-center min-w-[2.25rem] h-11 px-1 rounded-xl border-2 text-lg font-bold tabular-nums ${
                revealed[index]
                  ? isOutOfGuesses
                    ? 'border-warning bg-warning-soft text-strong'
                    : 'border-success bg-success-soft text-strong'
                  : 'border-hairline surface-base text-transparent'
              }`}
            >
              {revealed[index] ? letter : '•'}
            </span>
          )
        )}
      </div>

      {isWordComplete && (
        <p className="text-center text-sm font-semibold text-success inline-flex items-center gap-1.5 w-full justify-center">
          <Sparkles className="w-4 h-4" aria-hidden="true" />
          {t.guessCorrect}
        </p>
      )}
      {isOutOfGuesses && (
        <p className="text-center text-sm font-semibold text-warning">
          {t.guessWrong}: <span className="font-bold">{currentItem.term}</span>
        </p>
      )}

      <div className="grid grid-cols-6 sm:grid-cols-9 gap-1.5 sm:gap-2">
        {alphabet.map((letter) => {
          const used = guessed.includes(letter);
          const isHit = used && letters.includes(letter);
          return (
            <button
              key={letter}
              type="button"
              onClick={() => handleLetter(letter)}
              disabled={used || isRoundOver}
              aria-label={letter}
              className={`min-h-[44px] sm:min-h-[40px] rounded-lg border text-sm font-bold uppercase transition-colors ${
                isHit
                  ? 'border-success bg-success-soft text-success'
                  : used
                    ? 'border-hairline surface-muted text-subtle line-through'
                    : 'border-hairline surface-base text-strong hover:border-accent hover:bg-accent-soft cursor-pointer'
              }`}
            >
              {letter}
            </button>
          );
        })}
      </div>

      <div className="flex justify-center">
        <button
          type="button"
          onClick={handleRestart}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-hairline surface-base text-xs font-semibold text-muted hover:bg-surface cursor-pointer"
        >
          <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
          <span>{t.playAgain}</span>
        </button>
      </div>
      <p className="sr-only" aria-live="polite">
        {solvedCount} {t.guessSolved}
      </p>
    </div>
  );
}
