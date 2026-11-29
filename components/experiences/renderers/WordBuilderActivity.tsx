'use client';

import { useEffect, useMemo, useState } from 'react';
import { Check, Eraser, RotateCcw, Sparkles, Volume2, X } from 'lucide-react';
import type { VoiceProfile } from '@/packages/contracts/types';
import type { UiMessages } from '@/lib/i18n/messages';
import { AssetImage } from '@/components/tm-ui/AssetImage';
import { speakText, stopSpeaking } from '@/lib/audio/speechPlayer';
import {
  playCardFlip,
  playCelebrationFanfare,
  playGentleTryAgain,
  playSuccessChime,
} from '@/lib/audio/soundEffects';
import type { MemoryPairItem } from '@/components/experiences/renderers/MemoryMatchActivity';

const MAX_WORDS = 5;
const MAX_LETTERS = 12;

function lettersOf(term: string): string[] {
  return Array.from(term.toUpperCase()).filter(
    (ch) => ch.trim() !== '' && ch !== '-' && ch !== "'" && ch !== '’'
  );
}

function shuffledIndices(count: number, seed: number): number[] {
  const indices = Array.from({ length: count }, (_, i) => i);
  let s = seed + 31;
  for (let i = indices.length - 1; i > 0; i -= 1) {
    s = (s * 9301 + 49297) % 233280;
    const j = s % (i + 1);
    const tmp = indices[i];
    indices[i] = indices[j];
    indices[j] = tmp;
  }
  return indices;
}

interface WordBuilderActivityProps {
  items: MemoryPairItem[];
  messages: UiMessages;
  learningLocale: string;
  audioSpeed?: number;
  voiceProfile?: VoiceProfile | null;
  accent?: string;
  onComplete?: (wordsSolved: number) => void;
}

type Phase = 'input' | 'correct' | 'wrong' | 'done';

