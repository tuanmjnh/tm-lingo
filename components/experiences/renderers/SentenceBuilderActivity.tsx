'use client';

import { useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  Check,
  Clock,
  Eraser,
  Lightbulb,
  RotateCcw,
  Sparkles,
  Volume2,
  X,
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

const MAX_ROUNDS = 6;

interface SentenceChallenge {
  id: string;
  sentence: string;
  tokens: string[];
  translation?: string;
  term: string;
  assetRef: string;
  audioUrl?: string;
}

function tokenizeSentence(sentence: string): string[] {
  return sentence
    .trim()
    .split(/\s+/)
    .map((tok) => tok.trim())
    .filter(Boolean);
}

function buildFallbackSentence(
  term: string,
  learningLocale: string,
  index: number
): string {
  const clean = term.trim();
  if (learningLocale.startsWith('vi')) {
    const templates = [
      `Mình đang học từ ${clean} hôm nay.`,
      `Hãy đọc to từ ${clean} cùng nhau.`,
      `Đây là bức tranh về ${clean}.`,
    ];
    return templates[index % templates.length];
  }
  const lower = clean.toLowerCase();
  const article = /^[aeiou]/i.test(lower) ? 'an' : 'a';
  const templates = [
    `I can see ${article} ${lower} in the picture.`,
    `Let us practice the word ${lower} today.`,
    `This card shows ${article} ${lower} clearly.`,
  ];
  return templates[index % templates.length];
}

function shuffledTokenIndices(count: number, seed: number): number[] {
  const indices = Array.from({ length: count }, (_, i) => i);
  if (count <= 1) return indices;
  let s = seed + 47;
  for (let i = indices.length - 1; i > 0; i -= 1) {
    s = (s * 9301 + 49297) % 233280;
    const j = s % (i + 1);
    const tmp = indices[i];
    indices[i] = indices[j];
    indices[j] = tmp;
  }
  // Ensure the shuffled order isn't identical to the solved order
  if (indices.every((val, idx) => val === idx)) {
    const first = indices[0];
    indices[0] = indices[indices.length - 1];
    indices[indices.length - 1] = first;
  }
  return indices;
}

function normalizeToken(tok: string): string {
  return tok
    .trim()
    .toLowerCase()
    .replace(/[.,!?;:"'“”‘’]/g, '');
}

interface SentenceBuilderActivityProps {
  items: MemoryPairItem[];
  messages: UiMessages;
  learningLocale: string;
  isVi: boolean;
  audioSpeed?: number;
  voiceProfile?: VoiceProfile | null;
  accent?: string;
  onComplete?: (sentencesSolved: number) => void;
}

type Phase = 'input' | 'correct' | 'wrong' | 'done';

export function SentenceBuilderActivity({
  items,
  messages,
  learningLocale,
  isVi,
  audioSpeed = 0.92,
  voiceProfile = null,
  accent,
  onComplete,
}: SentenceBuilderActivityProps) {
  const t = messages.games;

  const challenges = useMemo<SentenceChallenge[]>(() => {
    const out: SentenceChallenge[] = [];
    items.slice(0, MAX_ROUNDS).forEach((item, index) => {
      const candidate = item.example?.trim() || '';
      const candidateTokens = tokenizeSentence(candidate);
      const sentence =
        candidateTokens.length >= 3 && candidateTokens.length <= 14
          ? candidate
          : buildFallbackSentence(item.term, learningLocale, index);
      const tokens = tokenizeSentence(sentence);
      if (tokens.length >= 2) {
        out.push({
          id: item.id,
          sentence,
          tokens,
          translation: item.exampleTranslation || item.translation,
          term: item.term,
          assetRef: item.assetRef,
          audioUrl: candidateTokens.length >= 3 ? item.audioUrl : undefined,
        });
      }
    });
    return out;
  }, [items, learningLocale]);

  const [roundSeed, setRoundSeed] = useState(1);
  const [challengeIdx, setChallengeIdx] = useState(0);
  const [placed, setPlaced] = useState<number[]>([]);
  const [solved, setSolved] = useState(0);
  const [hintsUsed, setHintsUsed] = useState(0);
  const [phase, setPhase] = useState<Phase>('input');
  const [completedNotified, setCompletedNotified] = useState(false);

  const current = challenges[challengeIdx] ?? null;

  const bankOrder = useMemo(
    () =>
      current
        ? shuffledTokenIndices(current.tokens.length, roundSeed * 13 + challengeIdx * 7)
        : [],
    [current, roundSeed, challengeIdx]
  );

  const speakSentence = (rateOverride?: number) => {
    if (!current) return;
    speakText({
      text: current.sentence,
      locale: learningLocale,
      accent,
      rate: rateOverride ?? audioSpeed,
      voiceProfile,
    });
  };

  useEffect(() => {
    if (!current || phase === 'done') return;
    speakText({
      text: current.sentence,
      locale: learningLocale,
      accent,
      rate: audioSpeed,
      voiceProfile,
    });
    return () => stopSpeaking();
  }, [current, phase, learningLocale, accent, audioSpeed, voiceProfile]);

  useEffect(() => {
    if (phase !== 'done' || completedNotified) return;
    setCompletedNotified(true);
    playCelebrationFanfare();
    onComplete?.(Math.max(1, solved));
  }, [phase, completedNotified, solved, onComplete]);

  const handleBankTap = (tokenIdx: number) => {
    if (!current || phase === 'correct' || phase === 'done' || placed.includes(tokenIdx)) {
      return;
    }
    playCardFlip();
    setPlaced((prev) => [...prev, tokenIdx]);
    if (phase === 'wrong') {
      setPhase('input');
    }
  };

  const handlePlacedTap = (slotPos: number) => {
    if (phase === 'correct' || phase === 'done') return;
    playCardFlip();
    setPlaced((prev) => prev.filter((_, idx) => idx !== slotPos));
    if (phase === 'wrong') {
      setPhase('input');
    }
  };

  const handleHintNextWord = () => {
    if (!current || phase === 'correct' || phase === 'done') return;
    // Find the first position where placed differs from target token
    let mismatchPos = 0;
    while (
      mismatchPos < placed.length &&
      mismatchPos < current.tokens.length &&
      normalizeToken(current.tokens[placed[mismatchPos]]) ===
        normalizeToken(current.tokens[mismatchPos])
    ) {
      mismatchPos += 1;
    }
    if (mismatchPos >= current.tokens.length) return;

    const prefix = placed.slice(0, mismatchPos);
    const neededText = normalizeToken(current.tokens[mismatchPos]);
    const nextTokenIdx = current.tokens.findIndex(
      (tok, idx) => !prefix.includes(idx) && normalizeToken(tok) === neededText
    );
    if (nextTokenIdx === -1) return;

    playCardFlip();
    setHintsUsed((h) => h + 1);
    setPlaced([...prefix, nextTokenIdx]);
    setPhase('input');
  };

  const handleCheck = () => {
    if (!current || placed.length !== current.tokens.length || phase === 'correct') {
      return;
    }
    const isExact = placed.every(
      (tokenIdx, pos) =>
        normalizeToken(current.tokens[tokenIdx]) ===
        normalizeToken(current.tokens[pos])
    );
    if (isExact) {
      playSuccessChime();
      setSolved((count) => count + 1);
      setPhase('correct');
      speakText({
        text: current.sentence,
        locale: learningLocale,
        accent,
        rate: audioSpeed,
        voiceProfile,
      });
    } else {
      playGentleTryAgain();
      setPhase('wrong');
    }
  };

  const handleNext = () => {
    stopSpeaking();
    if (challengeIdx + 1 >= challenges.length) {
      setPhase('done');
    } else {
      setChallengeIdx((idx) => idx + 1);
      setPlaced([]);
      setPhase('input');
    }
  };

  const handleRestart = () => {
    stopSpeaking();
    setRoundSeed((s) => s + 1);
    setChallengeIdx(0);
    setPlaced([]);
    setSolved(0);
    setHintsUsed(0);
    setPhase('input');
    setCompletedNotified(false);
  };

  if (challenges.length === 0) {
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
            {t.sentenceDone}: {solved}/{challenges.length}
            {hintsUsed > 0
              ? isVi
                ? ` · Gợi ý đã dùng: ${hintsUsed}`
                : ` · Hints used: ${hintsUsed}`
              : ''}
          </p>
        </div>
        <Button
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

  const isCompleteCount = placed.length === current.tokens.length;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="space-y-0.5">
          <h3 className="text-base sm:text-lg font-bold text-strong">{t.sentenceTitle}</h3>
          <p className="text-xs sm:text-sm text-muted">{t.sentencePrompt}</p>
        </div>
        <div className="flex items-center gap-3 text-xs font-semibold text-muted tabular-nums">
          <span>
            {t.sentenceDone}: {solved}/{challenges.length}
          </span>
          <Button
            variant="secondary"
            size="sm"
            onClick={handleRestart}
            icon={<RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />}
          >
            {t.playAgain}
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-12 gap-5 items-start">
        {/* Left: Visual Context + TTS Audio Controls */}
        <div className="md:col-span-4 rounded-2xl border border-hairline glass p-4 space-y-3">
          <div className="aspect-[4/3] rounded-xl overflow-hidden surface-muted border border-hairline">
            <AssetImage
              assetRef={current.assetRef}
              altOverride={current.term}
              className="w-full h-full object-contain p-2"
            />
          </div>

          <div className="grid grid-cols-2 gap-2">
            <Button
              variant="primary"
              size="md"
              block
              onClick={() => speakSentence()}
              icon={<Volume2 className="w-3.5 h-3.5" aria-hidden="true" />}
            >
              {t.listen}
            </Button>
            <Button
              variant="secondary"
              size="md"
              block
              onClick={() => speakSentence(0.75)}
              icon={<Clock className="w-3.5 h-3.5 text-accent" aria-hidden="true" />}
            >
              0.75×
            </Button>
          </div>

          {current.translation && (
            <div className="rounded-xl surface-muted border border-hairline px-3 py-2 text-center space-y-0.5">
              <p className="text-[11px] font-medium text-subtle">
                {isVi ? 'Ý nghĩa câu / từ khóa' : 'Meaning hint'}
              </p>
              <p className="text-xs sm:text-sm font-semibold text-strong">
                {current.translation}
              </p>
            </div>
          )}
        </div>

        {/* Right: Sentence Drop Zone + Word Tile Bank */}
        <div className="md:col-span-8 space-y-4">
          {/* Assembled Sentence Drop Zone */}
          <div
            className={`min-h-[96px] rounded-2xl border-2 p-4 flex flex-wrap items-center gap-2 transition-colors ${
              phase === 'correct'
                ? 'border-success bg-success-soft'
                : phase === 'wrong'
                  ? 'border-warning bg-warning-soft/50'
                  : 'border-hairline surface-muted'
            }`}
            role="group"
            aria-label={t.sentencePrompt}
          >
            {placed.length === 0 ? (
              <p className="text-xs sm:text-sm text-subtle italic">
                {isVi
                  ? 'Chạm các thẻ từ bên dưới để ghép thành câu hoàn chỉnh...'
                  : 'Tap the word tiles below to assemble the sentence...'}
              </p>
            ) : (
              placed.map((tokenIdx, slotPos) => {
                const word = current.tokens[tokenIdx];
                const isSlotWrong =
                  phase === 'wrong' &&
                  normalizeToken(word) !== normalizeToken(current.tokens[slotPos]);
                return (
                  <button
                    key={`placed-${tokenIdx}-${slotPos}`}
                    type="button"
                    disabled={phase === 'correct'}
                    onClick={() => handlePlacedTap(slotPos)}
                    className={`px-3 py-1.5 rounded-xl border text-sm font-semibold transition-colors ${
                      phase === 'correct'
                        ? 'border-success surface-base text-success'
                        : isSlotWrong
                          ? 'border-danger bg-danger-soft text-danger cursor-pointer'
                          : 'border-accent surface-base text-strong hover:bg-accent-soft cursor-pointer'
                    }`}
                  >
                    {word}
                  </button>
                );
              })
            )}
          </div>

          {phase === 'correct' && (
            <div className="rounded-xl border border-success bg-success-soft px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2">
              <p className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-semibold text-success">
                <Check className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>{t.sentenceCorrect}</span>
              </p>
              <Button
                variant="primary"
                size="md"
                onClick={handleNext}
                iconRight={<ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />}
              >
                {challengeIdx + 1 >= challenges.length
                  ? isVi
                    ? 'Xem kết quả'
                    : 'Finish'
                  : t.dictationNext}
              </Button>
            </div>
          )}

          {phase === 'wrong' && (
            <p className="notice notice-warning inline-flex items-center gap-1.5 w-full">
              <X className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>{t.sentenceWrong}</span>
            </p>
          )}

          {/* Shuffled Word Tile Bank */}
          <div className="rounded-2xl border border-hairline glass p-4 space-y-3">
            <div className="flex flex-wrap gap-2">
              {bankOrder.map((tokenIdx) => {
                const used = placed.includes(tokenIdx);
                return (
                  <button
                    key={`bank-${tokenIdx}`}
                    type="button"
                    disabled={used || phase === 'correct'}
                    onClick={() => handleBankTap(tokenIdx)}
                    className={`px-3 py-2 rounded-xl border text-sm font-semibold transition-colors ${
                      used
                        ? 'border-hairline surface-muted text-subtle opacity-35'
                        : 'border-hairline surface-base text-strong hover:border-accent hover:bg-accent-soft cursor-pointer'
                    }`}
                  >
                    {current.tokens[tokenIdx]}
                  </button>
                );
              })}
            </div>

            <div className="pt-2 border-t border-hairline flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs text-subtle tabular-nums">
                {placed.length}/{current.tokens.length}{' '}
                {isVi ? 'từ đã xếp' : 'words placed'}
              </span>
              <div className="flex flex-wrap items-center gap-2">
                <Button
                  variant="ghost"
                  size="sm"
                  disabled={phase === 'correct' || isCompleteCount}
                  onClick={handleHintNextWord}
                  icon={<Lightbulb className="w-3.5 h-3.5 text-warning" aria-hidden="true" />}
                >
                  {t.sentenceHint}
                </Button>
                <Button
                  variant="secondary"
                  size="sm"
                  disabled={placed.length === 0 || phase === 'correct'}
                  onClick={() => {
                    setPlaced([]);
                    setPhase('input');
                  }}
                  icon={<Eraser className="w-3.5 h-3.5" aria-hidden="true" />}
                >
                  {t.clear}
                </Button>
                <Button
                  variant="primary"
                  size="md"
                  disabled={!isCompleteCount || phase === 'correct'}
                  onClick={handleCheck}
                  icon={<Check className="w-3.5 h-3.5" aria-hidden="true" />}
                >
                  {t.sentenceCheck}
                </Button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
