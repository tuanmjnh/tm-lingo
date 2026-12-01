'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  Check,
  Clock,
  Eye,
  EyeOff,
  Headphones,
  RotateCcw,
  SkipForward,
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
  playCelebrationFanfare,
  playGentleTryAgain,
  playSuccessChime,
} from '@/lib/audio/soundEffects';
import type { MemoryPairItem } from '@/components/experiences/renderers/MemoryMatchActivity';

const MAX_ITEMS = 6;

type DictationMode = 'word' | 'sentence';

interface DictationEntry {
  id: string;
  targetText: string;
  translation?: string;
  assetRef: string;
  audioUrl?: string;
}

interface DiffToken {
  expected: string;
  typed: string;
  matched: boolean;
}

function normalizeForCompare(raw: string): string {
  return raw
    .trim()
    .toLowerCase()
    .replace(/[.,!?;:"'“”‘’]/g, '')
    .replace(/\s+/g, ' ');
}

function compareTokens(expectedRaw: string, typedRaw: string): {
  exact: boolean;
  accuracyPercent: number;
  tokens: DiffToken[];
} {
  const expectedWords = expectedRaw.trim().split(/\s+/).filter(Boolean);
  const typedWords = typedRaw.trim().split(/\s+/).filter(Boolean);

  if (normalizeForCompare(expectedRaw) === normalizeForCompare(typedRaw)) {
    return {
      exact: true,
      accuracyPercent: 100,
      tokens: expectedWords.map((w) => ({
        expected: w,
        typed: w,
        matched: true,
      })),
    };
  }

  let matchedCount = 0;
  const tokens: DiffToken[] = expectedWords.map((exp, idx) => {
    const typed = typedWords[idx] ?? '';
    const matched = normalizeForCompare(exp) === normalizeForCompare(typed);
    if (matched) matchedCount += 1;
    return { expected: exp, typed, matched };
  });

  const accuracyPercent =
    expectedWords.length > 0
      ? Math.round((matchedCount / expectedWords.length) * 100)
      : 0;

  return { exact: false, accuracyPercent, tokens };
}

function buildFallbackSentence(term: string, learningLocale: string, index: number): string {
  const clean = term.trim();
  if (learningLocale.startsWith('vi')) {
    const templates = [
      `Mình đang học từ ${clean}.`,
      `Hãy viết lại từ ${clean}.`,
    ];
    return templates[index % templates.length];
  }
  const lower = clean.toLowerCase();
  const article = /^[aeiou]/i.test(lower) ? 'an' : 'a';
  const templates = [
    `I can see ${article} ${lower}.`,
    `This is ${article} ${lower}.`,
  ];
  return templates[index % templates.length];
}

interface DictationPracticeActivityProps {
  items: MemoryPairItem[];
  messages: UiMessages;
  learningLocale: string;
  isVi: boolean;
  audioSpeed?: number;
  voiceProfile?: VoiceProfile | null;
  accent?: string;
  onComplete?: (itemsSolved: number) => void;
}

export function DictationPracticeActivity({
  items,
  messages,
  learningLocale,
  isVi,
  audioSpeed = 0.9,
  voiceProfile = null,
  accent,
  onComplete,
}: DictationPracticeActivityProps) {
  const t = messages.games;
  const hasRealSentences = useMemo(
    () => items.some((it) => Boolean(it.example && it.example.trim().split(/\s+/).length >= 3)),
    [items]
  );

  const [mode, setMode] = useState<DictationMode>(hasRealSentences ? 'sentence' : 'word');
  const [index, setIndex] = useState(0);
  const [answer, setAnswer] = useState('');
  const [showHint, setShowHint] = useState(false);
  const [replayCount, setReplayCount] = useState(0);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [checked, setChecked] = useState<{
    exact: boolean;
    accuracyPercent: number;
    tokens: DiffToken[];
    revealedOnly?: boolean;
  } | null>(null);
  const [exactSolved, setExactSolved] = useState(0);
  const [totalAccuracySum, setTotalAccuracySum] = useState(0);
  const [done, setDone] = useState(false);
  const [completedNotified, setCompletedNotified] = useState(false);
  const inputRef = useRef<HTMLInputElement | null>(null);

  const entries = useMemo<DictationEntry[]>(() => {
    return items.slice(0, MAX_ITEMS).map((item, idx) => {
      if (mode === 'sentence') {
        const sentence =
          item.example?.trim() && item.example.trim().split(/\s+/).length >= 3
            ? item.example.trim()
            : buildFallbackSentence(item.term, learningLocale, idx);
        return {
          id: `${item.id}:sentence`,
          targetText: sentence,
          translation: item.exampleTranslation || item.translation,
          assetRef: item.assetRef,
        };
      }
      return {
        id: `${item.id}:word`,
        targetText: item.term.trim(),
        translation: item.translation,
        assetRef: item.assetRef,
        audioUrl: item.audioUrl,
      };
    });
  }, [items, mode, learningLocale]);

  const current = entries[index] ?? null;

  const playAudio = (rateOverride?: number) => {
    if (!current) return;
    setReplayCount((c) => c + 1);
    speakText({
      text: current.targetText,
      locale: learningLocale,
      accent,
      rate: rateOverride ?? audioSpeed,
      audioUrl: mode === 'word' ? current.audioUrl : undefined,
      voiceProfile,
      onStart: () => setIsSpeaking(true),
      onEnd: () => setIsSpeaking(false),
    });
  };

  useEffect(() => {
    if (!current || done) return;
    setReplayCount(1);
    speakText({
      text: current.targetText,
      locale: learningLocale,
      accent,
      rate: audioSpeed,
      audioUrl: mode === 'word' ? current.audioUrl : undefined,
      voiceProfile,
      onStart: () => setIsSpeaking(true),
      onEnd: () => setIsSpeaking(false),
    });
    const focusTimer = window.setTimeout(() => {
      inputRef.current?.focus();
    }, 80);
    return () => {
      window.clearTimeout(focusTimer);
      stopSpeaking();
    };
  }, [current, done, learningLocale, accent, audioSpeed, voiceProfile, mode]);

  useEffect(() => {
    if (!done || completedNotified) return;
    setCompletedNotified(true);
    playCelebrationFanfare();
    onComplete?.(Math.max(1, exactSolved));
  }, [done, completedNotified, exactSolved, onComplete]);

  const resetRound = (nextMode: DictationMode) => {
    stopSpeaking();
    setMode(nextMode);
    setIndex(0);
    setAnswer('');
    setShowHint(false);
    setChecked(null);
    setExactSolved(0);
    setTotalAccuracySum(0);
    setDone(false);
    setCompletedNotified(false);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!current || !answer.trim()) return;
    if (checked?.exact) {
      handleNext();
      return;
    }
    const result = compareTokens(current.targetText, answer);
    setChecked(result);
    if (result.exact) {
      playSuccessChime();
      setExactSolved((c) => c + 1);
      setTotalAccuracySum((s) => s + 100);
    } else {
      playGentleTryAgain();
    }
  };

  const handleReveal = () => {
    if (!current) return;
    const result = compareTokens(current.targetText, answer);
    setChecked({ ...result, revealedOnly: true });
    setTotalAccuracySum((s) => s + result.accuracyPercent);
  };

  const handleNext = () => {
    stopSpeaking();
    if (checked && !checked.exact && !checked.revealedOnly) {
      setTotalAccuracySum((s) => s + checked.accuracyPercent);
    }
    if (index + 1 >= entries.length) {
      setDone(true);
    } else {
      setIndex((i) => i + 1);
      setAnswer('');
      setShowHint(false);
      setChecked(null);
    }
  };

  if (entries.length === 0) {
    return (
      <div className="rounded-2xl border border-hairline surface-base p-6 text-center text-sm text-subtle">
        {t.needMoreWords}
      </div>
    );
  }

  if (done) {
    const avgAccuracy =
      entries.length > 0 ? Math.min(100, Math.round(totalAccuracySum / entries.length)) : 100;
    return (
      <div className="rounded-2xl border border-success bg-success-soft p-6 text-center space-y-4">
        <div className="inline-flex items-center justify-center w-12 h-12 rounded-2xl surface-base border border-hairline text-success">
          <Sparkles className="w-6 h-6" aria-hidden="true" />
        </div>
        <div className="space-y-1">
          <h3 className="text-lg font-bold text-strong">{t.greatRound}</h3>
          <p className="text-sm text-muted tabular-nums">
            {isVi
              ? `Đúng tuyệt đối: ${exactSolved}/${entries.length} · Độ chính xác trung bình: ${avgAccuracy}%`
              : `Exact matches: ${exactSolved}/${entries.length} · Average accuracy: ${avgAccuracy}%`}
          </p>
        </div>
        <Button
          variant="primary"
          size="lg"
          onClick={() => resetRound(mode)}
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
      {/* Header + Mode Switch */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="space-y-0.5">
          <h3 className="text-base sm:text-lg font-bold text-strong">{t.dictationTitle}</h3>
          <p className="text-xs sm:text-sm text-muted">{t.dictationPrompt}</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex items-center gap-1 p-1 rounded-xl surface-muted-strong">
            <button
              type="button"
              onClick={() => resetRound('word')}
              className={`px-2.5 py-1 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                mode === 'word'
                  ? 'glass text-strong shadow-soft'
                  : 'text-muted hover:text-strong'
              }`}
            >
              {t.dictationWordMode}
            </button>
            <button
              type="button"
              onClick={() => resetRound('sentence')}
              className={`px-2.5 py-1 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                mode === 'sentence'
                  ? 'glass text-strong shadow-soft'
                  : 'text-muted hover:text-strong'
              }`}
            >
              {t.dictationSentenceMode}
            </button>
          </div>
          <span className="text-xs font-semibold text-muted tabular-nums">
            {index + 1}/{entries.length}
          </span>
        </div>
      </div>

      {/* Main Audio & Typing Stage */}
      <div className="rounded-2xl border border-hairline glass p-5 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-hairline">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-2xl bg-accent-soft text-accent flex items-center justify-center shrink-0">
              <Headphones
                className={`w-5 h-5 ${isSpeaking ? 'animate-pulse' : ''}`}
                aria-hidden="true"
              />
            </div>
            <div className="space-y-0.5">
              <p className="text-sm font-semibold text-strong">
                {isVi
                  ? `Bản ghi âm #${index + 1} (${learningLocale.toUpperCase()})`
                  : `Audio Prompt #${index + 1} (${learningLocale.toUpperCase()})`}
              </p>
              <p className="text-xs text-subtle tabular-nums">
                {isVi ? `Đã nghe ${replayCount} lần` : `Played ${replayCount} time(s)`}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Button
              variant="primary"
              size="lg"
              onClick={() => playAudio()}
              icon={<Volume2 className="w-4 h-4" aria-hidden="true" />}
            >
              {t.listen}
            </Button>
            <Button
              variant="secondary"
              size="lg"
              onClick={() => playAudio(0.7)}
              icon={<Clock className="w-3.5 h-3.5 text-accent" aria-hidden="true" />}
            >
              {t.dictationSlow}
            </Button>
            <Button
              variant="ghost"
              size="md"
              onClick={() => setShowHint((v) => !v)}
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
        </div>

        {/* Optional Collapsible Meaning + Picture Hint */}
        {showHint && (
          <div className="rounded-xl border border-hairline surface-muted p-3 flex items-center gap-3">
            <div className="w-14 h-14 rounded-lg overflow-hidden border border-hairline glass-strong shrink-0">
              <AssetImage
                assetRef={current.assetRef}
                altOverride={current.translation || 'Hint'}
                className="w-full h-full object-contain p-1"
              />
            </div>
            <div className="min-w-0 space-y-0.5">
              <p className="text-[11px] font-medium text-subtle">
                {isVi ? 'Gợi ý nghĩa' : 'Meaning hint'}
              </p>
              <p className="text-sm font-semibold text-strong">
                {current.translation ||
                  (isVi ? 'Lắng nghe kỹ từng âm tiết và viết lại.' : 'Listen closely to each syllable.')}
              </p>
            </div>
          </div>
        )}

        {/* Dictation Form */}
        <form onSubmit={handleSubmit} className="space-y-3">
          <label className="block space-y-1.5">
            <span className="text-xs font-medium text-muted">
              {t.dictationPrompt}
            </span>
            <input
              ref={inputRef}
              type="text"
              maxLength={200}
              autoComplete="off"
              autoCorrect="off"
              autoCapitalize="off"
              spellCheck={false}
              value={answer}
              disabled={Boolean(checked?.exact || checked?.revealedOnly)}
              onChange={(e) => {
                setAnswer(e.target.value);
                if (checked && !checked.exact) {
                  setChecked(null);
                }
              }}
              placeholder={t.dictationPlaceholder}
              aria-label={t.dictationPrompt}
              className="field field-lg text-base font-medium"
            />
          </label>

          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2">
              {!checked?.exact && !checked?.revealedOnly && (
                <Button
                  type="submit"
                  variant="primary"
                  size="lg"
                  disabled={!answer.trim()}
                  icon={<Check className="w-4 h-4" aria-hidden="true" />}
                >
                  {t.dictationCheck}
                </Button>
              )}
              {!checked?.exact && !checked?.revealedOnly && (
                <Button
                  type="button"
                  variant="secondary"
                  size="md"
                  onClick={handleReveal}
                  icon={<SkipForward className="w-3.5 h-3.5" aria-hidden="true" />}
                >
                  {t.dictationReveal}
                </Button>
              )}
            </div>

            {checked && (
              <Button
                type="button"
                variant={checked.exact || checked.revealedOnly ? 'primary' : 'secondary'}
                size="lg"
                onClick={handleNext}
                iconRight={<ArrowRight className="w-4 h-4" aria-hidden="true" />}
              >
                {index + 1 >= entries.length
                  ? isVi
                    ? 'Hoàn thành vòng'
                    : 'Finish Round'
                  : t.dictationNext}
              </Button>
            )}
          </div>
        </form>

        {/* Word-by-word Diff Feedback */}
        {checked && (
          <div
            className={`rounded-xl border p-4 space-y-2.5 ${
              checked.exact
                ? 'border-success bg-success-soft'
                : 'border-warning bg-warning-soft/50'
            }`}
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p
                className={`inline-flex items-center gap-1.5 text-xs sm:text-sm font-semibold ${
                  checked.exact ? 'text-success' : 'text-warning'
                }`}
              >
                {checked.exact ? (
                  <Check className="w-4 h-4 shrink-0" aria-hidden="true" />
                ) : (
                  <X className="w-4 h-4 shrink-0" aria-hidden="true" />
                )}
                <span>{checked.exact ? t.dictationExact : t.dictationAlmost}</span>
              </p>
              <span className="text-xs font-semibold text-strong tabular-nums">
                {checked.accuracyPercent}%
              </span>
            </div>

            <div className="flex flex-wrap gap-1.5">
              {checked.tokens.map((tok, i) => (
                <span
                  key={`diff-${i}`}
                  className={`inline-flex items-center gap-1 px-2 py-1 rounded-lg border text-xs font-semibold ${
                    tok.matched
                      ? 'border-success bg-success-soft text-success'
                      : 'border-danger bg-danger-soft text-danger'
                  }`}
                >
                  <span>{tok.expected}</span>
                  {!tok.matched && tok.typed && (
                    <span className="line-through opacity-75 font-normal">
                      ({tok.typed})
                    </span>
                  )}
                </span>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
