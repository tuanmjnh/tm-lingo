'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  FileSearch,
  RotateCcw,
  Sparkles,
  Trophy,
  Volume2,
} from 'lucide-react';
import type { VoiceProfile } from '@/packages/contracts/types';
import type { UiMessages } from '@/lib/i18n/messages';
import { Button } from '@/components/tm-ui/Button';
import { speakText, stopSpeaking } from '@/lib/audio/speechPlayer';
import {
  playCelebrationFanfare,
  playGentleTryAgain,
  playSuccessChime,
} from '@/lib/audio/soundEffects';
import type { MemoryPairItem } from '@/components/experiences/renderers/MemoryMatchActivity';

interface MistakeToken {
  text: string;
  isError: boolean;
}

interface MistakeRound {
  item: MemoryPairItem;
  tokens: MistakeToken[];
  errorIndex: number;
  wrongWord: string;
  correctWord: string;
  choices: string[];
  correctSentence: string;
  reasonVi: string;
  reasonEn: string;
  translationHint?: string;
}

function mutateSpelling(word: string, seed: number): string {
  const clean = word.trim();
  const chars = Array.from(clean);
  if (chars.length <= 2) return `${clean}${chars[chars.length - 1] ?? 'a'}`;

  // Swap two interior adjacent characters if they differ
  const pivot = 1 + (seed % Math.max(1, chars.length - 2));
  if (chars[pivot] && chars[pivot + 1] && chars[pivot] !== chars[pivot + 1]) {
    const swapped = [...chars];
    const tmp = swapped[pivot];
    swapped[pivot] = swapped[pivot + 1];
    swapped[pivot + 1] = tmp;
    return swapped.join('');
  }
  // Otherwise duplicate a middle letter
  return `${chars.slice(0, pivot).join('')}${chars[pivot]}${chars[pivot]}${chars
    .slice(pivot + 1)
    .join('')}`;
}

function buildMistakeRounds(
  items: MemoryPairItem[],
  learningLocale: string,
  roundSeed: number
): MistakeRound[] {
  if (items.length < 2) return [];
  let seed = roundSeed * 83 + 29;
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
    const rawExample = item.example?.trim();
    const baseSentence =
      rawExample && rawExample.toLowerCase().includes(cleanTerm.toLowerCase())
        ? rawExample
        : learningLocale.startsWith('vi')
          ? `Hôm nay chúng ta cùng học về ${cleanTerm} trong lớp.`
          : `Today we are learning about the ${cleanTerm} in class.`;

    const rawWords = baseSentence.split(/\s+/).filter(Boolean);
    const termLower = cleanTerm.split(/\s+/)[0].toLowerCase();
    let targetIdx = rawWords.findIndex((w) =>
      w.toLowerCase().replace(/[^a-zA-ZÀ-ỹ0-9]/g, '').includes(termLower)
    );
    if (targetIdx < 0) targetIdx = Math.min(rawWords.length - 1, 2);

    const originalToken = rawWords[targetIdx];
    const leadPunct = originalToken.match(/^[^\p{L}\p{N}]+/u)?.[0] ?? '';
    const trailPunct = originalToken.match(/[^\p{L}\p{N}]+$/u)?.[0] ?? '';
    const coreWord = originalToken.slice(
      leadPunct.length,
      originalToken.length - trailPunct.length
    );

    const otherItem = items[(idx + 1) % items.length] ?? items[0];
    const useContextSwap = idx % 2 === 1 && otherItem.id !== item.id && !otherItem.term.includes(' ');

    const wrongCore = useContextSwap
      ? otherItem.term.trim()
      : mutateSpelling(coreWord, seed + idx);

    const wrongToken = `${leadPunct}${wrongCore}${trailPunct}`;
    const tokens: MistakeToken[] = rawWords.map((w, i) => ({
      text: i === targetIdx ? wrongToken : w,
      isError: i === targetIdx,
    }));

    const decoy1 = mutateSpelling(coreWord, seed + idx + 7);
    const decoy2 =
      otherItem.id !== item.id && otherItem.term.trim() !== wrongCore
        ? otherItem.term.trim()
        : `${coreWord}s`;

    const uniqueSet = new Set<string>(
      [coreWord, decoy1, decoy2].filter((c) => c && c !== wrongCore)
    );
    const fallbacks = [
      `${coreWord}s`,
      `${coreWord}e`,
      `${coreWord}${coreWord.slice(-1) || 'a'}`,
      ...items.map((it) => it.term.trim()),
    ];
    for (const candidate of fallbacks) {
      if (uniqueSet.size >= 3) break;
      if (candidate && candidate !== wrongCore && !uniqueSet.has(candidate)) {
        uniqueSet.add(candidate);
      }
    }
    const uniqueChoices = Array.from(uniqueSet).slice(0, 3);

    // Shuffle choices deterministically
    for (let i = uniqueChoices.length - 1; i > 0; i -= 1) {
      const j = nextInt(i + 1);
      const tmp = uniqueChoices[i];
      uniqueChoices[i] = uniqueChoices[j];
      uniqueChoices[j] = tmp;
    }

    return {
      item,
      tokens,
      errorIndex: targetIdx,
      wrongWord: wrongCore,
      correctWord: coreWord,
      choices: uniqueChoices,
      correctSentence: baseSentence,
      reasonVi: useContextSwap
        ? `Sai nghĩa theo ngữ cảnh: phải dùng "${coreWord}" thay vì "${wrongCore}".`
        : `Lỗi chính tả: viết đúng phải là "${coreWord}".`,
      reasonEn: useContextSwap
        ? `Wrong word in context: "${coreWord}" fits this sentence instead of "${wrongCore}".`
        : `Spelling mistake: the correct spelling is "${coreWord}".`,
      translationHint: item.exampleTranslation || item.translation,
    };
  });
}

