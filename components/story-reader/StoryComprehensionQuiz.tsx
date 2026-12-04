'use client';

import { useMemo, useState } from 'react';
import {
  ArrowRight,
  BookCheck,
  CheckCircle2,
  RotateCcw,
  Trophy,
  Volume2,
} from 'lucide-react';
import type { StoryBook } from '@/packages/contracts/types';
import { speakText, stopSpeaking } from '@/lib/audio/speechPlayer';
import {
  playCelebrationFanfare,
  playGentleTryAgain,
  playSuccessChime,
} from '@/lib/audio/soundEffects';
import { recordLearnerActivity } from '@/lib/learnerRewards';
import { Button } from '@/components/tm-ui/Button';

interface StoryComprehensionQuizProps {
  story: StoryBook;
  learnerId: string;
  narrationLocale: string;
  explanationLocale: string;
  isVi: boolean;
  bedtimeMode?: boolean;
  audioSpeed?: number;
}

interface ComprehensionQuestion {
  id: string;
  kindLabelVi: string;
  kindLabelEn: string;
  promptVi: string;
  promptEn: string;
  quoteEn?: string;
  spokenText?: string;
  options: Array<{ id: string; label: string }>;
  correctId: string;
}

function deterministicRotate<T>(items: T[], shift: number): T[] {
  if (items.length <= 1) return items;
  const offset = ((shift % items.length) + items.length) % items.length;
  return [...items.slice(offset), ...items.slice(0, offset)];
}

const STOP_WORDS = new Set([
  'about', 'after', 'again', 'along', 'always', 'around', 'because', 'before',
  'being', 'below', 'between', 'could', 'every', 'first', 'found', 'great',
  'having', 'little', 'never', 'other', 'place', 'right', 'shall', 'should',
  'since', 'small', 'still', 'their', 'there', 'these', 'thing', 'think',
  'those', 'three', 'through', 'today', 'together', 'under', 'until', 'using',
  'water', 'where', 'which', 'while', 'would', 'young',
]);

function extractKeyWordsFromText(text: string): string[] {
  const matches = text.match(/\b[A-Za-z]{5,}\b/g) ?? [];
  const unique: string[] = [];
  const seen = new Set<string>();
  for (const w of matches) {
    const lower = w.toLowerCase();
    if (STOP_WORDS.has(lower) || seen.has(lower)) continue;
    seen.add(lower);
    unique.push(w);
  }
  return unique.sort((a, b) => b.length - a.length);
}

