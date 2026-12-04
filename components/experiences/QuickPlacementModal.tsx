'use client';

import { useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  CheckCircle2,
  Compass,
  GraduationCap,
  Headphones,
  RotateCcw,
  Volume2,
} from 'lucide-react';
import type {
  LearnerProfile,
  LearningPackageSummary,
} from '@/packages/contracts/types';
import { speakText, stopSpeaking } from '@/lib/audio/speechPlayer';
import {
  playCelebrationFanfare,
  playGentleTryAgain,
  playSuccessChime,
} from '@/lib/audio/soundEffects';
import {
  getDefaultAccentForLocale,
  loadVoiceSelection,
} from '@/lib/voicePreferences';
import {
  savePlacementResult,
  type PlacementAssessmentResult,
} from '@/lib/learnerRewards';
import { Modal } from '@/components/tm-ui/Modal';
import { Button } from '@/components/tm-ui/Button';

interface QuickPlacementModalProps {
  open: boolean;
  learner: LearnerProfile;
  packages: LearningPackageSummary[];
  isVi: boolean;
  onClose: () => void;
  onApplyRecommendation: (ageBand: string, packageId?: string) => void;
  onCompleted?: () => void;
}

interface PlacementQuestion {
  id: string;
  tier: 1 | 2 | 3 | 4; // 1: Pre-A1/A1, 2: A2, 3: B1, 4: B2-C1
  kind: 'listen' | 'vocab' | 'grammar';
  spokenText?: string;
  promptVi: string;
  promptEn: string;
  stem: string;
  options: Array<{ id: string; label: string }>;
  correctId: string;
}

const PLACEMENT_QUESTIONS: PlacementQuestion[] = [
  {
    id: 'q1',
    tier: 1,
    kind: 'listen',
    spokenText: 'The yellow banana is sweet.',
    promptVi: 'Nghe câu ngắn và chọn loại trái cây được nhắc đến',
    promptEn: 'Listen and choose the fruit mentioned',
    stem: '🔊 Listening Check (Pre-A1)',
    options: [
      { id: 'a', label: 'Apple (Quả táo)' },
      { id: 'b', label: 'Banana (Quả chuối)' },
      { id: 'c', label: 'Orange (Quả cam)' },
      { id: 'd', label: 'Grape (Quả nho)' },
    ],
    correctId: 'b',
  },
  {
    id: 'q2',
    tier: 1,
    kind: 'vocab',
    promptVi: 'Chọn từ đúng để hoàn thành câu (A1)',
    promptEn: 'Choose the right word to complete the sentence (A1)',
    stem: 'Every morning I ride my ______ to the park with my friends.',
    options: [
      { id: 'a', label: 'bicycle' },
      { id: 'b', label: 'sandwich' },
      { id: 'c', label: 'pillow' },
      { id: 'd', label: 'weather' },
    ],
    correctId: 'a',
  },
  {
    id: 'q3',
    tier: 2,
    kind: 'listen',
    spokenText: 'Astronauts use a telescope to observe distant planets.',
    promptVi: 'Nghe và chọn thiết bị mà phi hành gia sử dụng (A2)',
    promptEn: 'Listen and choose what astronauts use (A2)',
    stem: '🔊 Listening Check (A2)',
    options: [
      { id: 'a', label: 'A compass' },
      { id: 'b', label: 'A telescope' },
      { id: 'c', label: 'A passport' },
      { id: 'd', label: 'A notebook' },
    ],
    correctId: 'b',
  },
  {
    id: 'q4',
    tier: 2,
    kind: 'grammar',
    promptVi: 'Chọn dạng đúng của động từ trong câu kể (A2)',
    promptEn: 'Choose the correct verb form (A2)',
    stem: 'Yesterday our class ______ the natural history museum together.',
    options: [
      { id: 'a', label: 'visit' },
      { id: 'b', label: 'visiting' },
      { id: 'c', label: 'visited' },
      { id: 'd', label: 'visits' },
    ],
    correctId: 'c',
  },
  {
    id: 'q5',
    tier: 3,
    kind: 'vocab',
    promptVi: 'Chọn từ vựng phù hợp nhất với ngữ cảnh công nghệ (B1)',
    promptEn: 'Select the word that best fits this technology context (B1)',
    stem: 'Before launching the app, the students built a working ______ to test their design.',
    options: [
      { id: 'a', label: 'prototype' },
      { id: 'b', label: 'festival' },
      { id: 'c', label: 'habitat' },
      { id: 'd', label: 'gravity' },
    ],
    correctId: 'a',
  },
  {
    id: 'q6',
    tier: 3,
    kind: 'grammar',
    promptVi: 'Chọn cấu trúc câu điều kiện chính xác (B1)',
    promptEn: 'Choose the accurate conditional structure (B1)',
    stem: 'If learners ______ their vocabulary for five minutes daily, they retain far more words.',
    options: [
      { id: 'a', label: 'reviewed' },
      { id: 'b', label: 'review' },
      { id: 'c', label: 'will review' },
      { id: 'd', label: 'are reviewing' },
    ],
    correctId: 'b',
  },
  {
    id: 'q7',
    tier: 4,
    kind: 'vocab',
    promptVi: 'Chọn từ học thuật phù hợp nhất (B2)',
    promptEn: 'Choose the most precise academic verb (B2)',
    stem: 'Investing in solar and wind energy can significantly ______ long-term carbon emissions.',
    options: [
      { id: 'a', label: 'hesitate' },
      { id: 'b', label: 'mitigate' },
      { id: 'c', label: 'decorate' },
      { id: 'd', label: 'memorize' },
    ],
    correctId: 'b',
  },
  {
    id: 'q8',
    tier: 4,
    kind: 'grammar',
    promptVi: 'Chọn cách diễn đạt tranh biện tự nhiên & mạch lạc (B2–C1)',
    promptEn: 'Choose the most natural academic debate phrasing (B2–C1)',
    stem: 'Although automation speeds up routine work, a compelling ______ is that human judgment remains indispensable.',
    options: [
      { id: 'a', label: 'counterargument' },
      { id: 'b', label: 'weather forecast' },
      { id: 'c', label: 'playground' },
      { id: 'd', label: 'daily snack' },
    ],
    correctId: 'a',
  },
];