interface SpotMistakeActivityProps {
  items: MemoryPairItem[];
  messages: UiMessages;
  learningLocale: string;
  isVi: boolean;
  audioSpeed?: number;
  voiceProfile?: VoiceProfile | null;
  accent?: string;
  onComplete?: (sentencesFixed: number) => void;
}

export function SpotMistakeActivity({
  items,
  messages,
  learningLocale,
  isVi,
  audioSpeed = 0.95,
  voiceProfile = null,
  accent,
  onComplete,
}: SpotMistakeActivityProps) {
  const t = messages.games;
  const [roundSeed, setRoundSeed] = useState(1);
  const [roundIndex, setRoundIndex] = useState(0);
  const [spottedError, setSpottedError] = useState(false);
  const [wrongTapIdx, setWrongTapIdx] = useState<number | null>(null);
  const [pickedFix, setPickedFix] = useState<string | null>(null);
  const [solvedCount, setSolvedCount] = useState(0);
  const [completedNotified, setCompletedNotified] = useState(false);

  const rounds = useMemo(
    () => buildMistakeRounds(items, learningLocale, roundSeed),
    [items, learningLocale, roundSeed]
  );

  const current = rounds[roundIndex];
  const isGameOver = rounds.length > 0 && roundIndex >= rounds.length;
  const isFixed = Boolean(current && pickedFix !== null);
  const isFixCorrect = Boolean(current && pickedFix === current.correctWord);

  useEffect(() => {
    if (!isGameOver || completedNotified) return;
    setCompletedNotified(true);
    playCelebrationFanfare();
    onComplete?.(Math.max(1, solvedCount));
  }, [isGameOver, completedNotified, solvedCount, onComplete]);

  const wrongTapTimerRef = useRef<number | null>(null);

  const clearWrongTapTimer = () => {
    if (wrongTapTimerRef.current !== null) {
      window.clearTimeout(wrongTapTimerRef.current);
      wrongTapTimerRef.current = null;
    }
  };

  useEffect(() => {
    return () => {
      clearWrongTapTimer();
      stopSpeaking();
    };
  }, []);

  const handleTokenTap = (idx: number) => {
    if (!current || spottedError || isGameOver) return;
    if (idx === current.errorIndex) {
      clearWrongTapTimer();
      playSuccessChime();
      setSpottedError(true);
      setWrongTapIdx(null);
    } else {
      playGentleTryAgain();
      setWrongTapIdx(idx);
      clearWrongTapTimer();
      wrongTapTimerRef.current = window.setTimeout(() => {
        wrongTapTimerRef.current = null;
        setWrongTapIdx((prev) => (prev === idx ? null : prev));
      }, 650);
    }
  };

  const handlePickFix = (choice: string) => {
    if (!current || isFixed) return;
    setPickedFix(choice);
    if (choice === current.correctWord) {
      playSuccessChime();
      setSolvedCount((c) => c + 1);
    } else {
      playGentleTryAgain();
    }
    speakText({
      text: current.correctSentence,
      locale: learningLocale,
      accent,
      rate: audioSpeed,
      voiceProfile,
    });
  };

  const handleNext = () => {
    clearWrongTapTimer();
    setSpottedError(false);
    setWrongTapIdx(null);
    setPickedFix(null);
    setRoundIndex((idx) => idx + 1);
  };

  const handleRestart = () => {
    clearWrongTapTimer();
    stopSpeaking();
    setRoundSeed((seed) => seed + 1);
    setRoundIndex(0);
    setSpottedError(false);
    setWrongTapIdx(null);
    setPickedFix(null);
    setSolvedCount(0);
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
    const accuracy = Math.round((solvedCount / Math.max(1, rounds.length)) * 100);
    return (
      <div className="rounded-2xl border border-hairline glass p-6 text-center space-y-4">
        <div className="inline-flex items-center justify-center w-12 h-12 rounded-2xl bg-accent-soft text-accent">
          <Trophy className="w-6 h-6" aria-hidden="true" />
        </div>
        <div className="space-y-1">
          <h3 className="text-lg font-bold text-strong">{t.mistakeOverTitle}</h3>
          <p className="text-sm text-muted">{t.mistakeOverBody}</p>
        </div>
        <div className="grid grid-cols-2 gap-3 max-w-sm mx-auto">
          <div className="rounded-xl border border-hairline surface-base p-3">
            <p className="text-[11px] font-semibold text-subtle">
              {t.correctAnswers}
            </p>
            <p className="text-xl font-bold text-strong tabular-nums">
              {solvedCount}/{rounds.length}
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
            <FileSearch className="w-5 h-5 text-accent" aria-hidden="true" />
            {t.mistakeTitle}
          </h3>
          <p className="text-sm text-muted">
            {spottedError ? t.mistakeStepFix : t.mistakePrompt}
          </p>
        </div>
        <div className="flex items-center gap-3 text-xs font-semibold text-muted tabular-nums">
          <span>
            {roundIndex + 1}/{rounds.length}
          </span>
          <span className="text-strong">
            {t.correctAnswers}: {solvedCount}
          </span>
        </div>
      </div>

      {/* Interactive Sentence Editor Stage */}
      <div className="rounded-2xl border border-hairline glass p-5 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-center gap-2">
          {current.tokens.map((token, idx) => {
            const isTarget = idx === current.errorIndex;
            const isWrongTap = wrongTapIdx === idx;
            const displayText =
              isFixed && isTarget ? current.correctWord : token.text;

            return (
              <button
                key={`${roundIndex}-${idx}`}
                type="button"
                disabled={spottedError}
                onClick={() => handleTokenTap(idx)}
                className={`min-h-[42px] px-3 py-1.5 rounded-xl border text-base sm:text-lg font-semibold transition-colors ${
                  isFixed && isTarget
                    ? 'border-success bg-success-soft text-success'
                    : spottedError && isTarget
                      ? 'border-warning bg-warning-soft text-strong line-through'
                      : isWrongTap
                        ? 'border-warning surface-muted text-muted'
                        : 'border-hairline surface-base text-strong hover:border-accent hover:bg-accent-soft cursor-pointer'
                }`}
              >
                {displayText}
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center justify-center gap-3 pt-2 border-t border-hairline text-xs text-muted">
          {current.translationHint && (
            <span>
              {isVi ? 'Ý nghĩa gợi ý:' : 'Meaning clue:'}{' '}
              <strong className="text-strong">{current.translationHint}</strong>
            </span>
          )}
          <Button
            type="button"
            variant="secondary"
            size="sm"
            onClick={() =>
              speakText({
                text: current.correctSentence,
                locale: learningLocale,
                accent,
                rate: audioSpeed,
                voiceProfile,
              })
            }
            icon={<Volume2 className="w-3.5 h-3.5" aria-hidden="true" />}
          >
            {isVi ? 'Nghe câu chuẩn' : 'Hear correct sentence'}
          </Button>
        </div>
      </div>

      {/* Step 2: Pick correction once error word is spotted */}
      {spottedError && !isFixed && (
        <div className="space-y-2.5">
          <p className="text-xs font-semibold text-strong inline-flex items-center gap-1.5">
            <AlertCircle className="w-3.5 h-3.5 text-warning" aria-hidden="true" />
            {isVi
              ? `Đã phát hiện lỗi ở "${current.wrongWord}" — chọn cách sửa đúng:`
              : `Spotted the error in "${current.wrongWord}" — pick the right fix:`}
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            {current.choices.map((choice) => (
              <button
                key={choice}
                type="button"
                onClick={() => handlePickFix(choice)}
                className="min-h-[46px] px-4 py-2.5 rounded-xl border border-hairline surface-base hover:border-accent hover:bg-accent-soft text-sm font-bold text-strong cursor-pointer transition-colors"
              >
                {choice}
              </button>
            ))}
          </div>
        </div>
      )}

      {isFixed && (
        <div className="rounded-xl border border-hairline surface-muted p-4 flex flex-wrap items-center justify-between gap-3">
          <div className="space-y-0.5 min-w-0">
            <p
              className={`text-sm font-semibold inline-flex items-center gap-1.5 ${
                isFixCorrect ? 'text-success' : 'text-warning'
              }`}
            >
              {isFixCorrect ? (
                <>
                  <Sparkles className="w-4 h-4" aria-hidden="true" />
                  {t.mistakeFixed}
                </>
              ) : (
                <>
                  <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
                  {isVi ? 'Đã sửa lại câu chuẩn' : 'Corrected sentence'}
                </>
              )}
            </p>
            <p className="text-xs text-muted">
              {isVi ? current.reasonVi : current.reasonEn}
            </p>
          </div>
          <Button type="button" variant="primary" size="md" onClick={handleNext}>
            {t.dictationNext}
          </Button>
        </div>
      )}
    </div>
  );
}
