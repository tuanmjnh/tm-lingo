'use client';

import { useState } from 'react';
import {
  Info,
  MessageSquare,
  PenTool,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import type {
  LearnerGoalPreferences,
  LearnerProfile,
  LearningGoalCatalogItem,
  ResolvedLearnerExperience,
} from '@/packages/contracts/types';
import { LEARNING_LEVEL_LABELS } from '@/lib/experienceProfile';
import { tryChromeLocalProofread } from '@/lib/chromeLocalAi';
import { Button } from '@/components/tm-ui/Button';
import { AiRoleplayPractice } from '@/components/experiences/AiRoleplayPractice';
import { AiWritingCoach } from '@/components/experiences/AiWritingCoach';

type TutorMode = 'writing' | 'roleplay' | 'proofread';

interface HighSchoolTutorWorkspaceProps {
  learner: LearnerProfile;
  experience: ResolvedLearnerExperience;
  goalPrefs: LearnerGoalPreferences;
  goalCatalog: LearningGoalCatalogItem[];
  interfaceLocale: string;
  onWordSaved?: () => void;
}

export function HighSchoolTutorWorkspace({
  learner,
  experience,
  goalPrefs,
  goalCatalog,
  interfaceLocale,
  onWordSaved,
}: HighSchoolTutorWorkspaceProps) {
  const isVi = interfaceLocale === 'vi';
  const [mode, setMode] = useState<TutorMode>('writing');
  const [draftText, setDraftText] = useState('');
  const [proofreadResult, setProofreadResult] = useState<string | null>(null);
  const [proofreadNote, setProofreadNote] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const primaryGoal = goalCatalog.find(
    (g) => g.goalId === goalPrefs.primaryGoalId
  );
  const levelInfo = LEARNING_LEVEL_LABELS[experience.learningLevel];

  const handleQuickProofread = async () => {
    const clean = draftText.trim();
    if (!clean) return;
    setBusy(true);
    setProofreadResult(null);
    setProofreadNote(null);
    try {
      const localCheck = await tryChromeLocalProofread(clean);
      if (localCheck?.correctedInput) {
        setProofreadResult(localCheck.correctedInput);
        setProofreadNote(
          isVi
            ? 'Đã kiểm tra trực tiếp trên thiết bị bằng Chrome Built-in AI.'
            : 'Checked on-device using Chrome Built-in AI.'
        );
      } else {
        setProofreadNote(
          isVi
            ? 'Trình duyệt hiện chưa bật Chrome Built-in AI Proofreader. Bạn có thể chuyển sang tab "Chấm bài & Gợi ý viết" để nhận phân tích đầy đủ theo tiêu chí.'
            : 'On-device Chrome Proofreader is unavailable on this browser. Switch to "Writing & Rubric Coach" for full structured review.'
        );
      }
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-4">
      <section className="glass rounded-2xl p-4 sm:p-5 border border-hairline space-y-3">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="space-y-1">
            <h2 className="text-sm font-medium text-strong flex items-center gap-1.5">
              <Sparkles className="w-4 h-4 text-accent" aria-hidden="true" />
              <span>{isVi ? 'Không gian AI Tutor' : 'AI Tutor Workspace'}</span>
            </h2>
            <p className="text-xs text-muted">
              {[
                `${levelInfo.cefr} (${isVi ? levelInfo.vi : levelInfo.en})`,
                primaryGoal
                  ? `${isVi ? 'Mục tiêu chính' : 'Primary goal'}: ${
                      isVi ? primaryGoal.labels.vi : primaryGoal.labels.en
                    }`
                  : null,
              ]
                .filter(Boolean)
                .join(' · ')}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            <Button
              variant={mode === 'writing' ? 'primary' : 'secondary'}
              size="sm"
              icon={<PenTool className="w-3.5 h-3.5" aria-hidden="true" />}
              onClick={() => setMode('writing')}
            >
              {isVi ? 'Chấm bài & Gợi ý viết' : 'Writing & Rubric'}
            </Button>
            <Button
              variant={mode === 'roleplay' ? 'primary' : 'secondary'}
              size="sm"
              icon={<MessageSquare className="w-3.5 h-3.5" aria-hidden="true" />}
              onClick={() => setMode('roleplay')}
            >
              {isVi ? 'Luyện nói & Phản xạ' : 'Speaking Roleplay'}
            </Button>
            <Button
              variant={mode === 'proofread' ? 'primary' : 'secondary'}
              size="sm"
              icon={<ShieldCheck className="w-3.5 h-3.5" aria-hidden="true" />}
              onClick={() => setMode('proofread')}
            >
              {isVi ? 'Soát lỗi nhanh (On-device)' : 'Quick Local Check'}
            </Button>
          </div>
        </div>

        <p className="notice text-[11.5px] flex items-start gap-2">
          <Info className="w-3.5 h-3.5 shrink-0 mt-0.5 text-accent" aria-hidden="true" />
          <span>
            {isVi
              ? 'Phản hồi AI chỉ mang tính hỗ trợ học tập và ước lượng — không phải điểm thi IELTS/TOEIC chính thức. Không nhập thông tin cá nhân nhạy cảm vào nội dung luyện tập.'
              : 'AI feedback is for learning guidance only and is not an official IELTS or TOEIC score. Avoid sharing personal information in practice prompts.'}
          </span>
        </p>
      </section>

      {mode === 'writing' && (
        <AiWritingCoach learner={learner} onWordSaved={onWordSaved} />
      )}

      {mode === 'roleplay' && (
        <AiRoleplayPractice learner={learner} onWordSaved={onWordSaved} />
      )}

      {mode === 'proofread' && (
        <section className="glass rounded-2xl p-4 sm:p-5 border border-hairline space-y-3">
          <div className="space-y-1">
            <h3 className="text-xs sm:text-sm font-medium text-strong">
              {isVi
                ? 'Soát ngữ pháp & diễn đạt trực tiếp trên thiết bị'
                : 'On-device Grammar & Clarity Check'}
            </h3>
            <p className="text-xs text-muted">
              {isVi
                ? 'Dán 1–5 câu viết học thuật hoặc đoạn tóm tắt để kiểm tra lỗi chính tả và ngữ pháp tức thì.'
                : 'Paste 1–5 sentences of academic writing or summary notes for instant grammar checking.'}
            </p>
          </div>

          <textarea
            rows={4}
            maxLength={1200}
            value={draftText}
            onChange={(e) => setDraftText(e.target.value)}
            placeholder={
              isVi
                ? 'Nhập đoạn tiếng Anh cần soát lỗi...'
                : 'Enter an English paragraph to check...'
            }
            className="field"
          />

          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] text-subtle tabular-nums">
              {draftText.length}/1200
            </span>
            <Button
              variant="primary"
              size="md"
              disabled={busy || !draftText.trim()}
              onClick={() => void handleQuickProofread()}
            >
              {busy
                ? isVi
                  ? 'Đang kiểm tra...'
                  : 'Checking...'
                : isVi
                  ? 'Kiểm tra nhanh'
                  : 'Run quick check'}
            </Button>
          </div>

          {proofreadNote && <p className="notice text-xs">{proofreadNote}</p>}
          {proofreadResult && (
            <div className="surface-muted rounded-xl p-3.5 border border-hairline space-y-1">
              <p className="text-[11px] font-medium text-accent">
                {isVi ? 'Bản gợi ý chỉnh sửa' : 'Suggested revision'}
              </p>
              <p className="text-xs text-strong leading-relaxed whitespace-pre-wrap">
                {proofreadResult}
              </p>
            </div>
          )}
        </section>
      )}
    </div>
  );
}
