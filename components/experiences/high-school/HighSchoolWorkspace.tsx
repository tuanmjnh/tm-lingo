'use client';

import { useMemo, useState } from 'react';
import {
  ArrowRight,
  Award,
  BookMarked,
  BookOpen,
  Calendar,
  Check,
  Clock,
  Compass,
  Globe2,
  Headphones,
  LayoutDashboard,
  Play,
  Search,
  Sparkles,
  Target,
  TrendingUp,
} from 'lucide-react';
import type {
  LearnerGoalPreferences,
  LearnerProfile,
  LearnerStudyPlan,
  LearningGoalCatalogItem,
  LearningGoalId,
  LearningPackageSummary,
  LearningSkillId,
  LessonProgressRecord,
  LocaleConfig,
  ResolvedLearnerExperience,
} from '@/packages/contracts/types';

type AppTab = 'home' | 'learn' | 'games' | 'stories' | 'audiobooks' | 'parents';
import {
  LEARNING_LEVEL_LABELS,
  LEARNING_SKILL_IDS,
  SKILL_LABELS,
  estimatePackageMinutes,
  getPackageSummary,
  getPackageTitle,
  getSupportedTargetLocales,
  inferPackageGoalIds,
  inferPackageSkillIds,
  recommendPackagesForLearner,
} from '@/lib/experienceProfile';
import {
  computeGoalStreak,
  getMasteredWordsList,
  getTrickyWordsForReview,
} from '@/lib/learnerRewards';
import { BentoCard, BentoGrid } from '@/components/tm-ui/BentoCard';
import { Button } from '@/components/tm-ui/Button';
import { ExperienceEmptyState } from '@/components/experiences/shared/ExperienceEmptyState';
import { GoalSelectorPanel } from '@/components/experiences/shared/GoalSelectorPanel';
import { HighSchoolStudyPlanner } from '@/components/experiences/high-school/HighSchoolStudyPlanner';
import { HighSchoolTutorWorkspace } from '@/components/experiences/high-school/HighSchoolTutorWorkspace';

type HighSchoolSection =
  | 'dashboard'
  | 'courses'
  | 'exam_prep'
  | 'planner'
  | 'tutor'
  | 'progress'
  | 'library';

interface HighSchoolWorkspaceProps {
  learners: LearnerProfile[];
  activeLearner: LearnerProfile;
  experience: ResolvedLearnerExperience;
  goalPrefs: LearnerGoalPreferences;
  studyPlan: LearnerStudyPlan;
  goalCatalog: LearningGoalCatalogItem[];
  languages: LocaleConfig[];
  packages: LearningPackageSummary[];
  recommendedPackages: LearningPackageSummary[];
  progressRecords: LessonProgressRecord[];
  dailyUsedMinutes: number;
  interfaceLocale: string;
  onSelectLearner: (learnerId: string) => void;
  onStartPackage: (packageId: string) => void;
  onNavigateTab: (tab: AppTab) => void;
  onOpenWordReview: () => void;
  onSaveGoalPreferences: (next: LearnerGoalPreferences) => Promise<void> | void;
  onSaveStudyPlan: (next: LearnerStudyPlan) => Promise<void> | void;
  onChangeLearningLocale: (locale: string) => Promise<void> | void;
}

