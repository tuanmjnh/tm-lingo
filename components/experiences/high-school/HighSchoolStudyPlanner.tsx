'use client';

import { useMemo, useState } from 'react';
import {
  Calendar,
  Check,
  Clock,
  Play,
  Plus,
  Sparkles,
  Trash2,
} from 'lucide-react';
import type {
  LearnerGoalPreferences,
  LearnerStudyPlan,
  LearningGoalCatalogItem,
  LearningGoalId,
  LearningPackageSummary,
  LearningSkillId,
  LessonProgressRecord,
  LocaleConfig,
  ResolvedLearnerExperience,
  StudyPlanTask,
} from '@/packages/contracts/types';
import {
  LEARNING_SKILL_IDS,
  SKILL_LABELS,
  studyPlanTaskSchema,
} from '@/lib/experienceProfile';
import { buildRecommendedStudyTasks } from '@/lib/learnerWorkspaceSync';
import { Button } from '@/components/tm-ui/Button';
import { Select } from '@/components/tm-ui/Select';
import { ExperienceEmptyState } from '@/components/experiences/shared/ExperienceEmptyState';

type PlannerView = 'today' | 'week' | 'list';

interface HighSchoolStudyPlannerProps {
  interfaceLocale: string;
  learningLocale: string;
  studyPlan: LearnerStudyPlan;
  goalPrefs: LearnerGoalPreferences;
  goalCatalog: LearningGoalCatalogItem[];
  experience: ResolvedLearnerExperience;
  packages: LearningPackageSummary[];
  languages: LocaleConfig[];
  progressRecords: LessonProgressRecord[];
  onSaveStudyPlan: (next: LearnerStudyPlan) => Promise<void> | void;
  onStartPackage: (packageId: string) => void;
}

function getTodayIso(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(
    d.getDate()
  ).padStart(2, '0')}`;
}

function getDateOffsetIso(days: number): string {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(
    d.getDate()
  ).padStart(2, '0')}`;
}

