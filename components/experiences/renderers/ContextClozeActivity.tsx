'use client';

import { useEffect, useMemo, useState } from 'react';
import {
  BookOpenCheck,
  CheckCircle2,
  Eye,
  EyeOff,
  RotateCcw,
  Sparkles,
  Trophy,
  Volume2,
  XCircle,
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

interface ClozeRound {
  item: MemoryPairItem;
  beforeBlank: string;
  afterBlank: string;
  fullSentence: string;
  translationHint?: string;
  options: MemoryPairItem[];
}

function escapeRegExp(str: string): string {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function buildClozeRounds(
  items: MemoryPairItem[],
  learningLocale: string,
  roundSeed: number
): ClozeRound[] {
  if (items.length < 2) return [];
  let seed = roundSeed * 53 + 19;
  const nextInt = (max: number) => {
    seed = (seed * 9301 + 49297) % 233280;
    return seed % max;
  };

  const shuffled = [...items];
  for (let i = shuffled.length - 1; i > 0; i -= 1) {
    const j = nextInt(i + 1);
    const tmp = shuffled[i];
    shuffled[i] = shuffled[j];
    shuffled[j] = tmp;
  }

  return shuffled.slice(0, Math.min(6, shuffled.length)).map((item, idx) => {
    const cleanTerm = item.term.trim();
    const rawExample = item.example?.trim() || '';
    const matcher = new RegExp(`(${escapeRegExp(cleanTerm)})`, 'i');

    let beforeBlank = '';
    let afterBlank = '';
    let fullSentence = '';
    let translationHint = item.exampleTranslation || item.translation;

    if (rawExample && matcher.test(rawExample)) {
      const match = rawExample.match(matcher);
      const start = match?.index ?? 0;
      const len = match?.[0]?.length ?? cleanTerm.length;
      beforeBlank = rawExample.slice(0, start);
      afterBlank = rawExample.slice(start + len);
      fullSentence = rawExample;
    } else if (learningLocale.startsWith('vi')) {
      beforeBlank = idx % 2 === 0 ? 'Bé nhìn thấy ' : 'Hôm nay mình học từ ';
      afterBlank = ' rất vui.';
      fullSentence = `${beforeBlank}${cleanTerm}${afterBlank}`;
      translationHint = item.translation;
    } else {
      beforeBlank = idx % 2 === 0 ? 'Look at the ' : 'I can see a ';
      afterBlank = ' right here.';
      fullSentence = `${beforeBlank}${cleanTerm}${afterBlank}`;
      translationHint = item.translation;
    }

    const distractors = items
      .filter((other) => other.id !== item.id)
      .sort((a, b) => {
        const ha = (a.term.charCodeAt(0) + seed + idx) % 17;
        const hb = (b.term.charCodeAt(0) + seed + idx) % 17;
        return ha - hb;
      })
      .slice(0, 3);

    const options = [item, ...distractors];
    for (let i = options.length - 1; i > 0; i -= 1) {
      const j = nextInt(i + 1);
      const tmp = options[i];
      options[i] = options[j];
      options[j] = tmp;
    }

    return {
      item,
      beforeBlank,
      afterBlank,
      fullSentence,
      translationHint,
      options,
    };
  });
}

interface ContextClozeActivityProps {
  items: MemoryPairItem[];
  messages: UiMessages;
  learningLocale: string;
  isVi: boolean;
  audioSpeed?: number;
  voiceProfile?: VoiceProfile | null;
  accent?: string;
  onComplete?: (sentencesSolved: number) => void;
}

export function ContextClozeActivity({
  items,
  messages,
  learningLocale,
  isVi,
  audioSpeed = 0.9,
  voiceProfile = null,
  accent,
  onComplete,
}: ContextClozeActivityProps) {
  const t = messages.games;
  const [roundSeed, setRoundSeed] = useState(1);
  const [roundIndex, setRoundIndex] = useState(0);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [showHint, setShowHint] = useState(false);
  const [correctCount, setCorrectCount] = useState(0);
  const [completedNotified, setCompletedNotified] = useState(false);

  const rounds = useMemo(
    () => buildClozeRounds(items, learningLocale, roundSeed),
    [items, learningLocale, roundSeed]
  );

  const current = rounds[roundIndex];
  const isGameOver = rounds.length > 0 && roundIndex >= rounds.length;
  const isAnswered = selectedId !== null;
  const isCorrect = Boolean(current && selectedId === current.item.id);

  useEffect(() => {
    if (!current || isGameOver) return;
    speakText({
      text: current.fullSentence,
      locale: learningLocale,
      accent,
      rate: audioSpeed,
      voiceProfile,
    });
  }, [current, isGameOver, learningLocale, accent, audioSpeed, voiceProfile]);

  useEffect(() => {
    if (!isGameOver || completedNotified) return;
    setCompletedNotified(true);
    playCelebrationFanfare();
    onComplete?.(Math.max(1, correctCount));
  }, [isGameOver, completedNotified, correctCount, onComplete]);

  useEffect(() => () => stopSpeaking(), []);

  const handleSelect = (option: MemoryPairItem) => {
    if (!current || isAnswered) return;
    setSelectedId(option.id);
    if (option.id === current.item.id) {
      playSuccessChime();
      setCorrectCount((c) => c + 1);
    } else {
      playGentleTryAgain();
    }
    speakText({
      text: current.fullSentence,
      locale: learningLocale,
      accent,
      rate: audioSpeed,
      voiceProfile,
    });
  };

  const handleNext = () => {
    setSelectedId(null);
    setShowHint(false);
    setRoundIndex((idx) => idx + 1);
  };

  const handleRestart = () => {
    stopSpeaking();
    setRoundSeed((seed) => seed + 1);
    setRoundIndex(0);
    setSelectedId(null);
    setShowHint(false);
    setCorrectCount(0);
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
          <h3 className="text-lg font-bold text-strong">{t.clozeOverTitle}</h3>
          <p className="text-sm text-muted">{t.clozeOverBody}</p>
        </div>
        <div className="max-w-xs mx-auto rounded-xl border border-hairline surface-base p-3">
          <p className="text-[11px] font-semibold text-subtle">
            {t.correctAnswers}
          </p>
          <p className="text-xl font-bold text-strong tabular-nums">
            {correctCount}/{rounds.length}
          </p>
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
            <BookOpenCheck className="w-5 h-5 text-accent" aria-hidden="true" />
            {t.clozeTitle}
          </h3>
          <p className="text-sm text-muted">{t.clozePrompt}</p>
        </div>
        <div className="flex items-center gap-3 text-xs font-semibold text-muted tabular-nums">
          <span>
            {roundIndex + 1}/{rounds.length}
          </span>
          <span className="text-strong">
            {t.correctAnswers}: {correctCount}
          </span>
        </div>
      </div>

      {/* Sentence stage */}
      <div className="rounded-2xl border border-hairline glass p-5 sm:p-6 space-y-4">
        <p className="text-lg sm:text-xl font-semibold text-strong leading-relaxed text-center">
          <span>{current.beforeBlank}</span>
          <span
            className={`inline-block align-baseline mx-1 px-3 py-0.5 rounded-lg border-2 font-bold min-w-[5.5rem] text-center ${
              isAnswered
                ? isCorrect
                  ? 'border-success bg-success-soft text-success'
                  : 'border-warning bg-warning-soft text-strong'
                : 'border-accent bg-accent-soft text-accent'
            }`}
          >
            {isAnswered ? current.item.term : '______'}
          </span>
          <span>{current.afterBlank}</span>
        </p>

        <div className="flex flex-wrap items-center justify-center gap-2">
          <Button
            type="button"
            variant="secondary"
            size="sm"
            onClick={() =>
              speakText({
                text: current.fullSentence,
                locale: learningLocale,
                accent,
                rate: audioSpeed,
                voiceProfile,
              })
            }
            icon={<Volume2 className="w-3.5 h-3.5" aria-hidden="true" />}
          >
            {t.listen}
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => setShowHint((prev) => !prev)}
            icon={
              showHint ? (
                <EyeOff className="w-3.5 h-3.5" aria-hidden="true" />
              ) : (
                <Eye className="w-3.5 h-3.5" aria-hidden="true" />
              )
            }
          >
            {showHint ? t.dictationHideHint : t.dictationShowHint}
          </Button>
        </div>

        {(showHint || isAnswered) && (
          <div className="pt-3 border-t border-hairline flex items-center justify-center gap-3">
            <div className="w-14 h-14 rounded-xl overflow-hidden surface-muted border border-hairline shrink-0">
              <AssetImage
                assetRef={current.item.assetRef}
                altOverride={current.item.term}
                className="w-full h-full object-contain p-1"
              />
            </div>
            {current.translationHint && (
              <p className="text-xs sm:text-sm text-muted max-w-md">
                {current.translationHint}
              </p>
            )}
          </div>
        )}
      </div>

      {/* 4 Option buttons */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
        {current.options.map((option) => {
          const picked = selectedId === option.id;
          const isRightOption = option.id === current.item.id;
          return (
            <button
              key={option.id}
              type="button"
              disabled={isAnswered}
              onClick={() => handleSelect(option)}
              className={`min-h-[48px] px-4 py-3 rounded-xl border text-left flex items-center justify-between gap-2 transition-colors ${
                isAnswered && isRightOption
                  ? 'border-success bg-success-soft text-strong'
                  : isAnswered && picked && !isRightOption
                    ? 'border-warning bg-warning-soft text-strong'
                    : 'border-hairline surface-base text-strong hover:border-accent hover:bg-accent-soft cursor-pointer'
              }`}
            >
              <div className="min-w-0">
                <p className="text-sm font-bold truncate">{option.term}</p>
                {isAnswered && option.translation && (
                  <p className="text-xs text-muted truncate">
                    {option.translation}
                  </p>
                )}
              </div>
              {isAnswered && isRightOption && (
                <CheckCircle2
                  className="w-4 h-4 text-success shrink-0"
                  aria-hidden="true"
                />
              )}
              {isAnswered && picked && !isRightOption && (
                <XCircle
                  className="w-4 h-4 text-warning shrink-0"
                  aria-hidden="true"
                />
              )}
            </button>
          );
        })}
      </div>

      {isAnswered && (
        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
          <p
            className={`text-sm font-semibold inline-flex items-center gap-1.5 ${
              isCorrect ? 'text-success' : 'text-warning'
            }`}
          >
            {isCorrect ? (
              <>
                <Sparkles className="w-4 h-4" aria-hidden="true" />
                {t.clozeCorrect}
              </>
            ) : (
              <>
                {isVi
                  ? `Đáp án đúng là "${current.item.term}".`
                  : `The right word is "${current.item.term}".`}
              </>
            )}
          </p>
          <Button type="button" variant="primary" size="md" onClick={handleNext}>
            {t.dictationNext}
          </Button>
        </div>
      )}
    </div>
  );
}
