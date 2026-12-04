'use client';

import { useMemo, useState } from 'react';
import {
  BookmarkPlus,
  Check,
  CheckCircle2,
  Cpu,
  Loader2,
  PenTool,
  RotateCcw,
  Sparkles,
  Volume2,
} from 'lucide-react';
import type {
  LearnerProfile,
  WritingCoachReviewResult,
} from '@/packages/contracts/types';
import { apiClient } from '@/lib/apiClient';
import { speakText, stopSpeaking } from '@/lib/audio/speechPlayer';
import { playSuccessChime } from '@/lib/audio/soundEffects';
import { tryChromeLocalProofread } from '@/lib/chromeLocalAi';
import { recordLearnerActivity, recordWordReplay } from '@/lib/learnerRewards';
import { Button } from '@/components/tm-ui/Button';

interface AiWritingCoachProps {
  learner: LearnerProfile;
  onWordSaved?: () => void;
}

interface WritingPromptItem {
  id: string;
  ageBands: string[];
  targetCefr: string;
  titleVi: string;
  titleEn: string;
  instructionVi: string;
  instructionEn: string;
  targetWords: string[];
  starterHint: string;
}

const WRITING_PROMPTS: WritingPromptItem[] = [
  {
    id: 'space-diary',
    ageBands: ['9-11', '12-14'],
    targetCefr: 'CEFR A2',
    titleVi: 'Nhật Ký 1 Ngày Trên Trạm Vũ Trụ',
    titleEn: 'A Day Aboard the Space Station',
    instructionVi:
      'Viết 3–5 câu bằng tiếng Anh kể về việc em quan sát hành tinh và sống trong môi trường ít trọng lực.',
    instructionEn:
      'Write 3–5 sentences describing what you see from orbit and how you live with low gravity.',
    targetWords: ['astronaut', 'planet', 'telescope', 'gravity', 'orbit'],
    starterHint:
      'Today I looked through the telescope and saw our blue planet from orbit...',
  },
  {
    id: 'city-travel',
    ageBands: ['9-11', '12-14'],
    targetCefr: 'CEFR A2',
    titleVi: 'Chuyến Tham Quan Thành Phố Đáng Nhớ',
    titleEn: 'A Memorable City Exploration',
    instructionVi:
      'Viết đoạn ngắn kể về một bảo tàng, cây cầu hoặc lễ hội mà em muốn ghé thăm cùng gia đình.',
    instructionEn:
      'Write a short paragraph about a museum, bridge, or festival you would love to visit.',
    targetWords: ['museum', 'compass', 'passport', 'bridge', 'festival'],
    starterHint:
      'Last weekend I visited a famous museum near the old river bridge...',
  },
  {
    id: 'hackathon-idea',
    ageBands: ['12-14', '15-18'],
    targetCefr: 'CEFR B1',
    titleVi: 'Giới Thiệu Bản Mẫu Ứng Dụng Hữu Ích',
    titleEn: 'Pitching a Helpful Student App Prototype',
    instructionVi:
      'Viết 4–6 câu trình bày một ứng dụng em muốn xây dựng và cách ứng dụng tôn trọng quyền riêng tư.',
    instructionEn:
      'Write 4–6 sentences describing an app prototype you want to build and how it protects privacy.',
    targetWords: ['prototype', 'algorithm', 'privacy', 'automation', 'cybersecurity'],
    starterHint:
      'My team designed a study prototype that uses a simple algorithm while protecting privacy...',
  },
  {
    id: 'mindful-balance',
    ageBands: ['12-14', '15-18'],
    targetCefr: 'CEFR B1',
    titleVi: 'Cân Bằng Học Tập & Tinh Thần Tích Cực',
    titleEn: 'Balancing Study Habits & Resilience',
    instructionVi:
      'Chia sẻ cách em sắp xếp ưu tiên việc học, giữ sự tò mò và vượt qua áp lực thi cử.',
    instructionEn:
      'Share how you prioritize study tasks, stay curious, and build resilience before exams.',
    targetWords: ['resilience', 'prioritize', 'mindfulness', 'curiosity', 'balance'],
    starterHint:
      'When school weeks get busy, I prioritize my main tasks and practice balance...',
  },
  {
    id: 'green-economy',
    ageBands: ['15-18'],
    targetCefr: 'CEFR B2',
    titleVi: 'Đề Xuất Năng Lượng Xanh Cho Đô Thị',
    titleEn: 'Green Infrastructure Proposal for Cities',
    instructionVi:
      'Viết một đoạn lập luận ngắn (5–7 câu) về cách chính sách khuyến khích năng lượng tái tạo giúp giảm phát thải.',
    instructionEn:
      'Write a concise persuasive paragraph (5–7 sentences) on how renewable incentives mitigate urban emissions.',
    targetWords: ['renewable', 'mitigate', 'infrastructure', 'incentive', 'biodiversity'],
    starterHint:
      'Modern cities can mitigate emissions faster when green infrastructure is paired with practical incentives...',
  },
  {
    id: 'debate-opener',
    ageBands: ['15-18'],
    targetCefr: 'CEFR B2–C1',
    titleVi: 'Mở Bài Tranh Biện: Kỹ Năng Thích Ứng Thời AI',
    titleEn: 'Debate Opening: Adaptability in the AI Era',
    instructionVi:
      'Trình bày quan điểm và phản biện 1 ý kiến trái chiều về giá trị của tư duy phản biện & sự thích ứng.',
    instructionEn:
      'Articulate your thesis and address one counterargument about human adaptability alongside AI.',
    targetWords: ['articulate', 'counterargument', 'credibility', 'adaptability', 'entrepreneur'],
    starterHint:
      'While a common counterargument claims automation replaces entry-level roles, adaptability and credibility remain decisive...',
  },
];