export function HighSchoolStudyPlanner({
  interfaceLocale,
  learningLocale,
  studyPlan,
  goalPrefs,
  goalCatalog,
  experience,
  packages,
  languages,
  progressRecords,
  onSaveStudyPlan,
  onStartPackage,
}: HighSchoolStudyPlannerProps) {
  const isVi = interfaceLocale === 'vi';
  const [view, setView] = useState<PlannerView>('week');
  const [showAddForm, setShowAddForm] = useState(false);

  const [newTitle, setNewTitle] = useState('');
  const [newGoalId, setNewGoalId] = useState<LearningGoalId>(
    goalPrefs.primaryGoalId ?? 'communication'
  );
  const [newSkillId, setNewSkillId] = useState<LearningSkillId>('reading');
  const [newMinutes, setNewMinutes] = useState('25');
  const [newDate, setNewDate] = useState(() => getTodayIso());
  const [formError, setFormError] = useState<string | null>(null);

  const todayIso = getTodayIso();
  const weekEndIso = getDateOffsetIso(6);

  const completedMinutes = useMemo(
    () =>
      studyPlan.tasks
        .filter((t) => t.completed)
        .reduce((sum, t) => sum + t.estimatedMinutes, 0),
    [studyPlan.tasks]
  );

  const plannedMinutes = useMemo(
    () =>
      studyPlan.tasks.reduce((sum, t) => sum + t.estimatedMinutes, 0),
    [studyPlan.tasks]
  );

  const progressPct = Math.min(
    100,
    Math.round(
      (completedMinutes / Math.max(1, studyPlan.weeklyMinutesTarget)) * 100
    )
  );

  const visibleTasks = useMemo(() => {
    const sorted = [...studyPlan.tasks].sort((a, b) => {
      if (a.completed !== b.completed) return a.completed ? 1 : -1;
      return a.scheduledDate.localeCompare(b.scheduledDate);
    });
    if (view === 'today') {
      return sorted.filter((t) => t.scheduledDate <= todayIso);
    }
    if (view === 'week') {
      return sorted.filter((t) => t.scheduledDate <= weekEndIso);
    }
    return sorted;
  }, [studyPlan.tasks, view, todayIso, weekEndIso]);

  const handleToggleTask = (taskId: string) => {
    const now = new Date().toISOString();
    const nextTasks = studyPlan.tasks.map((t) =>
      t.id === taskId
        ? {
            ...t,
            completed: !t.completed,
            completedAt: !t.completed ? now : null,
          }
        : t
    );
    void onSaveStudyPlan({
      ...studyPlan,
      tasks: nextTasks,
      updatedAt: now,
    });
  };

  const handleDeleteTask = (taskId: string) => {
    const nextTasks = studyPlan.tasks.filter((t) => t.id !== taskId);
    void onSaveStudyPlan({
      ...studyPlan,
      tasks: nextTasks,
      updatedAt: new Date().toISOString(),
    });
  };

  const handleUpdateWeeklyTarget = (minutes: number) => {
    const clamped = Math.max(30, Math.min(1200, Math.round(minutes)));
    void onSaveStudyPlan({
      ...studyPlan,
      weeklyMinutesTarget: clamped,
      updatedAt: new Date().toISOString(),
    });
  };

  const handleGenerateFromCatalog = () => {
    const generated = buildRecommendedStudyTasks({
      packages,
      experience,
      goalPrefs,
      languages,
      learningLocale,
      interfaceLocale,
      progressRecords,
    });
    if (generated.length === 0) return;

    const existingPkgIds = new Set(
      studyPlan.tasks
        .filter((t) => !t.completed && t.packageId)
        .map((t) => t.packageId)
    );
    const additions = generated.filter(
      (g) => !g.packageId || !existingPkgIds.has(g.packageId)
    );
    const merged = [...studyPlan.tasks, ...additions].slice(0, 60);
    void onSaveStudyPlan({
      ...studyPlan,
      tasks: merged,
      updatedAt: new Date().toISOString(),
    });
  };

  const handleAddManualTask = () => {
    setFormError(null);
    const candidate: StudyPlanTask = {
      id: `manual-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      title: newTitle.trim(),
      goalId: newGoalId,
      skillId: newSkillId,
      packageId: null,
      estimatedMinutes: Number(newMinutes) || 25,
      scheduledDate: newDate || todayIso,
      completed: false,
      completedAt: null,
      source: 'manual',
    };
    const parsed = studyPlanTaskSchema.safeParse(candidate);
    if (!parsed.success) {
      setFormError(
        isVi
          ? 'Vui lòng nhập tên nhiệm vụ (1–120 ký tự), thời lượng 5–180 phút và ngày hợp lệ.'
          : 'Enter a task title (1–120 chars), 5–180 minutes, and a valid date.'
      );
      return;
    }
    const nextTasks = [parsed.data, ...studyPlan.tasks].slice(0, 60);
    void onSaveStudyPlan({
      ...studyPlan,
      tasks: nextTasks,
      updatedAt: new Date().toISOString(),
    });
    setNewTitle('');
    setShowAddForm(false);
  };

  const getGoalLabel = (goalId: LearningGoalId) => {
    const match = goalCatalog.find((g) => g.goalId === goalId);
    return match ? (isVi ? match.shortLabels.vi : match.shortLabels.en) : goalId;
  };

  return (
    <div className="space-y-4">
      {/* Weekly Study Time Budget Header */}
      <section className="glass rounded-2xl p-4 sm:p-5 border border-hairline space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="space-y-1">
            <h2 className="text-sm font-medium text-strong flex items-center gap-1.5">
              <Calendar className="w-4 h-4 text-accent" aria-hidden="true" />
              <span>{isVi ? 'Kế hoạch tự học hàng tuần' : 'Weekly Study Planner'}</span>
            </h2>
            <p className="text-xs text-muted tabular-nums">
              {isVi
                ? `Đã hoàn thành ${completedMinutes}/${studyPlan.weeklyMinutesTarget} phút mục tiêu tuần (${progressPct}%) · Tổng lịch: ${plannedMinutes} phút`
                : `Completed ${completedMinutes}/${studyPlan.weeklyMinutesTarget} weekly target minutes (${progressPct}%) · Scheduled: ${plannedMinutes}m`}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Select
              size="sm"
              value={String(studyPlan.weeklyMinutesTarget)}
              onChange={(val) => handleUpdateWeeklyTarget(Number(val))}
              options={[
                { value: '90', label: isVi ? '90 phút / tuần' : '90 min / week' },
                { value: '150', label: isVi ? '150 phút / tuần' : '150 min / week' },
                { value: '240', label: isVi ? '240 phút / tuần' : '240 min / week' },
                { value: '360', label: isVi ? '360 phút / tuần' : '360 min / week' },
                { value: '480', label: isVi ? '480 phút / tuần' : '480 min / week' },
              ]}
            />
            <Button
              variant="secondary"
              size="sm"
              icon={<Sparkles className="w-3.5 h-3.5" aria-hidden="true" />}
              onClick={handleGenerateFromCatalog}
            >
              {isVi ? 'Gợi ý từ kho bài' : 'Suggest from catalog'}
            </Button>
            <Button
              variant="primary"
              size="sm"
              icon={<Plus className="w-3.5 h-3.5" aria-hidden="true" />}
              onClick={() => setShowAddForm((prev) => !prev)}
            >
              {isVi ? 'Thêm nhiệm vụ' : 'Add task'}
            </Button>
          </div>
        </div>

        {/* Clean Progress Track */}
        <div
          className="h-2 rounded-full track-inactive overflow-hidden"
          role="progressbar"
          aria-valuenow={progressPct}
          aria-valuemin={0}
          aria-valuemax={100}
        >
          <div
            className="h-full bg-accent-solid transition-all duration-300"
            style={{ width: `${progressPct}%` }}
          />
        </div>

        {/* View Switcher */}
        <div className="flex items-center gap-1.5 pt-1 border-t border-hairline">
          {(
            [
              ['today', isVi ? 'Hôm nay' : 'Today'],
              ['week', isVi ? '7 ngày tới' : 'This week'],
              ['list', isVi ? 'Tất cả' : 'All tasks'],
            ] as Array<[PlannerView, string]>
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => setView(id)}
              className={`px-2.5 h-7 rounded-md text-xs transition-colors cursor-pointer ${
                view === id
                  ? 'surface-selected text-strong font-medium'
                  : 'text-muted hover:text-strong hover:bg-surface'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </section>

      {/* Inline Add Custom Task Form */}
      {showAddForm && (
        <section className="glass rounded-2xl p-4 border border-hairline space-y-3">
          <h3 className="text-xs font-medium text-strong">
            {isVi ? 'Tạo nhiệm vụ tự học mới' : 'Create custom study task'}
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
            <div className="sm:col-span-2">
              <label className="block text-[11px] text-muted mb-1">
                {isVi ? 'Nội dung nhiệm vụ' : 'Task title'}
              </label>
              <input
                type="text"
                maxLength={120}
                value={newTitle}
                onChange={(e) => setNewTitle(e.target.value)}
                placeholder={
                  isVi
                    ? 'VD: Đọc bài học thuật & ghi chú 10 collocations'
                    : 'e.g. Read academic passage & note 10 collocations'
                }
                className="field field-sm"
              />
            </div>

            <div>
              <label className="block text-[11px] text-muted mb-1">
                {isVi ? 'Mục tiêu' : 'Goal'}
              </label>
              <Select
                size="sm"
                value={newGoalId}
                onChange={(val) => setNewGoalId(val as LearningGoalId)}
                options={goalCatalog.map((g) => ({
                  value: g.goalId,
                  label: isVi ? g.shortLabels.vi : g.shortLabels.en,
                }))}
              />
            </div>

            <div>
              <label className="block text-[11px] text-muted mb-1">
                {isVi ? 'Kỹ năng' : 'Skill'}
              </label>
              <Select
                size="sm"
                value={newSkillId}
                onChange={(val) => setNewSkillId(val as LearningSkillId)}
                options={LEARNING_SKILL_IDS.map((s) => ({
                  value: s,
                  label: isVi ? SKILL_LABELS[s].vi : SKILL_LABELS[s].en,
                }))}
              />
            </div>

            <div>
              <label className="block text-[11px] text-muted mb-1">
                {isVi ? 'Thời lượng (phút)' : 'Minutes'}
              </label>
              <input
                type="number"
                min={5}
                max={180}
                value={newMinutes}
                onChange={(e) => setNewMinutes(e.target.value)}
                className="field field-sm tabular-nums"
              />
            </div>

            <div>
              <label className="block text-[11px] text-muted mb-1">
                {isVi ? 'Ngày thực hiện' : 'Scheduled date'}
              </label>
              <input
                type="date"
                value={newDate}
                onChange={(e) => setNewDate(e.target.value)}
                className="field field-sm"
              />
            </div>
          </div>

          {formError && <p className="notice notice-danger text-xs">{formError}</p>}

          <div className="flex items-center justify-end gap-2">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => {
                setShowAddForm(false);
                setFormError(null);
              }}
            >
              {isVi ? 'Huỷ' : 'Cancel'}
            </Button>
            <Button variant="primary" size="sm" onClick={handleAddManualTask}>
              {isVi ? 'Lưu vào kế hoạch' : 'Add to planner'}
            </Button>
          </div>
        </section>
      )}

      {/* Task List */}
      {visibleTasks.length === 0 ? (
        <ExperienceEmptyState
          title={
            isVi
              ? 'Chưa có nhiệm vụ nào trong khung thời gian này'
              : 'No study tasks scheduled for this period'
          }
          description={
            isVi
              ? 'Bạn có thể tạo gợi ý tự động từ kho bài đã xuất bản hoặc tự thêm nhiệm vụ theo mục tiêu cá nhân.'
              : 'Generate realistic tasks from published lessons or add your own custom study block.'
          }
          actionLabel={isVi ? 'Gợi ý từ kho bài' : 'Suggest from catalog'}
          onAction={handleGenerateFromCatalog}
          secondaryActionLabel={isVi ? 'Thêm nhiệm vụ thủ công' : 'Add custom task'}
          onSecondaryAction={() => setShowAddForm(true)}
        />
      ) : (
        <div className="glass rounded-2xl border border-hairline divide-y divide-hairline">
          {visibleTasks.map((task) => (
            <div
              key={task.id}
              className="p-3.5 sm:px-4 flex flex-wrap items-center justify-between gap-3"
            >
              <div className="flex items-start gap-3 min-w-0 flex-1">
                <button
                  type="button"
                  onClick={() => handleToggleTask(task.id)}
                  aria-label={
                    task.completed
                      ? isVi
                        ? 'Đánh dấu chưa hoàn thành'
                        : 'Mark incomplete'
                      : isVi
                        ? 'Đánh dấu hoàn thành'
                        : 'Mark completed'
                  }
                  className={`mt-0.5 w-5 h-5 rounded border flex items-center justify-center shrink-0 transition-colors cursor-pointer ${
                    task.completed
                      ? 'bg-accent-solid border-accent text-white'
                      : 'border-hairline-strong hover:border-accent'
                  }`}
                >
                  {task.completed && <Check className="w-3.5 h-3.5" aria-hidden="true" />}
                </button>
                <div className="min-w-0 space-y-0.5">
                  <p
                    className={`text-xs sm:text-[13px] font-medium ${
                      task.completed
                        ? 'line-through text-subtle'
                        : 'text-strong'
                    }`}
                  >
                    {task.title}
                  </p>
                  <p className="text-[11px] text-subtle tabular-nums flex flex-wrap items-center gap-1.5">
                    <span>{getGoalLabel(task.goalId)}</span>
                    <span>·</span>
                    <span>
                      {isVi
                        ? SKILL_LABELS[task.skillId].vi
                        : SKILL_LABELS[task.skillId].en}
                    </span>
                    <span>·</span>
                    <span className="inline-flex items-center gap-0.5">
                      <Clock className="w-3 h-3" aria-hidden="true" />
                      {task.estimatedMinutes}m
                    </span>
                    <span>·</span>
                    <span>{task.scheduledDate}</span>
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-1.5 shrink-0">
                {task.packageId && !task.completed && (
                  <Button
                    variant="secondary"
                    size="sm"
                    icon={<Play className="w-3 h-3" aria-hidden="true" />}
                    onClick={() => onStartPackage(task.packageId!)}
                  >
                    {isVi ? 'Mở bài' : 'Open'}
                  </Button>
                )}
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={() => handleDeleteTask(task.id)}
                  aria-label={isVi ? 'Xoá nhiệm vụ' : 'Delete task'}
                >
                  <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                </Button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