function buildStoryQuizQuestions(
  story: StoryBook,
  narrationLocale: string,
  explanationLocale: string
): ComprehensionQuestion[] {
  const segs = story.segments ?? [];
  if (segs.length === 0) return [];

  const getText = (idx: number) =>
    segs[idx]?.textByLocale?.[narrationLocale] ||
    segs[idx]?.textByLocale?.en ||
    Object.values(segs[idx]?.textByLocale ?? {})[0] ||
    '';

  const getExp = (idx: number) =>
    segs[idx]?.explanationByLocale?.[explanationLocale] ||
    segs[idx]?.explanationByLocale?.vi ||
    segs[idx]?.explanationByLocale?.en ||
    '';

  const questions: ComprehensionQuestion[] = [];

  // Q1: Comprehension — Match a key English sentence from page 1/2 to its meaning
  const q1Idx = segs.length > 1 ? 1 : 0;
  const q1Text = getText(q1Idx);
  const q1Exp = getExp(q1Idx);
  const otherExps = segs
    .map((_, idx) => ({ idx, exp: getExp(idx) }))
    .filter((item) => item.idx !== q1Idx && item.exp && item.exp !== q1Exp);

  if (q1Text && q1Exp && otherExps.length >= 1) {
    const rawOpts = [
      { id: `seg-${q1Idx}`, label: q1Exp },
      ...otherExps.slice(0, 2).map((item) => ({
        id: `seg-${item.idx}`,
        label: item.exp,
      })),
    ];
    questions.push({
      id: `${story.id}-q1`,
      kindLabelVi: 'Câu 1 · Hiểu nội dung',
      kindLabelEn: 'Q1 · Story Meaning',
      promptVi: 'Câu sau đây trong truyện diễn tả điều gì?',
      promptEn: 'What does this line from the story mean?',
      quoteEn: q1Text,
      spokenText: q1Text,
      options: deterministicRotate(rawOpts, 1),
      correctId: `seg-${q1Idx}`,
    });
  }

  // Q2: Vocabulary in context — Fill the missing key word from an actual story sentence
  const allStoryWords = Array.from(
    new Set(segs.flatMap((_, idx) => extractKeyWordsFromText(getText(idx))))
  );
  const fallbackWordBank = [
    'adventure',
    'friends',
    'garden',
    'morning',
    'planet',
    'bridge',
  ];

  let clozeBuilt = false;
  for (let i = 0; i < segs.length && !clozeBuilt; i += 1) {
    const line = getText(i);
    const words = extractKeyWordsFromText(line);
    for (const targetWord of words) {
      const regex = new RegExp(
        `\\b${targetWord.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`,
        'i'
      );
      if (regex.test(line)) {
        const blanked = line.replace(regex, '______');
        const distractors = [
          ...allStoryWords.filter(
            (w) => w.toLowerCase() !== targetWord.toLowerCase()
          ),
          ...fallbackWordBank.filter(
            (w) => w.toLowerCase() !== targetWord.toLowerCase()
          ),
        ].slice(0, 3);
        const rawOpts = [
          { id: `w-${targetWord.toLowerCase()}`, label: targetWord },
          ...distractors.map((d) => ({ id: `w-${d.toLowerCase()}`, label: d })),
        ];
        questions.push({
          id: `${story.id}-q2`,
          kindLabelVi: 'Câu 2 · Từ vựng trong ngữ cảnh',
          kindLabelEn: 'Q2 · Word in Context',
          promptVi: 'Chọn từ còn thiếu để hoàn chỉnh câu trong truyện:',
          promptEn: 'Choose the missing word from this story sentence:',
          quoteEn: blanked,
          spokenText: line,
          options: deterministicRotate(rawOpts, 2),
          correctId: `w-${targetWord.toLowerCase()}`,
        });
        clozeBuilt = true;
        break;
      }
    }
  }

  // Q3: Ending / Sequence check — What happens at the end of the story?
  if (segs.length >= 2) {
    const lastIdx = segs.length - 1;
    const lastText = getText(lastIdx);
    const otherTexts = segs
      .map((_, idx) => ({ idx, text: getText(idx) }))
      .filter((item) => item.idx !== lastIdx && item.text && item.text !== lastText);

    if (lastText && otherTexts.length >= 1) {
      const rawOpts = [
        { id: `end-${lastIdx}`, label: lastText },
        ...otherTexts.slice(0, 2).map((item) => ({
          id: `end-${item.idx}`,
          label: item.text,
        })),
      ];
      questions.push({
        id: `${story.id}-q3`,
        kindLabelVi: 'Câu 3 · Kết truyện',
        kindLabelEn: 'Q3 · Story Ending',
        promptVi: 'Chi tiết nào xuất hiện ở trang kết của câu chuyện?',
        promptEn: 'Which event happens on the final page of the story?',
        options: deterministicRotate(rawOpts, 1),
        correctId: `end-${lastIdx}`,
      });
    }
  }

  return questions;
}