export function WordBuilderActivity({
  items,
  messages,
  learningLocale,
  audioSpeed = 0.9,
  voiceProfile = null,
  accent,
  onComplete,
}: WordBuilderActivityProps) {
  const t = messages.games;

  const words = useMemo(
    () =>
      items
        .filter((item) => {
          const letters = lettersOf(item.term);
          return letters.length >= 2 && letters.length <= MAX_LETTERS;
        })
        .slice(0, MAX_WORDS),
    [items]
  );

  const [roundSeed, setRoundSeed] = useState(1);
  const [wordIndex, setWordIndex] = useState(0);
  const [placed, setPlaced] = useState<number[]>([]);
  const [solved, setSolved] = useState(0);
  const [phase, setPhase] = useState<Phase>('input');
  const [completedNotified, setCompletedNotified] = useState(false);

  const currentWord = words[wordIndex] ?? null;
  const letters = useMemo(
    () => (currentWord ? lettersOf(currentWord.term) : []),
    [currentWord]
  );
  const tileOrder = useMemo(
    () => shuffledIndices(letters.length, roundSeed + wordIndex * 7),
    [letters.length, roundSeed, wordIndex]
  );
  const builtWord = placed.map((index) => letters[index]).join('');
  const targetWord = letters.join('');

  useEffect(() => {
    if (!currentWord || phase === 'done') return;
    speakText({
      text: currentWord.term,
      locale: learningLocale,
      accent,
      rate: audioSpeed,
      audioUrl: currentWord.audioUrl,
      voiceProfile,
    });
    return () => stopSpeaking();
  }, [currentWord, phase, learningLocale, accent, audioSpeed, voiceProfile]);

  useEffect(() => {
    if (phase === 'correct') {
      const timer = window.setTimeout(() => {
        setSolved((count) => count + 1);
        if (wordIndex + 1 >= words.length) {
          setPhase('done');
        } else {
          setWordIndex((index) => index + 1);
          setPlaced([]);
          setPhase('input');
        }
      }, 900);
      return () => window.clearTimeout(timer);
    }
    if (phase === 'wrong') {
      const timer = window.setTimeout(() => {
        setPlaced([]);
        setPhase('input');
      }, 850);
      return () => window.clearTimeout(timer);
    }
  }, [phase, wordIndex, words.length]);

  useEffect(() => {
    if (phase !== 'done' || completedNotified) return;
    setCompletedNotified(true);
    playCelebrationFanfare();
    onComplete?.(solved);
  }, [phase, completedNotified, solved, onComplete]);

  const handleTileTap = (letterIndex: number) => {
    if (phase !== 'input' || placed.includes(letterIndex)) return;
    playCardFlip();
    const next = [...placed, letterIndex];
    setPlaced(next);
    if (next.length === letters.length) {
      if (next.map((index) => letters[index]).join('') === targetWord) {
        playSuccessChime();
        setPhase('correct');
      } else {
        playGentleTryAgain();
        setPhase('wrong');
      }
    }
  };

  const handleSlotTap = (position: number) => {
    if (phase !== 'input') return;
    setPlaced((prev) => prev.filter((_, index) => index !== position));
  };

  const handleRestart = () => {
    setRoundSeed((seed) => seed + 1);
    setWordIndex(0);
    setPlaced([]);
    setSolved(0);
    setPhase('input');
    setCompletedNotified(false);
  };

  if (words.length < 2) {
    return (
      <div className="rounded-2xl border border-hairline surface-base p-6 text-center text-sm text-subtle">
        {t.needMoreWords}
      </div>
    );
  }

  if (phase === 'done') {
    return (
      <div className="rounded-2xl border border-success bg-success-soft p-6 text-center space-y-4">
        <div className="inline-flex items-center justify-center w-12 h-12 rounded-2xl surface-base border border-hairline text-success">
          <Sparkles className="w-6 h-6" aria-hidden="true" />
        </div>
        <div className="space-y-1">
          <h3 className="text-lg font-bold text-strong">{t.greatRound}</h3>
          <p className="text-sm text-muted tabular-nums">
            {t.wordsDone}: {solved}/{words.length}
          </p>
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

  if (!currentWord) return null;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="space-y-1">
          <h3 className="text-lg font-bold text-strong">{t.spellTitle}</h3>
          <p className="text-sm text-muted">{messages.games.spellPrompt}</p>
        </div>
        <div className="flex items-center gap-4 text-xs font-semibold text-muted tabular-nums">
          <span>
            {t.wordsDone}: {solved}/{words.length}
          </span>
          <button
            type="button"
            onClick={handleRestart}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-hairline surface-base text-muted hover:bg-surface cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
            <span>{t.playAgain}</span>
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-5 items-start">
        <div className="rounded-2xl border border-hairline glass p-4 space-y-3">
          <div className="aspect-square rounded-xl overflow-hidden surface-muted border border-hairline">
            <AssetImage
              assetRef={currentWord.assetRef}
              altOverride={currentWord.term}
              className="w-full h-full object-contain p-2"
            />
          </div>
          <button
            type="button"
            onClick={() =>
              speakText({
                text: currentWord.term,
                locale: learningLocale,
                accent,
                rate: audioSpeed,
                audioUrl: currentWord.audioUrl,
                voiceProfile,
              })
            }
            className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl btn-accent text-sm font-semibold cursor-pointer"
          >
            <Volume2 className="w-4 h-4" aria-hidden="true" />
            <span>{t.listen}</span>
          </button>
          {currentWord.translation && (
            <p className="text-sm text-muted text-center">
              {t.spellHint}:{' '}
              <span className="font-semibold text-strong">
                {currentWord.translation}
              </span>
            </p>
          )}
        </div>

        <div className="space-y-4">
          <div
            className="flex flex-wrap gap-2"
            role="group"
            aria-label={messages.games.spellPrompt}
          >
            {letters.map((_, position) => {
              const letterIndex = placed[position];
              const letter =
                letterIndex === undefined ? '' : letters[letterIndex];
              return (
                <button
                  key={`slot-${position}`}
                  type="button"
                  onClick={() => handleSlotTap(position)}
                  disabled={letter === '' || phase !== 'input'}
                  aria-label={`${position + 1}: ${letter || '—'}`}
                  className={`w-10 h-12 sm:w-11 sm:h-13 rounded-xl border-2 text-xl font-bold tabular-nums flex items-center justify-center transition-colors ${
                    phase === 'correct'
                      ? 'border-success bg-success-soft text-strong'
                      : phase === 'wrong'
                        ? 'border-danger bg-danger-soft text-strong'
                        : letter
                          ? 'border-accent surface-base text-strong cursor-pointer'
                          : 'border-hairline surface-muted text-subtle'
                  }`}
                >
                  {letter}
                </button>
              );
            })}
            {phase === 'correct' && (
              <span className="inline-flex items-center gap-1 px-2 text-sm font-semibold text-success">
                <Check className="w-4 h-4" aria-hidden="true" />
                {t.spellCorrect}
              </span>
            )}
            {phase === 'wrong' && (
              <span className="inline-flex items-center gap-1 px-2 text-sm font-semibold text-danger">
                <X className="w-4 h-4" aria-hidden="true" />
                {t.spellWrong}
              </span>
            )}
          </div>

          <div className="grid grid-cols-5 sm:grid-cols-6 gap-2">
            {tileOrder.map((letterIndex) => {
              const used = placed.includes(letterIndex);
              return (
                <button
                  key={`tile-${letterIndex}`}
                  type="button"
                  disabled={used || phase !== 'input'}
                  onClick={() => handleTileTap(letterIndex)}
                  className={`h-11 rounded-xl border text-lg font-bold transition-colors ${
                    used
                      ? 'border-hairline surface-muted text-subtle opacity-40'
                      : 'border-hairline surface-base text-strong hover:border-accent hover:bg-accent-soft cursor-pointer'
                  }`}
                >
                  {letters[letterIndex]}
                </button>
              );
            })}
          </div>

          <div className="flex items-center justify-between">
            <p className="text-xs text-subtle tabular-nums">
              {builtWord.length}/{targetWord.length}
            </p>
            <button
              type="button"
              onClick={() => setPlaced([])}
              disabled={placed.length === 0 || phase !== 'input'}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-hairline surface-base text-xs font-semibold text-muted hover:bg-surface disabled:opacity-40 cursor-pointer disabled:cursor-default"
            >
              <Eraser className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{t.clear}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