export function AiWritingCoach({ learner, onWordSaved }: AiWritingCoachProps) {
  const isVi = learner.preferences.interfaceLocale === 'vi';
  const explanationLocale = learner.preferences.explanationLocale || (isVi ? 'vi' : 'en');

  const availablePrompts = useMemo(() => {
    const matched = WRITING_PROMPTS.filter((p) =>
      p.ageBands.includes(learner.ageBand)
    );
    return matched.length > 0 ? matched : WRITING_PROMPTS;
  }, [learner.ageBand]);

  const [selectedPromptId, setSelectedPromptId] = useState(
    () => availablePrompts[0]?.id ?? WRITING_PROMPTS[0].id
  );
  const activePrompt =
    availablePrompts.find((p) => p.id === selectedPromptId) ?? availablePrompts[0];

  const [draft, setDraft] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [localProofHint, setLocalProofHint] = useState<string | null>(null);
  const [review, setReview] = useState<WritingCoachReviewResult | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [savedUpgrades, setSavedUpgrades] = useState<Record<string, boolean>>({});

  const wordCount = useMemo(
    () => draft.trim().split(/\s+/).filter(Boolean).length,
    [draft]
  );

  const usedTargetWords = useMemo(() => {
    const lower = draft.toLowerCase();
    return activePrompt.targetWords.filter((w) =>
      lower.includes(w.toLowerCase())
    );
  }, [draft, activePrompt.targetWords]);

  const insertWordIntoDraft = (word: string) => {
    setDraft((prev) => {
      const trimmed = prev.trimEnd();
      if (!trimmed) return word + ' ';
      return `${trimmed} ${word} `;
    });
  };

  const handleSubmitReview = async () => {
    const clean = draft.trim();
    if (clean.length < 10) {
      setErrorMsg(
        isVi
          ? 'Hãy viết ít nhất 1–2 câu tiếng Anh (tối thiểu 10 ký tự) để AI Coach chấm bài nhé.'
          : 'Please write at least 1–2 English sentences (10+ characters) before requesting feedback.'
      );
      return;
    }

    setSubmitting(true);
    setErrorMsg(null);
    setLocalProofHint(null);

    try {
      // Optional instant on-device proofread via Chrome Built-in AI if ready
      const localProof = await tryChromeLocalProofread(clean).catch(() => null);
      if (localProof?.correctedInput && localProof.correctedInput !== clean) {
        setLocalProofHint(localProof.correctedInput);
      }

      const res = await apiClient.reviewWriting({
        promptTitle: activePrompt.titleEn,
        promptInstruction: activePrompt.instructionEn,
        ageBand: learner.ageBand,
        targetCefr: activePrompt.targetCefr,
        explanationLocale,
        studentText: clean,
        targetWords: activePrompt.targetWords,
      });

      setReview(res);
      playSuccessChime();
      recordLearnerActivity(learner.id, {
        kind: 'practice',
        sourceId: `writing:${activePrompt.id}`,
        wordsCount: Math.max(2, usedTargetWords.length + 2),
      });
      onWordSaved?.();
    } catch (err) {
      setErrorMsg(
        err instanceof Error
          ? err.message
          : isVi
            ? 'Chưa thể chấm bài lúc này. Vui lòng thử lại.'
            : 'Unable to review your draft right now. Please try again.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleSaveUpgrade = (
    term: string,
    meaningVi: string,
    meaningEn: string
  ) => {
    const wordKey = `writing:${term.trim().toLowerCase()}`;
    recordWordReplay(learner.id, wordKey, term, 'en', {
      meaningVi,
      meaningEn,
      sourceTag: isVi ? 'Luyện viết AI Coach' : 'AI Writing Coach',
    });
    playSuccessChime();
    setSavedUpgrades((prev) => ({ ...prev, [term]: true }));
    onWordSaved?.();
  };

  return (
    <section
      aria-label={isVi ? 'Luyện viết AI Coach' : 'AI Writing Coach'}
      className="surface-card rounded-2xl p-5 sm:p-6 space-y-5"
    >
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 pb-4 border-b border-hairline">
        <div className="space-y-1">
          <p className="text-xs text-subtle tabular-nums">
            {activePrompt.targetCefr} ·{' '}
            {isVi ? 'Viết đoạn ngắn & nâng cấp diễn đạt' : 'Short Paragraph & Expression Upgrade'}
          </p>
          <h2 className="text-lg sm:text-xl font-bold text-strong tracking-tight inline-flex items-center gap-2">
            <PenTool className="w-5 h-5 text-accent" aria-hidden="true" />
            <span>{isVi ? 'Luyện viết cùng AI Coach' : 'AI Writing Coach'}</span>
          </h2>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {availablePrompts.map((p) => {
            const active = p.id === activePrompt.id;
            return (
              <button
                key={p.id}
                type="button"
                onClick={() => {
                  setSelectedPromptId(p.id);
                  setReview(null);
                  setLocalProofHint(null);
                  setErrorMsg(null);
                }}
                className={`px-3 py-1.5 rounded-lg border text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                  active
                    ? 'border-accent bg-accent-soft text-accent'
                    : 'border-hairline surface-muted text-muted hover:text-strong'
                }`}
              >
                {isVi ? p.titleVi : p.titleEn}
              </button>
            );
          })}
        </div>
      </div>

      {/* Prompt brief + Interactive Target Vocabulary Inserter */}
      <div className="rounded-xl border border-hairline surface-muted p-4 space-y-3">
        <div className="space-y-1">
          <p className="text-sm font-bold text-strong">
            {isVi ? activePrompt.titleVi : activePrompt.titleEn}
          </p>
          <p className="text-xs text-muted leading-relaxed">
            {isVi ? activePrompt.instructionVi : activePrompt.instructionEn}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span className="text-[11px] text-subtle">
            {isVi ? 'Chạm để chèn từ chủ đề:' : 'Tap to insert topic words:'}
          </span>
          {activePrompt.targetWords.map((word) => {
            const used = usedTargetWords.includes(word);
            return (
              <button
                key={word}
                type="button"
                onClick={() => insertWordIntoDraft(word)}
                className={`px-2.5 py-1 rounded-lg border text-xs font-semibold transition-colors cursor-pointer inline-flex items-center gap-1 ${
                  used
                    ? 'border-success bg-success-soft text-success'
                    : 'border-hairline surface-base text-strong hover:border-accent'
                }`}
              >
                {used && <Check className="w-3 h-3" aria-hidden="true" />}
                <span>{word}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Writing Textarea */}
      <div className="space-y-2.5">
        <textarea
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          maxLength={1200}
          rows={5}
          placeholder={activePrompt.starterHint}
          aria-label={isVi ? 'Bài viết tiếng Anh của bạn' : 'Your English writing draft'}
          className="field w-full p-3.5 text-sm leading-relaxed resize-y"
        />

        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3 text-xs text-subtle tabular-nums">
            <span>
              {wordCount} {isVi ? 'từ' : 'words'}
            </span>
            <span aria-hidden="true">·</span>
            <span>
              {usedTargetWords.length}/{activePrompt.targetWords.length}{' '}
              {isVi ? 'từ chủ đề' : 'target words'}
            </span>
          </div>

          <div className="flex items-center gap-2">
            {draft.trim() && (
              <Button
                variant="ghost"
                size="md"
                icon={<RotateCcw className="w-3.5 h-3.5" />}
                onClick={() => {
                  setDraft('');
                  setReview(null);
                  setLocalProofHint(null);
                  setErrorMsg(null);
                }}
              >
                {isVi ? 'Viết lại' : 'Reset'}
              </Button>
            )}
            <Button
              variant="primary"
              size="lg"
              disabled={submitting}
              icon={
                submitting ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Sparkles className="w-4 h-4" />
                )
              }
              onClick={() => void handleSubmitReview()}
            >
              {submitting
                ? isVi
                  ? 'Đang chấm bài...'
                  : 'Reviewing...'
                : isVi
                  ? 'Chấm bài & Gợi ý nâng cấp'
                  : 'Get AI Coaching'}
            </Button>
          </div>
        </div>

        {errorMsg && <p className="text-xs font-medium text-danger">{errorMsg}</p>}
      </div>

      {/* Instant On-device Proofreader Banner (Chrome Local AI) */}
      {localProofHint && (
        <div className="rounded-xl border border-hairline surface-muted p-3.5 space-y-1">
          <p className="text-xs font-semibold text-accent inline-flex items-center gap-1.5">
            <Cpu className="w-3.5 h-3.5" aria-hidden="true" />
            <span>
              {isVi
                ? 'Sửa lỗi chính tả nhanh trên máy (Chrome AI)'
                : 'Instant On-Device Proofread (Chrome AI)'}
            </span>
          </p>
          <p className="text-xs text-strong leading-relaxed">{localProofHint}</p>
        </div>
      )}

      {/* Structured Coaching Feedback */}
      {review && (
        <div className="rounded-2xl border border-hairline surface-muted p-5 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-hairline">
            <div className="space-y-0.5">
              <p className="text-xs text-subtle tabular-nums">
                {review.cefrEstimate} · {review.score}/100
              </p>
              <p className="text-sm font-bold text-strong">{review.summaryFeedback}</p>
            </div>
            <div className="text-2xl font-bold text-accent tabular-nums">
              {review.score}
              <span className="text-xs font-normal text-subtle">/100</span>
            </div>
          </div>

          {/* Polished Natural Version + Listen */}
          <div className="rounded-xl border border-hairline surface-base p-4 space-y-2">
            <div className="flex items-center justify-between gap-2">
              <p className="text-xs font-semibold text-strong">
                {isVi ? 'Bản diễn đạt tự nhiên gợi ý' : 'Polished Natural Version'}
              </p>
              <Button
                variant="ghost"
                size="sm"
                icon={<Volume2 className="w-3.5 h-3.5" />}
                onClick={() => {
                  stopSpeaking();
                  speakText({ text: review.correctedText, locale: 'en', rate: 0.95 });
                }}
              >
                {isVi ? 'Nghe đọc mẫu' : 'Listen'}
              </Button>
            </div>
            <p className="text-sm text-strong leading-relaxed">
              {review.correctedText}
            </p>
          </div>

          {/* Strengths & Improvements */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {review.strengths.length > 0 && (
              <div className="space-y-1.5">
                <p className="text-xs font-bold text-success inline-flex items-center gap-1.5">
                  <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{isVi ? 'Điểm mạnh' : 'Strengths'}</span>
                </p>
                <ul className="space-y-1 text-xs text-muted leading-relaxed list-disc pl-4">
                  {review.strengths.map((s, idx) => (
                    <li key={idx}>{s}</li>
                  ))}
                </ul>
              </div>
            )}
            {review.improvements.length > 0 && (
              <div className="space-y-1.5">
                <p className="text-xs font-bold text-strong">
                  {isVi ? 'Gợi ý cải thiện' : 'Next Improvements'}
                </p>
                <ul className="space-y-1 text-xs text-muted leading-relaxed list-disc pl-4">
                  {review.improvements.map((tip, idx) => (
                    <li key={idx}>{tip}</li>
                  ))}
                </ul>
              </div>
            )}
          </div>

          {/* Upgraded Vocabulary Cards with 1-click Save to SRS */}
          {review.upgradedVocabulary.length > 0 && (
            <div className="space-y-2.5 pt-3 border-t border-hairline">
              <p className="text-xs font-bold text-strong">
                {isVi
                  ? 'Nâng cấp từ vựng (lưu ngay vào sổ SRS)'
                  : 'Vocabulary Upgrades (save to SRS notebook)'}
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {review.upgradedVocabulary.map((u, idx) => {
                  const saved = Boolean(savedUpgrades[u.upgraded]);
                  return (
                    <div
                      key={`${u.upgraded}-${idx}`}
                      className="rounded-xl border border-hairline surface-base p-3 flex items-start justify-between gap-2.5"
                    >
                      <div className="min-w-0 space-y-0.5">
                        <p className="text-xs text-subtle line-through truncate">
                          {u.original}
                        </p>
                        <p className="text-sm font-bold text-accent truncate">
                          {u.upgraded}
                        </p>
                        <p className="text-xs text-muted">
                          {isVi ? u.meaningVi : u.meaningEn}
                        </p>
                      </div>
                      <Button
                        variant={saved ? 'secondary' : 'ghost'}
                        size="sm"
                        disabled={saved}
                        icon={
                          saved ? (
                            <Check className="w-3.5 h-3.5" />
                          ) : (
                            <BookmarkPlus className="w-3.5 h-3.5" />
                          )
                        }
                        onClick={() =>
                          handleSaveUpgrade(u.upgraded, u.meaningVi, u.meaningEn)
                        }
                      >
                        {saved
                          ? isVi
                            ? 'Đã lưu'
                            : 'Saved'
                          : isVi
                            ? 'Lưu SRS'
                            : 'Save'}
                      </Button>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      )}
    </section>
  );
}