export function StoryComprehensionQuiz({
  story,
  learnerId,
  narrationLocale,
  explanationLocale,
  isVi,
  bedtimeMode = false,
  audioSpeed = 0.95,
}: StoryComprehensionQuizProps) {
  const questions = useMemo(
    () => buildStoryQuizQuestions(story, narrationLocale, explanationLocale),
    [story, narrationLocale, explanationLocale]
  );

  const [started, setStarted] = useState(false);
  const [qIndex, setQIndex] = useState(0);
  const [pickedId, setPickedId] = useState<string | null>(null);
  const [score, setScore] = useState(0);
  const [completed, setCompleted] = useState(false);

  if (questions.length === 0) return null;

  const current = questions[qIndex];

  const handleSelect = (optId: string) => {
    if (pickedId || !current) return;
    setPickedId(optId);
    if (optId === current.correctId) {
      playSuccessChime();
      setScore((s) => s + 1);
    } else {
      playGentleTryAgain();
    }
  };

  const handleNext = () => {
    stopSpeaking();
    if (qIndex + 1 >= questions.length) {
      const finalScore = score;
      recordLearnerActivity(learnerId, {
        kind: 'practice',
        sourceId: `story-quiz:${story.id}`,
        wordsCount: Math.max(1, finalScore),
      });
      playCelebrationFanfare();
      setCompleted(true);
    } else {
      setPickedId(null);
      setQIndex((i) => i + 1);
    }
  };

  const handleRestart = () => {
    stopSpeaking();
    setStarted(true);
    setQIndex(0);
    setPickedId(null);
    setScore(0);
    setCompleted(false);
  };

  const containerClass = bedtimeMode
    ? 'rounded-xl border border-stone-700 bg-stone-900/90 text-stone-100 p-4 sm:p-5 space-y-4'
    : 'rounded-xl border border-hairline surface-base p-4 sm:p-5 space-y-4';

  if (!started) {
    return (
      <div className={containerClass}>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="space-y-0.5">
            <p className="text-sm font-bold inline-flex items-center gap-1.5 text-strong">
              <BookCheck className="w-4 h-4 text-accent" aria-hidden="true" />
              <span>
                {isVi
                  ? 'Kiểm tra đọc hiểu cuối truyện'
                  : 'End-of-Story Comprehension Check'}
              </span>
            </p>
            <p className="text-xs text-muted tabular-nums">
              {isVi
                ? `${questions.length} câu hỏi nhanh giúp ghi nhớ sâu nội dung & từ vựng vừa đọc.`
                : `${questions.length} quick questions to reinforce comprehension & vocabulary.`}
            </p>
          </div>
          <Button variant="primary" size="md" onClick={() => setStarted(true)}>
            {isVi ? 'Làm 3 câu đọc hiểu' : 'Start Quick Quiz'}
          </Button>
        </div>
      </div>
    );
  }

  if (completed) {
    return (
      <div className={containerClass}>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-accent-soft text-accent flex items-center justify-center shrink-0">
              <Trophy className="w-5 h-5" aria-hidden="true" />
            </div>
            <div>
              <p className="text-sm font-bold text-strong tabular-nums">
                {isVi
                  ? `Hoàn thành đọc hiểu: ${score}/${questions.length} câu đúng!`
                  : `Comprehension complete: ${score}/${questions.length} correct!`}
              </p>
              <p className="text-xs text-muted">
                {score === questions.length
                  ? isVi
                    ? 'Xuất sắc! Bạn nắm rất chắc nội dung và từ vựng của truyện.'
                    : 'Excellent! You understood the story and vocabulary thoroughly.'
                  : isVi
                    ? 'Rất tốt! Bạn có thể thử làm lại để đạt điểm tuyệt đối.'
                    : 'Nice work! Retake anytime to aim for a perfect score.'}
              </p>
            </div>
          </div>
          <Button
            variant="secondary"
            size="sm"
            icon={<RotateCcw className="w-3.5 h-3.5" />}
            onClick={handleRestart}
          >
            {isVi ? 'Làm lại' : 'Try again'}
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className={containerClass}>
      <div className="flex items-center justify-between gap-2 text-xs text-subtle tabular-nums">
        <span className="font-semibold text-accent">
          {isVi ? current.kindLabelVi : current.kindLabelEn}
        </span>
        <span>
          {qIndex + 1}/{questions.length}
        </span>
      </div>

      <div className="space-y-2">
        <p className="text-sm font-semibold text-strong">
          {isVi ? current.promptVi : current.promptEn}
        </p>
        {current.quoteEn && (
          <div className="p-3 rounded-lg surface-muted border border-hairline flex items-start justify-between gap-3">
            <p className="text-sm font-medium text-strong leading-relaxed">
              “{current.quoteEn}”
            </p>
            {current.spokenText && (
              <button
                type="button"
                onClick={() =>
                  speakText({
                    text: current.spokenText!,
                    locale: narrationLocale,
                    rate: audioSpeed,
                  })
                }
                aria-label={isVi ? 'Nghe câu này' : 'Listen to sentence'}
                className="p-1.5 rounded-lg border border-hairline surface-base text-muted hover:text-accent shrink-0 cursor-pointer"
              >
                <Volume2 className="w-4 h-4" aria-hidden="true" />
              </button>
            )}
          </div>
        )}
      </div>

      <div className="space-y-2">
        {current.options.map((opt) => {
          const isPicked = pickedId === opt.id;
          const isRight = opt.id === current.correctId;
          let cls = 'border-hairline surface-muted hover:border-hairline-strong';
          if (pickedId) {
            if (isRight) {
              cls = 'border-success bg-success-soft text-success';
            } else if (isPicked && !isRight) {
              cls = 'border-danger bg-danger-soft text-danger';
            } else {
              cls = 'border-hairline surface-muted opacity-60';
            }
          }
          return (
            <button
              key={opt.id}
              type="button"
              disabled={Boolean(pickedId)}
              onClick={() => handleSelect(opt.id)}
              className={`w-full px-3.5 py-2.5 rounded-xl border text-left text-xs sm:text-sm font-medium transition-colors cursor-pointer disabled:cursor-default flex items-center justify-between gap-2 ${cls}`}
            >
              <span>{opt.label}</span>
              {pickedId && isRight && (
                <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
              )}
            </button>
          );
        })}
      </div>

      {pickedId && (
        <div className="flex items-center justify-between gap-3 pt-2 border-t border-hairline">
          <span
            className={`text-xs font-semibold ${
              pickedId === current.correctId ? 'text-success' : 'text-warning'
            }`}
          >
            {pickedId === current.correctId
              ? isVi
                ? 'Chính xác!'
                : 'Correct!'
              : isVi
                ? 'Chưa đúng lắm — xem đáp án xanh nhé!'
                : 'Not quite — check the highlighted answer!'}
          </span>
          <Button
            variant="primary"
            size="sm"
            iconRight={<ArrowRight className="w-3.5 h-3.5" />}
            onClick={handleNext}
          >
            {qIndex + 1 >= questions.length
              ? isVi
                ? 'Xem kết quả'
                : 'Finish'
              : isVi
                ? 'Câu tiếp'
                : 'Next'}
          </Button>
        </div>
      )}
    </div>
  );
}
