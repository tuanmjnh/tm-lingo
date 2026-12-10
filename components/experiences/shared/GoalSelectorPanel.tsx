'use client';

import { useMemo, useState } from 'react';
import { Check, CheckCircle2, Globe2, Sparkles, Target } from 'lucide-react';
import type {
  LearnerGoalPreferences,
  LearnerLearningGoal,
  LearningGoalCatalogItem,
  LearningGoalId,
  LearningLevel,
  LocaleConfig,
} from '@/packages/contracts/types';
import {
  LEARNING_LEVEL_LABELS,
  LEARNING_LEVEL_ORDER,
  getSupportedTargetLocales,
  learnerGoalPreferencesSchema,
} from '@/lib/experienceProfile';
import { Button } from '@/components/tm-ui/Button';
import { Select } from '@/components/tm-ui/Select';

interface GoalSelectorPanelProps {
  interfaceLocale: string;
  goalCatalog: LearningGoalCatalogItem[];
  goalPrefs: LearnerGoalPreferences;
  languages: LocaleConfig[];
  currentLearningLocale: string;
  gradeLevel?: number | null;
  onSave: (next: LearnerGoalPreferences) => Promise<void> | void;
  onChangeLearningLocale?: (locale: string) => Promise<void> | void;
  compact?: boolean;
}