export function HighSchoolWorkspace({
  learners,
  activeLearner,
  experience,
  goalPrefs,
  studyPlan,
  goalCatalog,
  languages,
  packages,
  recommendedPackages,
  progressRecords,
  dailyUsedMinutes,
  interfaceLocale,
  onSelectLearner,
  onStartPackage,
  onNavigateTab,
  onOpenWordReview,
  onSaveGoalPreferences,
  onSaveStudyPlan,
  onChangeLearningLocale,
}: HighSchoolWorkspaceProps) {
  const isVi = interfaceLocale === 'vi';
  const [section, setSection] = useState<HighSchoolSection>('dashboard');
  const [goalFilter, setGoalFilter] = useState<LearningGoalId | 'all'>('all');
  const [skillFilter, setSkillFilter] = useState<LearningSkillId | 'all'>('all');
  const [searchQuery, setSearchQuery] = useState('');

  const learningLocale = activeLearner.preferences.learningLocale || 'en';
  const supportedLocales = useMemo(
    () => getSupportedTargetLocales(languages),
    [languages]
  );
  const currentLocaleConfig = supportedLocales.find(
    (l) => l.locale === learningLocale
  );
  const levelInfo = LEARNING_LEVEL_LABELS[experience.learningLevel];
  const primaryGoalItem = goalCatalog.find(
    (g) => g.goalId === goalPrefs.primaryGoalId
  );
  const primaryGoalConfig = goalPrefs.goals.find(
    (g) => g.goalId === goalPrefs.primaryGoalId
  );

  const completedIds = useMemo(
    () =>
      new Set(progressRecords.filter((r) => r.completed).map((r) => r.lessonId)),
    [progressRecords]
  );

  const inProgressRecord = useMemo(
    () =>
      progressRecords.find(
        (r) => !r.completed && r.completedActivityIds.length > 0
      ) ?? null,
    [progressRecords]
  );

  const resumePackage = useMemo(() => {
    if (inProgressRecord) {
      const found = packages.find((p) => p.id === inProgressRecord.lessonId);
      if (found) return found;
    }
    return recommendedPackages[0] ?? null;
  }, [inProgressRecord, packages, recommendedPackages]);

  const weeklyCompletedMinutes = useMemo(
    () =>
      studyPlan.tasks
        .filter((t) => t.completed)
        .reduce((sum, t) => sum + t.estimatedMinutes, 0),
    [studyPlan.tasks]
  );

  const weeklyPct = Math.min(
    100,
    Math.round(
      (weeklyCompletedMinutes / Math.max(1, studyPlan.weeklyMinutesTarget)) * 100
    )
  );

  const upcomingTasks = useMemo(
    () =>
      [...studyPlan.tasks]
        .filter((t) => !t.completed)
        .sort((a, b) => a.scheduledDate.localeCompare(b.scheduledDate))
        .slice(0, 3),
    [studyPlan.tasks]
  );

  const skillSummary = useMemo(() => {
    return LEARNING_SKILL_IDS.map((skillId) => {
      const matching = packages.filter(
        (p) =>
          p.status === 'published' &&
          !p.archivedAt &&
          inferPackageSkillIds(p).includes(skillId)
      );
      const completed = matching.filter((p) => completedIds.has(p.id)).length;
      return {
        skillId,
        total: matching.length,
        completed,
      };
    });
  }, [packages, completedIds]);

  const streakSummary = useMemo(
    () =>
      computeGoalStreak(activeLearner.id, {
        includeToday: dailyUsedMinutes >= 15,
      }),
    [activeLearner.id, dailyUsedMinutes]
  );

  const trickyCount = useMemo(
    () => getTrickyWordsForReview(activeLearner.id).length,
    [activeLearner.id]
  );
  const masteredCount = useMemo(
    () => getMasteredWordsList(activeLearner.id).length,
    [activeLearner.id]
  );

  const filteredCourses = useMemo(() => {
    const recommended = recommendPackagesForLearner({
      packages,
      experience,
      goalPrefs,
      languages,
      learningLocale,
      progressRecords,
      filterGoalId: goalFilter,
      filterSkillId: skillFilter,
    });
    const q = searchQuery.trim().toLowerCase();
    if (!q) return recommended;
    return recommended.filter((pkg) => {
      const title = getPackageTitle(pkg, interfaceLocale).toLowerCase();
      const summary = getPackageSummary(pkg, interfaceLocale).toLowerCase();
      return (
        title.includes(q) ||
        summary.includes(q) ||
        pkg.topicId.toLowerCase().includes(q)
      );
    });
  }, [
    packages,
    experience,
    goalPrefs,
    languages,
    learningLocale,
    progressRecords,
    goalFilter,
    skillFilter,
    searchQuery,
    interfaceLocale,
  ]);

  const ieltsGoal = goalCatalog.find((g) => g.goalId === 'ielts');
  const toeicGoal = goalCatalog.find((g) => g.goalId === 'toeic');

  const toggleQuickTask = (taskId: string) => {
    const now = new Date().toISOString();
    const nextTasks = studyPlan.tasks.map((t) =>
      t.id === taskId
        ? { ...t, completed: !t.completed, completedAt: !t.completed ? now : null }
        : t
    );
    void onSaveStudyPlan({ ...studyPlan, tasks: nextTasks, updatedAt: now });
  };

  const navRail: Array<{
    id: HighSchoolSection;
    label: string;
    icon: typeof LayoutDashboard;
  }> = [
    { id: 'dashboard', label: isVi ? 'Bảng điều khiển' : 'Dashboard', icon: LayoutDashboard },
    { id: 'courses', label: isVi ? 'Khoá học & Kỹ năng' : 'Courses & Skills', icon: Compass },
    { id: 'exam_prep', label: isVi ? 'Luyện thi (IELTS/TOEIC)' : 'Exam Prep', icon: Award },
    { id: 'planner', label: isVi ? 'Kế hoạch học' : 'Study Planner', icon: Calendar },
    { id: 'tutor', label: isVi ? 'AI Tutor' : 'AI Tutor', icon: Sparkles },
    { id: 'progress', label: isVi ? 'Tiến độ & Mục tiêu' : 'Progress & Goals', icon: TrendingUp },
    { id: 'library', label: isVi ? 'Thư viện' : 'Library', icon: BookMarked },
  ];

  const headerMeta = [
    experience.gradeLevel && experience.gradeLevel > 0
      ? isVi
        ? `Lớp ${experience.gradeLevel}`
        : `Grade ${experience.gradeLevel}`
      : `${activeLearner.ageYears} ${isVi ? 'tuổi' : 'yrs'}`,
    `${isVi ? 'Trình độ' : 'Level'}: ${levelInfo.cefr} (${
      isVi ? levelInfo.vi : levelInfo.en
    })`,
    currentLocaleConfig?.nativeName ?? learningLocale.toUpperCase(),
    primaryGoalConfig?.targetBand ? primaryGoalConfig.targetBand : null,
    primaryGoalConfig?.targetDate
      ? `${isVi ? 'Mốc' : 'Target'}: ${primaryGoalConfig.targetDate}`
      : null,
  ].filter(Boolean);

  return (
    <div className="grid grid-cols-1 lg:grid-cols-[224px_minmax(0,1fr)] gap-5 items-start w-full min-w-0">
      {/* Desktop Left Workspace Rail */}
      <aside className="hidden lg:flex flex-col gap-1.5 glass rounded-2xl p-3 border border-hairline sticky top-4">
        <div className="px-2.5 py-2 border-b border-hairline mb-1 space-y-0.5">
          <p className="text-xs font-medium text-strong truncate">
            {activeLearner.nickname}
          </p>
          <p className="text-[11px] text-subtle truncate">
            {primaryGoalItem
              ? isVi
                ? primaryGoalItem.labels.vi
                : primaryGoalItem.labels.en
              : isVi
                ? 'Không gian tự học'
                : 'Study Workspace'}
          </p>
        </div>

        {navRail.map((item) => {
          const Icon = item.icon;
          const active = section === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setSection(item.id)}
              className={`flex items-center gap-2.5 px-2.5 min-h-[36px] rounded-lg text-xs transition-colors text-left cursor-pointer ${
                active
                  ? 'surface-selected text-strong font-medium'
                  : 'text-muted hover:text-strong hover:bg-surface'
              }`}
            >
              <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span className="truncate">{item.label}</span>
            </button>
          );
        })}

        {learners.length > 1 && (
          <div className="pt-2 mt-2 border-t border-hairline space-y-1 px-1">
            <p className="text-[10.5px] text-subtle px-1.5">
              {isVi ? 'Chuyển hồ sơ' : 'Switch profile'}
            </p>
            {learners.map((profile) => (
              <button
                key={profile.id}
                type="button"
                onClick={() => onSelectLearner(profile.id)}
                className={`w-full text-left px-2 py-1.5 rounded-md text-xs truncate cursor-pointer ${
                  profile.id === activeLearner.id
                    ? 'bg-accent-soft text-accent font-medium'
                    : 'text-muted hover:text-strong'
                }`}
              >
                {profile.nickname}
              </button>
            ))}
          </div>
        )}
      </aside>

      {/* Main Content Area */}
      <div className="min-w-0 space-y-4">
        {/* Compact Workspace Top Header + Mobile Section Strip */}
        <section className="glass rounded-2xl p-4 sm:p-5 border border-hairline space-y-3">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="space-y-1 min-w-0">
              <h1 className="text-base sm:text-lg font-medium text-strong">
                {isVi
                  ? `Không gian tự học · ${activeLearner.nickname}`
                  : `Study Workspace · ${activeLearner.nickname}`}
              </h1>
              <p className="text-xs text-muted">{headerMeta.join(' · ')}</p>
            </div>
            <div className="flex items-center gap-2">
              <Button
                variant="secondary"
                size="sm"
                onClick={() => setSection('progress')}
              >
                {isVi ? 'Chỉnh mục tiêu' : 'Edit goals'}
              </Button>
            </div>
          </div>

          {/* Mobile/Tablet Section Navigation */}
          <div className="flex lg:hidden items-center gap-1.5 overflow-x-auto no-scrollbar pt-2 border-t border-hairline">
            {navRail.map((item) => {
              const Icon = item.icon;
              const active = section === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setSection(item.id)}
                  className={`inline-flex items-center gap-1.5 px-3 min-h-[36px] rounded-md text-xs whitespace-nowrap transition-colors cursor-pointer ${
                    active
                      ? 'surface-selected text-strong font-medium'
                      : 'text-muted hover:text-strong hover:bg-surface'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </div>
        </section>

        {/* SECTION: DASHBOARD */}
        {section === 'dashboard' && (
          <div className="space-y-4">
            <BentoGrid>
              {/* Resume Course Hero Tile (Single Primary CTA) */}
              <BentoCard className="bento-span-8 flex flex-col justify-between gap-4">
                {resumePackage ? (
                  <>
                    <div className="space-y-2">
                      <p className="text-[11px] font-medium uppercase tracking-wider text-accent">
                        {inProgressRecord
                          ? isVi
                            ? 'Tiếp tục khoá đang học'
                            : 'Resume active course'
                          : isVi
                            ? 'Ưu tiên theo mục tiêu của bạn'
                            : 'Next priority for your goal'}
                      </p>
                      <h2 className="text-sm sm:text-base font-medium text-strong">
                        {getPackageTitle(resumePackage, interfaceLocale)}
                      </h2>
                      <p className="text-xs text-muted leading-relaxed line-clamp-2">
                        {getPackageSummary(resumePackage, interfaceLocale)}
                      </p>
                      <p className="text-xs text-subtle tabular-nums">
                        {[
                          LEARNING_LEVEL_LABELS[resumePackage.learningLevel].cefr,
                          `${estimatePackageMinutes(resumePackage)} ${
                            isVi ? 'phút' : 'min'
                          }`,
                          `${resumePackage.conceptCount} ${
                            isVi ? 'mục kiến thức' : 'concepts'
                          }`,
                        ].join(' · ')}
                      </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-hairline">
                      <Button
                        variant="primary"
                        size="lg"
                        icon={<Play className="w-3.5 h-3.5" aria-hidden="true" />}
                        onClick={() => onStartPackage(resumePackage.id)}
                      >
                        {inProgressRecord
                          ? isVi
                            ? 'Tiếp tục bài học'
                            : 'Resume lesson'
                          : isVi
                            ? 'Bắt đầu phiên học'
                            : 'Start study session'}
                      </Button>
                      <Button
                        variant="secondary"
                        size="md"
                        onClick={() => setSection('tutor')}
                      >
                        {isVi ? 'Mở AI Tutor' : 'Open AI Tutor'}
                      </Button>
                    </div>
                  </>
                ) : (
                  <ExperienceEmptyState
                    title={
                      isVi
                        ? 'Chưa có bài học phù hợp cho bộ lọc mục tiêu'
                        : 'No published courses match yet'
                    }
                    description={
                      isVi
                        ? 'Xem toàn bộ kho bài đã xuất bản hoặc luyện tập trực tiếp cùng AI Tutor.'
                        : 'Browse published courses or practice directly with AI Tutor.'
                    }
                    actionLabel={isVi ? 'Xem kho bài học' : 'Browse courses'}
                    onAction={() => setSection('courses')}
                  />
                )}
              </BentoCard>

              {/* Weekly Time Budget Tile */}
              <BentoCard className="bento-span-4 flex flex-col justify-between gap-3">
                <div className="space-y-1">
                  <p className="text-xs text-subtle">
                    {isVi ? 'Quỹ thời gian tuần' : 'Weekly Study Budget'}
                  </p>
                  <p className="text-xl font-medium text-strong tabular-nums">
                    {weeklyCompletedMinutes} / {studyPlan.weeklyMinutesTarget}{' '}
                    <span className="text-xs font-normal text-muted">
                      {isVi ? 'phút' : 'min'}
                    </span>
                  </p>
                  <div className="h-1.5 rounded-full track-inactive overflow-hidden mt-2">
                    <div
                      className="h-full bg-accent-solid transition-all"
                      style={{ width: `${weeklyPct}%` }}
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2 text-xs tabular-nums pt-1">
                  <div className="surface-muted rounded-lg p-2.5">
                    <p className="text-[11px] text-subtle">
                      {isVi ? 'Hôm nay' : 'Today'}
                    </p>
                    <p className="font-medium text-strong mt-0.5">
                      {dailyUsedMinutes} {isVi ? 'phút' : 'min'}
                    </p>
                  </div>
                  <div className="surface-muted rounded-lg p-2.5">
                    <p className="text-[11px] text-subtle">
                      {isVi ? 'Ôn từ SRS' : 'Due SRS'}
                    </p>
                    <p className="font-medium text-strong mt-0.5">
                      {trickyCount} {isVi ? 'từ' : 'words'}
                    </p>
                  </div>
                </div>

                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => setSection('planner')}
                >
                  {isVi ? 'Quản lý kế hoạch tuần' : 'Open study planner'}
                </Button>
              </BentoCard>
            </BentoGrid>

            {/* Today's Study Plan + 6-Skill Breakdown */}
            <BentoGrid>
              <BentoCard className="bento-span-7 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <h2 className="text-xs sm:text-sm font-medium text-strong flex items-center gap-1.5">
                    <Calendar className="w-4 h-4 text-accent" aria-hidden="true" />
                    <span>
                      {isVi ? 'Kế hoạch học sắp tới' : 'Upcoming Study Plan'}
                    </span>
                  </h2>
                  <button
                    type="button"
                    onClick={() => setSection('planner')}
                    className="text-xs text-accent hover:underline cursor-pointer"
                  >
                    {isVi ? 'Xem tất cả' : 'View all'}
                  </button>
                </div>

                {upcomingTasks.length === 0 ? (
                  <p className="text-xs text-muted py-2">
                    {isVi
                      ? 'Chưa có nhiệm vụ nào được lên lịch. Mở Kế hoạch học để tạo lịch tự động từ kho bài.'
                      : 'No upcoming tasks scheduled yet. Open Study Planner to generate tasks from published courses.'}
                  </p>
                ) : (
                  <div className="divide-y divide-hairline">
                    {upcomingTasks.map((task) => (
                      <div
                        key={task.id}
                        className="py-2.5 flex items-center justify-between gap-3"
                      >
                        <div className="flex items-start gap-2.5 min-w-0">
                          <button
                            type="button"
                            onClick={() => toggleQuickTask(task.id)}
                            aria-label={isVi ? 'Đánh dấu xong' : 'Complete task'}
                            className="mt-0.5 w-4 h-4 rounded border border-hairline-strong hover:border-accent flex items-center justify-center shrink-0 cursor-pointer"
                          >
                            {task.completed && (
                              <Check className="w-3 h-3" aria-hidden="true" />
                            )}
                          </button>
                          <div className="min-w-0">
                            <p className="text-xs font-medium text-strong truncate">
                              {task.title}
                            </p>
                            <p className="text-[11px] text-subtle tabular-nums">
                              {isVi
                                ? SKILL_LABELS[task.skillId].vi
                                : SKILL_LABELS[task.skillId].en}{' '}
                              · {task.estimatedMinutes}m · {task.scheduledDate}
                            </p>
                          </div>
                        </div>
                        {task.packageId && (
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => onStartPackage(task.packageId!)}
                          >
                            {isVi ? 'Học' : 'Open'}
                          </Button>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </BentoCard>

              <BentoCard className="bento-span-5 space-y-3">
                <h2 className="text-xs sm:text-sm font-medium text-strong">
                  {isVi ? 'Phân bổ 6 kỹ năng' : '6-Skill Coverage'}
                </h2>
                <div className="divide-y divide-hairline text-xs">
                  {skillSummary.map((row) => (
                    <button
                      key={row.skillId}
                      type="button"
                      onClick={() => {
                        setSkillFilter(row.skillId);
                        setSection('courses');
                      }}
                      className="w-full py-2 flex items-center justify-between gap-2 text-left hover:text-strong cursor-pointer"
                    >
                      <span className="text-muted">
                        {isVi
                          ? SKILL_LABELS[row.skillId].vi
                          : SKILL_LABELS[row.skillId].en}
                      </span>
                      <span className="tabular-nums text-subtle">
                        {row.completed}/{row.total}{' '}
                        {isVi ? 'bài' : 'packs'}
                      </span>
                    </button>
                  ))}
                </div>
              </BentoCard>
            </BentoGrid>
          </div>
        )}

        {/* SECTION: COURSES & SKILLS (ALL 6 GOALS) */}
        {section === 'courses' && (
          <section className="space-y-4">
            <div className="glass rounded-2xl p-4 border border-hairline space-y-3">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                <div className="relative flex-1 max-w-sm">
                  <Search
                    className="w-3.5 h-3.5 text-subtle absolute left-3 top-1/2 -translate-y-1/2"
                    aria-hidden="true"
                  />
                  <input
                    type="search"
                    maxLength={80}
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder={
                      isVi
                        ? 'Tìm khoá học, chủ đề học thuật...'
                        : 'Search courses, academic topics...'
                    }
                    className="field field-sm pl-8"
                  />
                </div>
                <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
                  <button
                    type="button"
                    onClick={() => setGoalFilter('all')}
                    className={`px-2.5 h-7 rounded-md text-xs whitespace-nowrap border cursor-pointer ${
                      goalFilter === 'all'
                        ? 'surface-selected text-strong font-medium'
                        : 'border-hairline glass-subtle text-muted hover:text-strong'
                    }`}
                  >
                    {isVi ? 'Tất cả mục tiêu' : 'All goals'}
                  </button>
                  {goalCatalog.map((item) => (
                    <button
                      key={item.goalId}
                      type="button"
                      onClick={() => setGoalFilter(item.goalId)}
                      className={`px-2.5 h-7 rounded-md text-xs whitespace-nowrap border cursor-pointer ${
                        goalFilter === item.goalId
                          ? 'surface-selected text-strong font-medium'
                          : 'border-hairline glass-subtle text-muted hover:text-strong'
                      }`}
                    >
                      {isVi ? item.shortLabels.vi : item.shortLabels.en}
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pt-2 border-t border-hairline">
                <button
                  type="button"
                  onClick={() => setSkillFilter('all')}
                  className={`px-2.5 h-6 rounded-md text-[11.5px] whitespace-nowrap cursor-pointer ${
                    skillFilter === 'all'
                      ? 'bg-accent-soft text-accent font-medium'
                      : 'text-muted hover:text-strong'
                  }`}
                >
                  {isVi ? 'Mọi kỹ năng' : 'All skills'}
                </button>
                {LEARNING_SKILL_IDS.map((skillId) => (
                  <button
                    key={skillId}
                    type="button"
                    onClick={() => setSkillFilter(skillId)}
                    className={`px-2.5 h-6 rounded-md text-[11.5px] whitespace-nowrap cursor-pointer ${
                      skillFilter === skillId
                        ? 'bg-accent-soft text-accent font-medium'
                        : 'text-muted hover:text-strong'
                    }`}
                  >
                    {isVi ? SKILL_LABELS[skillId].vi : SKILL_LABELS[skillId].en}
                  </button>
                ))}
              </div>
            </div>

            {goalFilter === 'other_languages' && (
              <div className="glass rounded-xl p-3.5 border border-hairline flex flex-wrap items-center justify-between gap-2 text-xs">
                <span className="inline-flex items-center gap-1.5 text-muted">
                  <Globe2 className="w-4 h-4 text-accent" aria-hidden="true" />
                  <span>
                    {isVi
                      ? `Ngôn ngữ đang bật trong Language Registry (${supportedLocales.length}): `
                      : `Enabled languages in Language Registry (${supportedLocales.length}): `}
                    {supportedLocales
                      .map((l) => `${l.nativeName} (${l.locale.toUpperCase()})`)
                      .join(' · ')}
                  </span>
                </span>
              </div>
            )}

            {filteredCourses.length === 0 ? (
              <ExperienceEmptyState
                title={
                  isVi
                    ? 'Chưa có học liệu xuất bản khớp bộ lọc này'
                    : 'No published packages match this filter'
                }
                description={
                  isVi
                    ? 'Hệ thống chỉ hiển thị các gói bài đã xuất bản thật. Bạn có thể xem tất cả khoá học hoặc luyện kỹ năng trực tiếp với AI Tutor.'
                    : 'Only published courses are shown. Browse all courses or train with AI Tutor.'
                }
                actionLabel={isVi ? 'Xem tất cả khoá học' : 'Show all courses'}
                onAction={() => {
                  setGoalFilter('all');
                  setSkillFilter('all');
                  setSearchQuery('');
                }}
                secondaryActionLabel={isVi ? 'Mở AI Tutor' : 'Open AI Tutor'}
                onSecondaryAction={() => setSection('tutor')}
              />
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {filteredCourses.map((pkg) => {
                  const isDone = completedIds.has(pkg.id);
                  const goals = inferPackageGoalIds(pkg)
                    .slice(0, 2)
                    .map((gid) => {
                      const found = goalCatalog.find((g) => g.goalId === gid);
                      return found
                        ? isVi
                          ? found.shortLabels.vi
                          : found.shortLabels.en
                        : gid;
                    });
                  const skills = inferPackageSkillIds(pkg)
                    .slice(0, 3)
                    .map((s) => (isVi ? SKILL_LABELS[s].vi : SKILL_LABELS[s].en));
                  return (
                    <article
                      key={pkg.id}
                      className="glass rounded-xl p-4 border border-hairline flex flex-col justify-between gap-3"
                    >
                      <div className="space-y-1.5">
                        <div className="flex items-center justify-between gap-2 text-[11px] text-subtle tabular-nums">
                          <span>
                            {LEARNING_LEVEL_LABELS[pkg.learningLevel].cefr} ·{' '}
                            <Clock className="w-3 h-3 inline -mt-0.5" aria-hidden="true" />{' '}
                            {estimatePackageMinutes(pkg)}m
                          </span>
                          {isDone && (
                            <span className="text-success font-medium">
                              {isVi ? 'Hoàn thành' : 'Completed'}
                            </span>
                          )}
                        </div>
                        <h3 className="text-sm font-medium text-strong">
                          {getPackageTitle(pkg, interfaceLocale)}
                        </h3>
                        <p className="text-xs text-muted line-clamp-2 leading-relaxed">
                          {getPackageSummary(pkg, interfaceLocale)}
                        </p>
                        <p className="text-[11px] text-subtle">
                          {[...goals, ...skills].join(' · ')}
                        </p>
                      </div>
                      <div className="pt-2 border-t border-hairline flex items-center justify-between gap-2">
                        <span className="text-[11px] text-subtle tabular-nums">
                          {pkg.conceptCount} {isVi ? 'mục kiến thức' : 'items'}
                        </span>
                        <Button
                          variant="secondary"
                          size="sm"
                          icon={<Play className="w-3 h-3" aria-hidden="true" />}
                          onClick={() => onStartPackage(pkg.id)}
                        >
                          {isDone
                            ? isVi
                              ? 'Ôn lại'
                              : 'Review'
                            : isVi
                              ? 'Vào học'
                              : 'Study'}
                        </Button>
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </section>
        )}

        {/* SECTION: EXAM PREP (IELTS & TOEIC — TRUTHFUL AVAILABILITY) */}
        {section === 'exam_prep' && (
          <section className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* IELTS Pathway */}
              <article className="glass rounded-2xl p-5 border border-hairline flex flex-col justify-between gap-4">
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <h2 className="text-sm font-medium text-strong">
                      {isVi ? 'Lộ trình IELTS (4 kỹ năng)' : 'IELTS 4-Skill Pathway'}
                    </h2>
                    <span className="text-[11px] text-subtle tabular-nums">
                      {ieltsGoal?.availability === 'coming_soon'
                        ? isVi
                          ? 'Đang bổ sung bộ đề'
                          : 'Mock sets coming soon'
                        : isVi
                          ? `${ieltsGoal?.matchingPackageCount ?? 0} gói bài`
                          : `${ieltsGoal?.matchingPackageCount ?? 0} packages`}
                    </span>
                  </div>
                  <p className="text-xs text-muted leading-relaxed">
                    {isVi
                      ? 'Phân tách rõ Listening, Reading, Writing và Speaking. Bài chấm AI chỉ đưa phản hồi theo tiêu chí hỗ trợ tự học — không thay thế điểm thi chính thức.'
                      : 'Structured around Listening, Reading, Writing, and Speaking. AI feedback is rubric-based study guidance and not an official IELTS score.'}
                  </p>
                  <p className="text-[11px] text-subtle">
                    {isVi
                      ? 'Trọng tâm: Nghe · Đọc · Viết luận · Phản xạ nói'
                      : 'Focus: Listening · Reading · Task Writing · Speaking'}
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-hairline">
                  <Button
                    variant="primary"
                    size="sm"
                    onClick={() => setSection('tutor')}
                  >
                    {isVi ? 'Luyện viết & nói với AI Tutor' : 'Practice with AI Tutor'}
                  </Button>
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() => {
                      setGoalFilter('ielts');
                      setSection('courses');
                    }}
                  >
                    {isVi ? 'Xem học liệu IELTS' : 'View IELTS lessons'}
                  </Button>
                </div>
              </article>

              {/* TOEIC Pathway */}
              <article className="glass rounded-2xl p-5 border border-hairline flex flex-col justify-between gap-4">
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <h2 className="text-sm font-medium text-strong">
                      {isVi ? 'Lộ trình TOEIC (Nghe & Đọc)' : 'TOEIC Listening & Reading'}
                    </h2>
                    <span className="text-[11px] text-subtle tabular-nums">
                      {toeicGoal?.availability === 'coming_soon'
                        ? isVi
                          ? 'Đang bổ sung bộ đề'
                          : 'Mock sets coming soon'
                        : isVi
                          ? `${toeicGoal?.matchingPackageCount ?? 0} gói bài`
                          : `${toeicGoal?.matchingPackageCount ?? 0} packages`}
                    </span>
                  </div>
                  <p className="text-xs text-muted leading-relaxed">
                    {isVi
                      ? 'Tập trung kỹ năng Nghe, Đọc hiểu tình huống ứng dụng, từ vựng và ngữ pháp trọng tâm. Bài thi bấm giờ đầy đủ chỉ mở khi có bộ câu hỏi chuẩn xuất bản.'
                      : 'Focused Listening, applied Reading comprehension, vocabulary, and grammar patterns. Full timed tests unlock only when complete published sets exist.'}
                  </p>
                  <p className="text-[11px] text-subtle">
                    {isVi
                      ? 'Trọng tâm: Nghe hiểu · Đọc hiểu · Ngữ pháp · Từ vựng'
                      : 'Focus: Listening · Reading · Grammar · Vocabulary'}
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-hairline">
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() => {
                      setGoalFilter('toeic');
                      setSection('courses');
                    }}
                  >
                    {isVi ? 'Xem học liệu TOEIC' : 'View TOEIC lessons'}
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => setSection('planner')}
                  >
                    {isVi ? 'Lên lịch ôn thi' : 'Schedule prep'}
                  </Button>
                </div>
              </article>
            </div>
          </section>
        )}

        {/* SECTION: STUDY PLANNER */}
        {section === 'planner' && (
          <HighSchoolStudyPlanner
            interfaceLocale={interfaceLocale}
            learningLocale={learningLocale}
            studyPlan={studyPlan}
            goalPrefs={goalPrefs}
            goalCatalog={goalCatalog}
            experience={experience}
            packages={packages}
            languages={languages}
            progressRecords={progressRecords}
            onSaveStudyPlan={onSaveStudyPlan}
            onStartPackage={onStartPackage}
          />
        )}

        {/* SECTION: AI TUTOR */}
        {section === 'tutor' && (
          <HighSchoolTutorWorkspace
            learner={activeLearner}
            experience={experience}
            goalPrefs={goalPrefs}
            goalCatalog={goalCatalog}
            interfaceLocale={interfaceLocale}
          />
        )}

        {/* SECTION: PROGRESS & GOALS */}
        {section === 'progress' && (
          <section className="space-y-4">
            <BentoGrid>
              <BentoCard className="bento-span-4 space-y-1">
                <p className="text-xs text-subtle">
                  {isVi ? 'Khoá đã hoàn thành' : 'Completed Courses'}
                </p>
                <p className="text-xl font-medium text-strong tabular-nums">
                  {completedIds.size}
                </p>
              </BentoCard>
              <BentoCard className="bento-span-4 space-y-1">
                <p className="text-xs text-subtle">
                  {isVi ? 'Từ vựng đã nắm vững' : 'Mastered Words'}
                </p>
                <p className="text-xl font-medium text-strong tabular-nums">
                  {masteredCount}
                </p>
                <p className="text-[11px] text-muted tabular-nums">
                  {trickyCount} {isVi ? 'từ cần ôn SRS' : 'due for SRS'}
                </p>
              </BentoCard>
              <BentoCard className="bento-span-4 space-y-1">
                <p className="text-xs text-subtle">
                  {isVi ? 'Nhịp học đều đặn' : 'Study Consistency'}
                </p>
                <p className="text-xl font-medium text-strong tabular-nums">
                  {streakSummary.currentStreak} {isVi ? 'ngày' : 'days'}
                </p>
                <p className="text-[11px] text-muted tabular-nums">
                  {isVi
                    ? `Hoàn thành ${weeklyPct}% quỹ tuần`
                    : `${weeklyPct}% of weekly budget`}
                </p>
              </BentoCard>
            </BentoGrid>

            <div className="glass rounded-2xl p-4 sm:p-5 border border-hairline">
              <GoalSelectorPanel
                interfaceLocale={interfaceLocale}
                goalCatalog={goalCatalog}
                goalPrefs={goalPrefs}
                languages={languages}
                currentLearningLocale={learningLocale}
                gradeLevel={experience.gradeLevel}
                onSave={onSaveGoalPreferences}
                onChangeLearningLocale={onChangeLearningLocale}
              />
            </div>
          </section>
        )}

        {/* SECTION: LIBRARY */}
        {section === 'library' && (
          <section className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <button
              type="button"
              onClick={onOpenWordReview}
              className="glass rounded-2xl p-4 border border-hairline text-left space-y-2 hover:bg-surface transition-colors cursor-pointer"
            >
              <Target className="w-5 h-5 text-accent" aria-hidden="true" />
              <h3 className="text-xs sm:text-sm font-medium text-strong">
                {isVi ? 'Ôn từ vựng lặp lại ngắt quãng' : 'Spaced Repetition Review'}
              </h3>
              <p className="text-xs text-muted tabular-nums">
                {isVi
                  ? `${trickyCount} từ cần ôn · ${masteredCount} từ đã thuộc`
                  : `${trickyCount} due · ${masteredCount} mastered`}
              </p>
            </button>

            <button
              type="button"
              onClick={() => onNavigateTab('stories')}
              className="glass rounded-2xl p-4 border border-hairline text-left space-y-2 hover:bg-surface transition-colors cursor-pointer"
            >
              <BookOpen className="w-5 h-5 text-accent" aria-hidden="true" />
              <h3 className="text-xs sm:text-sm font-medium text-strong">
                {isVi ? 'Đọc truyện & bài đọc song ngữ' : 'Bilingual Reading Library'}
              </h3>
              <p className="text-xs text-muted">
                {isVi
                  ? 'Đọc ngữ cảnh dài, tra cụm từ và mở rộng vốn diễn đạt.'
                  : 'Long-form contextual reading with bilingual notes.'}
              </p>
            </button>

            <button
              type="button"
              onClick={() => onNavigateTab('audiobooks')}
              className="glass rounded-2xl p-4 border border-hairline text-left space-y-2 hover:bg-surface transition-colors cursor-pointer"
            >
              <Headphones className="w-5 h-5 text-accent" aria-hidden="true" />
              <h3 className="text-xs sm:text-sm font-medium text-strong">
                {isVi ? 'Sách nói & Luyện nghe mở rộng' : 'Audiobooks & Listening'}
              </h3>
              <p className="text-xs text-muted flex items-center justify-between">
                <span>
                  {isVi
                    ? 'Nghe chủ động theo tốc độ tuỳ chỉnh.'
                    : 'Active listening at your preferred pace.'}
                </span>
                <ArrowRight className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              </p>
            </button>
          </section>
        )}
      </div>
    </div>
  );
}