function computePlacementOutcome(score: number): {
  cefrLevel: PlacementAssessmentResult['cefrLevel'];
  recommendedAgeBand: string;
  labelVi: string;
  labelEn: string;
  summaryVi: string;
  summaryEn: string;
} {
  if (score <= 1) {
    return {
      cefrLevel: 'Pre-A1',
      recommendedAgeBand: '3-5',
      labelVi: 'Khởi đầu trực quan (Pre-A1 · 3–5 tuổi)',
      labelEn: 'Visual Starters (Pre-A1 · Ages 3–5)',
      summaryVi:
        'Phù hợp làm quen phát âm chuẩn, nhận diện hình ảnh quen thuộc và câu ngắn hàng ngày.',
      summaryEn:
        'Ideal for building core pronunciation, picture recognition, and everyday first words.',
    };
  }
  if (score <= 3) {
    return {
      cefrLevel: 'A1',
      recommendedAgeBand: '6-8',
      labelVi: 'Nền tảng cơ bản (CEFR A1 · 6–8 tuổi)',
      labelEn: 'Foundation (CEFR A1 · Ages 6–8)',
      summaryVi:
        'Đã nắm từ đơn cơ bản; nên rèn thêm mẫu câu đời sống, bữa ăn, sở thích và phản xạ nghe.',
      summaryEn:
        'Comfortable with basics; ready for daily routines, food, hobbies, and listening fluency.',
    };
  }
  if (score <= 5) {
    return {
      cefrLevel: 'A2',
      recommendedAgeBand: '9-11',
      labelVi: 'Sơ cấp mở rộng (CEFR A2 · 9–11 tuổi)',
      labelEn: 'Elementary (CEFR A2 · Ages 9–11)',
      summaryVi:
        'Nền tảng từ vựng và thì quá khứ tốt; sẵn sàng khám phá khoa học, vũ trụ, du lịch và AI Roleplay.',
      summaryEn:
        'Solid core grammar; ready for space, travel, science topics, and guided AI Roleplay.',
    };
  }
  if (score <= 6) {
    return {
      cefrLevel: 'B1',
      recommendedAgeBand: '12-14',
      labelVi: 'Trung cấp ứng dụng (CEFR B1 · 12–14 tuổi)',
      labelEn: 'Intermediate (CEFR B1 · Ages 12–14)',
      summaryVi:
        'Tư duy ngữ cảnh vững; nên tăng tốc với chủ đề công nghệ số, sức khỏe tinh thần và hội thoại thực tế.',
      summaryEn:
        'Strong contextual comprehension; ready for digital tech, mindset, and real-world dialogues.',
    };
  }
  return {
    cefrLevel: 'B2',
    recommendedAgeBand: '15-18',
    labelVi: 'Học thuật & Tranh biện (CEFR B2–C1 · 15–18 tuổi)',
    labelEn: 'Advanced Academic (CEFR B2–C1 · Ages 15–18)',
    summaryVi:
      'Khả năng đọc hiểu và từ vựng học thuật xuất sắc; phù hợp luyện tranh biện, kinh tế xanh và viết luận.',
    summaryEn:
      'Excellent academic vocabulary and nuance; ready for climate economy, debate, and career fluency.',
  };
}