export function GoalSelectorPanel({
  interfaceLocale,
  goalCatalog,
  goalPrefs,
  languages,
  currentLearningLocale,
  gradeLevel,
  onSave,
  onChangeLearningLocale,
  compact = false,
}: GoalSelectorPanelProps) {
  const isVi = interfaceLocale === 'vi';
  const [primaryGoalId, setPrimaryGoalId] = useState<LearningGoalId | null>(
    goalPrefs.primaryGoalId
  );
  const [selectedGoalIds, setSelectedGoalIds] = useState<LearningGoalId[]>(
    () =>
      goalPrefs.goals
        .filter((g) => g.status === 'active')
        .map((g) => g.goalId)
  );
  const [proficiencyLevel, setProficiencyLevel] = useState<LearningLevel>(
    goalPrefs.proficiencyLevel
  );
  const [targetBand, setTargetBand] = useState<string>(() => {
    const examGoal = goalPrefs.goals.find(
      (g) => g.goalId === 'ielts' || g.goalId === 'toeic'
    );
    return examGoal?.targetBand ?? '';
  });
  const [targetDate, setTargetDate] = useState<string>(() => {
    const dated = goalPrefs.goals.find((g) => g.targetDate);
    return dated?.targetDate ?? '';
  });
  const [targetLocale, setTargetLocale] = useState<string>(
    currentLearningLocale || 'en'
  );
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const supportedLocales = useMemo(
    () => getSupportedTargetLocales(languages),
    [languages]
  );

  const selectedLocaleConfig = useMemo(
    () => supportedLocales.find((l) => l.locale === targetLocale) ?? null,
    [supportedLocales, targetLocale]
  );

  const toggleGoal = (goalId: LearningGoalId) => {
    setFeedback(null);
    setError(null);
    setSelectedGoalIds((prev) => {
      if (prev.includes(goalId)) {
        const next = prev.filter((id) => id !== goalId);
        if (primaryGoalId === goalId) {
          setPrimaryGoalId(next[0] ?? null);
        }
        return next;
      }
      const next = [...prev, goalId];
      if (!primaryGoalId) {
        setPrimaryGoalId(goalId);
      }
      return next;
    });
  };

  const makePrimary = (goalId: LearningGoalId) => {
    setFeedback(null);
    setError(null);
    if (!selectedGoalIds.includes(goalId)) {
      setSelectedGoalIds((prev) => [goalId, ...prev]);
    }
    setPrimaryGoalId(goalId);
  };

  const hasExamGoal =
    selectedGoalIds.includes('ielts') || selectedGoalIds.includes('toeic');

  const handleSave = async () => {
    setError(null);
    setFeedback(null);

    if (selectedGoalIds.length === 0) {
      setError(
        isVi
          ? 'Vui lòng chọn ít nhất 1 mục tiêu học.'
          : 'Please select at least one learning goal.'
      );
      return;
    }

    const now = new Date().toISOString();
    const resolvedPrimary =
      primaryGoalId && selectedGoalIds.includes(primaryGoalId)
        ? primaryGoalId
        : selectedGoalIds[0];

    const orderedIds = [
      resolvedPrimary,
      ...selectedGoalIds.filter((id) => id !== resolvedPrimary),
    ];

    const cleanedDate =
      targetDate && /^\d{4}-\d{2}-\d{2}$/.test(targetDate) ? targetDate : null;

    const goals: LearnerLearningGoal[] = orderedIds.map((goalId, index) => {
      const existing = goalPrefs.goals.find((g) => g.goalId === goalId);
      const isExam = goalId === 'ielts' || goalId === 'toeic';
      return {
        goalId,
        priority: index + 1,
        status: 'active',
        targetLocale:
          goalId === 'other_languages' ? targetLocale : existing?.targetLocale,
        targetLevel: proficiencyLevel,
        targetBand: isExam && targetBand.trim() ? targetBand.trim() : undefined,
        targetDate: index === 0 || isExam ? cleanedDate : null,
        createdAt: existing?.createdAt ?? now,
        updatedAt: now,
      };
    });

    const candidate: LearnerGoalPreferences = {
      learnerId: goalPrefs.learnerId,
      primaryGoalId: resolvedPrimary,
      proficiencyLevel,
      goals,
      updatedAt: now,
    };

    const parsed = learnerGoalPreferencesSchema.safeParse(candidate);
    if (!parsed.success) {
      setError(
        isVi
          ? 'Thông tin mục tiêu chưa hợp lệ. Vui lòng kiểm tra lại.'
          : 'Goal settings are invalid. Please double-check your inputs.'
      );
      return;
    }

    setSaving(true);
    try {
      await onSave(parsed.data);
      if (
        onChangeLearningLocale &&
        targetLocale &&
        targetLocale !== currentLearningLocale
      ) {
        await onChangeLearningLocale(targetLocale);
      }
      setFeedback(
        isVi
          ? 'Đã lưu mục tiêu học và đồng bộ ngầm.'
          : 'Learning goals saved and syncing in background.'
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <div>
          <h3 className="text-xs sm:text-sm font-medium text-strong flex items-center gap-1.5">
            <Target className="w-4 h-4 text-accent" aria-hidden="true" />
            <span>
              {isVi
                ? 'Mục tiêu học & trình độ thực tế'
                : 'Learning Goals & Proficiency'}
            </span>
          </h3>
          <p className="text-xs text-muted mt-0.5">
            {isVi
              ? 'Chọn 1 mục tiêu chính và các mục tiêu song song. Trình độ ngoại ngữ luôn tách biệt với khối lớp hiện tại.'
              : 'Pick one primary goal plus optional secondary goals. Language proficiency is always separate from school grade.'}
          </p>
        </div>
        {typeof gradeLevel === 'number' && gradeLevel > 0 && (
          <span className="text-xs text-subtle tabular-nums">
            {isVi ? `Khối lớp hiện tại: Lớp ${gradeLevel}` : `School Grade: Grade ${gradeLevel}`}
          </span>
        )}
      </div>

      {/* 6 Learning Goals Grid */}
      <div
        className={`grid gap-2.5 ${
          compact ? 'grid-cols-1 sm:grid-cols-2' : 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3'
        }`}
      >
        {goalCatalog.map((item) => {
          const isSelected = selectedGoalIds.includes(item.goalId);
          const isPrimary = primaryGoalId === item.goalId;
          const label = isVi ? item.labels.vi : item.labels.en;
          const desc = isVi ? item.descriptions.vi : item.descriptions.en;
          const count = item.matchingPackageCount ?? 0;
          const isComingSoon = item.availability === 'coming_soon';

          return (
            <div
              key={item.goalId}
              className={`rounded-xl p-3.5 border transition-colors flex flex-col justify-between gap-2.5 ${
                isSelected
                  ? 'surface-selected'
                  : 'glass border-hairline hover:bg-surface'
              }`}
            >
              <div className="space-y-1.5">
                <div className="flex items-start justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => toggleGoal(item.goalId)}
                    className="text-left flex items-center gap-2 min-h-[28px] cursor-pointer"
                  >
                    <span
                      className={`inline-flex items-center justify-center w-4 h-4 rounded border shrink-0 ${
                        isSelected
                          ? 'bg-accent-solid border-accent text-white'
                          : 'border-hairline-strong'
                      }`}
                    >
                      {isSelected && <Check className="w-3 h-3" aria-hidden="true" />}
                    </span>
                    <span className="text-xs font-medium text-strong">
                      {label}
                    </span>
                  </button>

                  {isPrimary ? (
                    <span className="text-[11px] font-medium text-accent shrink-0">
                      {isVi ? 'Chính' : 'Primary'}
                    </span>
                  ) : isSelected ? (
                    <button
                      type="button"
                      onClick={() => makePrimary(item.goalId)}
                      className="text-[11px] text-subtle hover:text-strong underline-offset-2 hover:underline cursor-pointer shrink-0"
                    >
                      {isVi ? 'Đặt chính' : 'Set primary'}
                    </button>
                  ) : null}
                </div>

                <p className="text-[11.5px] text-muted leading-relaxed">
                  {desc}
                </p>
              </div>

              <div className="flex items-center justify-between gap-2 pt-1 border-t border-hairline text-[11px] text-subtle tabular-nums">
                <span>
                  {isComingSoon
                    ? isVi
                      ? 'Sắp bổ sung học liệu chuyên sâu'
                      : 'Dedicated packs coming soon'
                    : isVi
                      ? `${count} gói bài đã xuất bản`
                      : `${count} published packages`}
                </span>
                {item.defaultEmphasis.high_school === 'high' && !isComingSoon && (
                  <Sparkles className="w-3 h-3 text-accent shrink-0" aria-hidden="true" />
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Separate Proficiency Level + Target Language + Optional Exam Target */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 pt-1">
        <div className="space-y-1">
          <label className="block text-[11.5px] font-medium text-muted">
            {isVi ? 'Trình độ hiện tại (tách biệt lớp học)' : 'Current Proficiency (independent of grade)'}
          </label>
          <Select
            size="md"
            value={proficiencyLevel}
            onChange={(val) => setProficiencyLevel(val as LearningLevel)}
            options={LEARNING_LEVEL_ORDER.map((lvl) => ({
              value: lvl,
              label: `${LEARNING_LEVEL_LABELS[lvl].cefr} · ${
                isVi
                  ? LEARNING_LEVEL_LABELS[lvl].vi
                  : LEARNING_LEVEL_LABELS[lvl].en
              }`,
            }))}
          />
        </div>

        <div className="space-y-1">
          <label className="block text-[11.5px] font-medium text-muted">
            {isVi ? 'Ngôn ngữ đang học' : 'Target Language'}
          </label>
          <Select
            size="md"
            value={targetLocale}
            onChange={(val) => setTargetLocale(val)}
            options={supportedLocales.map((loc) => ({
              value: loc.locale,
              label: `${loc.nativeName} (${loc.locale.toUpperCase()})`,
            }))}
          />
          {selectedLocaleConfig && (
            <p className="text-[11px] text-subtle flex items-center gap-1 pt-0.5">
              <Globe2 className="w-3 h-3 shrink-0" aria-hidden="true" />
              <span>
                {[
                  selectedLocaleConfig.ttsEnabled
                    ? isVi
                      ? 'Có âm thanh'
                      : 'Audio'
                    : null,
                  selectedLocaleConfig.explanationEnabled
                    ? isVi
                      ? 'Giải thích'
                      : 'Explanations'
                    : null,
                  selectedLocaleConfig.speechRecognitionEnabled
                    ? isVi
                      ? 'Luyện phát âm'
                      : 'Speech check'
                    : null,
                ]
                  .filter(Boolean)
                  .join(' · ') || (isVi ? 'Học liệu cơ bản' : 'Core content')}
              </span>
            </p>
          )}
        </div>

        {hasExamGoal && (
          <div className="space-y-1">
            <label
              htmlFor="tm-goal-target-band"
              className="block text-[11.5px] font-medium text-muted"
            >
              {isVi ? 'Mục tiêu điểm / mốc ngày (tuỳ chọn)' : 'Target Band / Date (optional)'}
            </label>
            <div className="grid grid-cols-2 gap-2">
              <input
                id="tm-goal-target-band"
                type="text"
                maxLength={24}
                value={targetBand}
                onChange={(e) => setTargetBand(e.target.value)}
                placeholder={isVi ? 'VD: IELTS 6.5' : 'e.g. IELTS 6.5'}
                className="field field-sm"
              />
              <input
                type="date"
                value={targetDate}
                onChange={(e) => setTargetDate(e.target.value)}
                aria-label={isVi ? 'Ngày mục tiêu' : 'Target date'}
                className="field field-sm"
              />
            </div>
          </div>
        )}
      </div>

      {error && <p className="notice notice-danger text-xs">{error}</p>}
      {feedback && (
        <p className="notice notice-success text-xs flex items-center gap-1.5">
          <CheckCircle2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
          <span>{feedback}</span>
        </p>
      )}

      <div className="flex items-center justify-end gap-2">
        <Button
          variant="primary"
          size="md"
          onClick={() => void handleSave()}
          disabled={saving}
        >
          {saving
            ? isVi
              ? 'Đang lưu...'
              : 'Saving...'
            : isVi
              ? 'Lưu mục tiêu học'
              : 'Save learning goals'}
        </Button>
      </div>
    </div>
  );
}