export function QuickPlacementModal({
  open,
  learner,
  packages,
  isVi,
  onClose,
  onApplyRecommendation,
  onCompleted,
}: QuickPlacementModalProps) {
  const [questionIndex, setQuestionIndex] = useState(0);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [score, setScore] = useState(0);
  const [finished, setFinished] = useState(false);
  const [speaking, setSpeaking] = useState(false);

  useEffect(() => {
    if (!open) {
      stopSpeaking();
      return;
    }
    setQuestionIndex(0);
    setSelectedId(null);
    setScore(0);
    setFinished(false);
  }, [open]);

  const currentQuestion = PLACEMENT_QUESTIONS[questionIndex];

  const speakPrompt = (text: string, slow = false) => {
    stopSpeaking();
    setSpeaking(true);
    const voicePref = loadVoiceSelection(learner.id, 'en');
    speakText({
      text,
      locale: 'en',
      rate: slow ? 0.75 : 0.95,
      accent: voicePref?.accent ?? getDefaultAccentForLocale('en'),
      onEnd: () => setSpeaking(false),
      onError: () => setSpeaking(false),
    });
  };

  useEffect(() => {
    if (!open || finished || !currentQuestion?.spokenText) return;
    void speakPrompt(currentQuestion.spokenText);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, questionIndex, finished]);

  const outcome = useMemo(() => computePlacementOutcome(score), [score]);

  const recommendedPackage = useMemo(() => {
    return (
      packages.find((p) => p.ageBand.includes(outcome.recommendedAgeBand)) ??
      packages[0] ??
      null
    );
  }, [packages, outcome.recommendedAgeBand]);

  const handleSelectOption = (optionId: string) => {
    if (selectedId || !currentQuestion) return;
    setSelectedId(optionId);
    const correct = optionId === currentQuestion.correctId;
    if (correct) {
      playSuccessChime();
      setScore((s) => s + 1);
    } else {
      playGentleTryAgain();
    }
  };

  const handleNext = () => {
    stopSpeaking();
    if (questionIndex + 1 >= PLACEMENT_QUESTIONS.length) {
      const finalScore = score;
      const finalOutcome = computePlacementOutcome(finalScore);
      savePlacementResult(learner.id, {
        recommendedAgeBand: finalOutcome.recommendedAgeBand,
        cefrLevel: finalOutcome.cefrLevel,
        score: finalScore,
        total: PLACEMENT_QUESTIONS.length,
      });
      playCelebrationFanfare();
      setFinished(true);
      onCompleted?.();
    } else {
      setSelectedId(null);
      setQuestionIndex((i) => i + 1);
    }
  };

  const handleRestart = () => {
    setQuestionIndex(0);
    setSelectedId(null);
    setScore(0);
    setFinished(false);
  };

  const progressPct = Math.round(
    ((finished ? PLACEMENT_QUESTIONS.length : questionIndex) /
      PLACEMENT_QUESTIONS.length) *
      100
  );

  return (
    <Modal
      open={open}
      onClose={onClose}
      sizeClassName="max-w-xl"
      title={isVi ? 'Kiểm tra xếp lớp nhanh (3 phút)' : 'Quick 3-Minute Placement Check'}
      description={
        isVi
          ? `8 câu hỏi đa kỹ năng từ Pre-A1 đến B2 để gợi ý đúng lộ trình cho ${learner.nickname}.`
          : `8 progressive questions (Pre-A1 to B2) to recommend the best level for ${learner.nickname}.`
      }
      closeLabel={isVi ? 'Đóng' : 'Close'}
    >
      {finished ? (
        <div className="py-3 space-y-6">
          <div className="surface-muted rounded-2xl p-6 border border-hairline text-center space-y-3">
            <div className="inline-flex items-center justify-center w-12 h-12 rounded-2xl bg-accent-soft text-accent">
              <GraduationCap className="w-6 h-6" aria-hidden="true" />
            </div>
            <p className="text-xs font-semibold text-accent tabular-nums">
              {isVi ? 'Kết quả đề xuất' : 'Recommended Level'} · {score}/
              {PLACEMENT_QUESTIONS.length}
            </p>
            <h3 className="text-xl font-bold text-strong">
              {isVi ? outcome.labelVi : outcome.labelEn}
            </h3>
            <p className="text-sm text-muted leading-relaxed max-w-md mx-auto">
              {isVi ? outcome.summaryVi : outcome.summaryEn}
            </p>
          </div>

          {recommendedPackage && (
            <div className="p-4 rounded-xl border border-hairline surface-base flex items-center justify-between gap-3">
              <div className="min-w-0">
                <p className="text-xs text-subtle">
                  {isVi ? 'Chuyên đề khởi đầu gợi ý' : 'Recommended starting unit'}
                </p>
                <p className="text-sm font-bold text-strong truncate">
                  {recommendedPackage.titles[isVi ? 'vi' : 'en'] ||
                    recommendedPackage.titles.vi ||
                    recommendedPackage.titles.en}
                </p>
              </div>
              <span className="text-xs font-semibold text-accent whitespace-nowrap tabular-nums">
                {outcome.cefrLevel}
              </span>
            </div>
          )}

          <div className="flex flex-wrap items-center justify-between gap-2.5 pt-2 border-t border-hairline">
            <Button
              variant="ghost"
              size="md"
              icon={<RotateCcw className="w-4 h-4" />}
              onClick={handleRestart}
            >
              {isVi ? 'Làm lại' : 'Retake'}
            </Button>
            <div className="flex flex-wrap items-center gap-2">
              <Button variant="secondary" size="lg" onClick={onClose}>
                {isVi ? 'Giữ lộ trình cũ' : 'Keep current'}
              </Button>
              <Button
                variant="primary"
                size="lg"
                icon={<Compass className="w-4 h-4" />}
                onClick={() => {
                  onApplyRecommendation(
                    outcome.recommendedAgeBand,
                    recommendedPackage?.id
                  );
                  onClose();
                }}
              >
                {isVi ? 'Áp dụng & Học ngay' : 'Apply & Start Unit'}
              </Button>
            </div>
          </div>
        </div>
      ) : currentQuestion ? (
        <div className="space-y-5 pt-1">
          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs text-muted tabular-nums">
              <span className="font-semibold text-strong">
                {isVi ? `Câu ${questionIndex + 1}` : `Question ${questionIndex + 1}`} /{' '}
                {PLACEMENT_QUESTIONS.length}
              </span>
              <span>
                {currentQuestion.kind === 'listen'
                  ? isVi
                    ? 'Nghe hiểu'
                    : 'Listening'
                  : currentQuestion.kind === 'vocab'
                    ? isVi
                      ? 'Từ vựng ngữ cảnh'
                      : 'Vocabulary'
                    : isVi
                      ? 'Cấu trúc & Diễn đạt'
                      : 'Grammar & Nuance'}
              </span>
            </div>
            <div className="h-1.5 rounded-full surface-muted-strong overflow-hidden">
              <div
                className="h-full rounded-full bg-accent-solid transition-all duration-200"
                style={{ width: `${Math.max(10, progressPct)}%` }}
              />
            </div>
          </div>

          <div className="surface-muted rounded-2xl p-5 border border-hairline space-y-3">
            <p className="text-xs font-medium text-subtle">
              {isVi ? currentQuestion.promptVi : currentQuestion.promptEn}
            </p>
            <p className="text-base sm:text-lg font-semibold text-strong leading-relaxed">
              {currentQuestion.stem}
            </p>
            {currentQuestion.spokenText && (
              <div className="flex flex-wrap items-center gap-2 pt-1">
                <Button
                  variant="secondary"
                  size="md"
                  icon={<Volume2 className="w-4 h-4" />}
                  onClick={() => void speakPrompt(currentQuestion.spokenText!, false)}
                  disabled={speaking}
                >
                  {isVi ? 'Nghe chuẩn' : 'Normal speed'}
                </Button>
                <Button
                  variant="ghost"
                  size="md"
                  icon={<Headphones className="w-4 h-4" />}
                  onClick={() => void speakPrompt(currentQuestion.spokenText!, true)}
                  disabled={speaking}
                >
                  {isVi ? 'Nghe chậm 0.75x' : 'Slow 0.75x'}
                </Button>
              </div>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {currentQuestion.options.map((opt) => {
              const picked = selectedId === opt.id;
              const isCorrect = opt.id === currentQuestion.correctId;
              let stateClass =
                'border-hairline surface-base hover:border-hairline-strong';
              if (selectedId) {
                if (isCorrect) {
                  stateClass = 'border-success bg-success-soft text-success';
                } else if (picked && !isCorrect) {
                  stateClass = 'border-danger bg-danger-soft text-danger';
                } else {
                  stateClass = 'border-hairline surface-muted opacity-65';
                }
              }

              return (
                <button
                  key={opt.id}
                  type="button"
                  disabled={Boolean(selectedId)}
                  onClick={() => handleSelectOption(opt.id)}
                  className={`px-4 py-3 rounded-xl border text-left text-sm font-semibold transition-colors cursor-pointer disabled:cursor-default flex items-center justify-between gap-2 ${stateClass}`}
                >
                  <span>{opt.label}</span>
                  {selectedId && isCorrect && (
                    <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
                  )}
                </button>
              );
            })}
          </div>

          {selectedId && (
            <div className="flex items-center justify-between gap-3 pt-2 border-t border-hairline">
              <p
                className={`text-xs font-semibold ${
                  selectedId === currentQuestion.correctId
                    ? 'text-success'
                    : 'text-muted'
                }`}
              >
                {selectedId === currentQuestion.correctId
                  ? isVi
                    ? 'Chính xác!'
                    : 'Correct!'
                  : isVi
                    ? 'Đã ghi nhận câu trả lời — tiếp tục nhé.'
                    : 'Answer recorded — let’s continue.'}
              </p>
              <Button
                variant="primary"
                size="lg"
                iconRight={<ArrowRight className="w-4 h-4" />}
                onClick={handleNext}
              >
                {questionIndex + 1 >= PLACEMENT_QUESTIONS.length
                  ? isVi
                    ? 'Xem kết quả xếp lớp'
                    : 'View placement result'
                  : isVi
                    ? 'Câu tiếp theo'
                    : 'Next question'}
              </Button>
            </div>
          )}
        </div>
      ) : null}
    </Modal>
  );
}
