'use client';

import { useMemo, useState } from 'react';
import {
  ArrowRight,
  BookOpen,
  Compass,
  Flame,
  Gamepad2,
  Headphones,
  MessageSquare,
  PenTool,
  Play,
  Search,
  Sparkles,
  Target,
  TrendingUp,
} from 'lucide-react';
import type {
  LearnerGoalPreferences,
  LearnerProfile,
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
import { DailyGoalProgressRing } from '@/components/tm-ui/DailyGoalProgressRing';
import { ExperienceEmptyState } from '@/components/experiences/shared/ExperienceEmptyState';
import { GoalSelectorPanel } from '@/components/experiences/shared/GoalSelectorPanel';
import { AiRoleplayPractice } from '@/components/experiences/AiRoleplayPractice';
import { AiWritingCoach } from '@/components/experiences/AiWritingCoach';

type MiddleSection = 'home' | 'explore' | 'practice' | 'progress';
type PracticeTool = 'speaking' | 'writing';

interface MiddleSchoolWorkspaceProps {
  learners: LearnerProfile[];
  activeLearner: LearnerProfile;
  experience: ResolvedLearnerExperience;
  goalPrefs: LearnerGoalPreferences;
  goalCatalog: LearningGoalCatalogItem[];
  languages: LocaleConfig[];
  packages: LearningPackageSummary[];
  recommendedPackages: LearningPackageSummary[];
  progressRecords: LessonProgressRecord[];
  dailyUsedMinutes: number;
  dailyLimitMinutes: number;
  interfaceLocale: string;
  onSelectLearner: (learnerId: string) => void;
  onStartPackage: (packageId: string) => void;
  onNavigateTab: (tab: AppTab) => void;
  onOpenWordReview: () => void;
  onSaveGoalPreferences: (next: LearnerGoalPreferences) => Promise<void> | void;
  onChangeLearningLocale: (locale: string) => Promise<void> | void;
}

export function MiddleSchoolWorkspace({
  learners,
  activeLearner,
  experience,
  goalPrefs,
  goalCatalog,
  languages,
  packages,
  recommendedPackages,
  progressRecords,
  dailyUsedMinutes,
  dailyLimitMinutes,
  interfaceLocale,
  onSelectLearner,
  onStartPackage,
  onNavigateTab,
  onOpenWordReview,
  onSaveGoalPreferences,
  onChangeLearningLocale,
}: MiddleSchoolWorkspaceProps) {
  const isVi = interfaceLocale === 'vi';
  const [section, setSection] = useState<MiddleSection>('home');
  const [practiceTool, setPracticeTool] = useState<PracticeTool>('speaking');
  const [goalFilter, setGoalFilter] = useState<LearningGoalId | 'all'>('all');
  const [skillFilter, setSkillFilter] = useState<LearningSkillId | 'all'>('all');
  const [searchQuery, setSearchQuery] = useState('');

  const learningLocale = activeLearner.preferences.learningLocale || 'en';
  const localeConfig = languages.find((l) => l.locale === learningLocale);
  const levelInfo = LEARNING_LEVEL_LABELS[experience.learningLevel];
  const primaryGoalItem = goalCatalog.find(
    (g) => g.goalId === goalPrefs.primaryGoalId
  );

  const completedPackageIds = useMemo(
    () => new Set(progressRecords.filter((r) => r.completed).map((r) => r.lessonId)),
    [progressRecords]
  );

  const inProgressRecord = useMemo(
    () =>
      progressRecords.find(
        (r) => !r.completed && r.completedActivityIds.length > 0
      ) ?? null,
    [progressRecords]
  );

  const continuePackage = useMemo(() => {
    if (inProgressRecord) {
      const found = packages.find((p) => p.id === inProgressRecord.lessonId);
      if (found) return found;
    }
    return recommendedPackages[0] ?? null;
  }, [inProgressRecord, packages, recommendedPackages]);

  const streakSummary = useMemo(
    () =>
      computeGoalStreak(activeLearner.id, {
        includeToday: dailyUsedMinutes >= dailyLimitMinutes,
      }),
    [activeLearner.id, dailyUsedMinutes, dailyLimitMinutes]
  );

  const trickyCount = useMemo(
    () => getTrickyWordsForReview(activeLearner.id).length,
    [activeLearner.id]
  );
  const masteredCount = useMemo(
    () => getMasteredWordsList(activeLearner.id).length,
    [activeLearner.id]
  );

  const exploredPackages = useMemo(() => {
    const filtered = recommendPackagesForLearner({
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
    if (!q) return filtered;
    return filtered.filter((pkg) => {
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

  const activeGoalCatalogItem =
    goalFilter === 'all'
      ? null
      : goalCatalog.find((g) => g.goalId === goalFilter) ?? null;

  const sectionItems: Array<{
    id: MiddleSection;
    label: string;
    icon: typeof Compass;
  }> = [
    { id: 'home', label: isVi ? 'Tổng quan' : 'Home', icon: Sparkles },
    { id: 'explore', label: isVi ? 'Khám phá lộ trình' : 'Explore', icon: Compass },
    { id: 'practice', label: isVi ? 'Luyện kỹ năng' : 'Practice', icon: MessageSquare },
    { id: 'progress', label: isVi ? 'Tiến độ & Mục tiêu' : 'Progress', icon: TrendingUp },
  ];

  const metaParts = [
    experience.gradeLevel && experience.gradeLevel > 0
      ? isVi
        ? `Lớp ${experience.gradeLevel}`
        : `Grade ${experience.gradeLevel}`
      : `${activeLearner.ageYears} ${isVi ? 'tuổi' : 'yrs'}`,
    `${levelInfo.cefr} (${isVi ? levelInfo.vi : levelInfo.en})`,
    localeConfig?.nativeName ?? learningLocale.toUpperCase(),
    primaryGoalItem
      ? isVi
        ? primaryGoalItem.labels.vi
        : primaryGoalItem.labels.en
      : null,
  ].filter(Boolean);

  return (
    <div className="space-y-5 min-w-0 w-full">
      {/* Compact Workspace Header */}
      <section className="glass rounded-2xl p-4 sm:p-5 border border-hairline flex flex-col gap-3.5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="space-y-1 min-w-0">
            <h1 className="text-base sm:text-lg font-medium text-strong truncate">
              {isVi
                ? `Chào ${activeLearner.nickname}, cùng tiếp tục hôm nay nhé`
                : `Welcome back, ${activeLearner.nickname}`}
            </h1>
            <p className="text-xs text-muted">{metaParts.join(' · ')}</p>
          </div>

          {learners.length > 1 && (
            <div className="flex flex-wrap items-center gap-1.5">
              {learners.map((profile) => {
                const selected = profile.id === activeLearner.id;
                return (
                  <button
                    key={profile.id}
                    type="button"
                    onClick={() => onSelectLearner(profile.id)}
                    className={`px-2.5 h-7 rounded-md border text-xs transition-colors cursor-pointer ${
                      selected
                        ? 'surface-selected text-strong font-medium'
                        : 'border-hairline glass-subtle text-muted hover:text-strong'
                    }`}
                  >
                    {profile.nickname}
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Workspace Section Switcher */}
        <div
          role="tablist"
          aria-label={isVi ? 'Không gian học Cấp 2' : 'Middle school sections'}
          className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pt-1 border-t border-hairline"
        >
          {sectionItems.map((item) => {
            const Icon = item.icon;
            const active = section === item.id;
            return (
              <button
                key={item.id}
                type="button"
                role="tab"
                aria-selected={active}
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

      {/* SECTION 1: GUIDED HOME */}
      {section === 'home' && (
        <div className="space-y-5">
          <BentoGrid>
            {/* Hero Tile: Continue Learning (Single Dominant CTA) */}
            <BentoCard className="bento-span-8 flex flex-col justify-between gap-4">
              {continuePackage ? (
                <>
                  <div className="space-y-2">
                    <p className="text-[11px] font-medium uppercase tracking-wider text-accent">
                      {inProgressRecord
                        ? isVi
                          ? 'Tiếp tục bài đang học'
                          : 'Continue where you left off'
                        : isVi
                          ? 'Gợi ý bước tiếp theo'
                          : 'Recommended next step'}
                    </p>
                    <h2 className="text-sm sm:text-base font-medium text-strong">
                      {getPackageTitle(continuePackage, interfaceLocale)}
                    </h2>
                    <p className="text-xs text-muted leading-relaxed line-clamp-2">
                      {getPackageSummary(continuePackage, interfaceLocale)}
                    </p>
                    <p className="text-xs text-subtle tabular-nums">
                      {[
                        `${estimatePackageMinutes(continuePackage)} ${isVi ? 'phút' : 'min'}`,
                        `${continuePackage.conceptCount} ${isVi ? 'mục từ' : 'items'}`,
                        LEARNING_LEVEL_LABELS[continuePackage.learningLevel].cefr,
                      ].join(' · ')}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2.5 pt-2 border-t border-hairline">
                    <Button
                      variant="primary"
                      size="lg"
                      icon={<Play className="w-3.5 h-3.5" aria-hidden="true" />}
                      onClick={() => onStartPackage(continuePackage.id)}
                    >
                      {inProgressRecord
                        ? isVi
                          ? 'Tiếp tục ngay'
                          : 'Resume lesson'
                        : isVi
                          ? 'Bắt đầu bài học'
                          : 'Start lesson'}
                    </Button>
                    <Button
                      variant="secondary"
                      size="md"
                      onClick={() => setSection('explore')}
                    >
                      {isVi ? 'Xem tất cả lộ trình' : 'Browse all pathways'}
                    </Button>
                  </div>
                </>
              ) : (
                <ExperienceEmptyState
                  title={
                    isVi
                      ? 'Chưa có bài học phù hợp cho bộ lọc này'
                      : 'No published lessons match yet'
                  }
                  description={
                    isVi
                      ? 'Bạn có thể khám phá kho bài học hiện có hoặc luyện nói, luyện viết với AI Coach.'
                      : 'Explore the available catalog or practice speaking and writing with AI Coach.'
                  }
                  actionLabel={isVi ? 'Khám phá bài học' : 'Explore lessons'}
                  onAction={() => setSection('explore')}
                />
              )}
            </BentoCard>

            {/* Side Tile: Daily Goal + Personal Streak */}
            <BentoCard className="bento-span-4 flex flex-col justify-between gap-4">
              <div className="flex items-center justify-between gap-3">
                <div className="space-y-1">
                  <h2 className="text-xs font-medium text-strong">
                    {isVi ? 'Nhịp học cá nhân' : 'Personal Rhythm'}
                  </h2>
                  <p className="text-xs text-muted tabular-nums">
                    {dailyUsedMinutes}/{dailyLimitMinutes}{' '}
                    {isVi ? 'phút hôm nay' : 'min today'}
                  </p>
                </div>
                <DailyGoalProgressRing
                  dailyUsedMinutes={dailyUsedMinutes}
                  dailyLimitMinutes={dailyLimitMinutes}
                  isVi={isVi}
                  minutesUnit={isVi ? 'phút' : 'min'}
                />
              </div>

              <div className="grid grid-cols-2 gap-2 text-xs tabular-nums">
                <div className="surface-muted rounded-lg p-2.5">
                  <div className="flex items-center gap-1 text-subtle text-[11px]">
                    <Flame className="w-3.5 h-3.5 text-accent" aria-hidden="true" />
                    <span>{isVi ? 'Chuỗi ngày' : 'Streak'}</span>
                  </div>
                  <p className="text-sm font-medium text-strong mt-0.5">
                    {streakSummary.currentStreak} {isVi ? 'ngày' : 'd'}
                  </p>
                </div>
                <div className="surface-muted rounded-lg p-2.5">
                  <div className="text-subtle text-[11px]">
                    {isVi ? 'Cần ôn tập' : 'Due review'}
                  </div>
                  <p className="text-sm font-medium text-strong mt-0.5">
                    {trickyCount} {isVi ? 'từ' : 'words'}
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={onOpenWordReview}
                >
                  {isVi ? 'Ôn từ vựng thông minh' : 'Review vocabulary'}
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setSection('progress')}
                >
                  {isVi ? 'Đổi mục tiêu' : 'Edit goals'}
                </Button>
              </div>
            </BentoCard>
          </BentoGrid>

          {/* 6 Skill Entry Points */}
          <section className="glass rounded-2xl p-4 sm:p-5 border border-hairline space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-xs sm:text-sm font-medium text-strong">
                {isVi ? 'Luyện tập theo 6 kỹ năng' : 'Practice by 6 Skills'}
              </h2>
              <button
                type="button"
                onClick={() => setSection('explore')}
                className="text-xs text-accent hover:underline inline-flex items-center gap-1 cursor-pointer"
              >
                <span>{isVi ? 'Lọc theo mục tiêu' : 'Filter by goal'}</span>
                <ArrowRight className="w-3 h-3" aria-hidden="true" />
              </button>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2">
              {LEARNING_SKILL_IDS.map((skillId) => {
                const label = isVi
                  ? SKILL_LABELS[skillId].vi
                  : SKILL_LABELS[skillId].en;
                return (
                  <button
                    key={skillId}
                    type="button"
                    onClick={() => {
                      if (skillId === 'speaking') {
                        setPracticeTool('speaking');
                        setSection('practice');
                      } else if (skillId === 'writing') {
                        setPracticeTool('writing');
                        setSection('practice');
                      } else {
                        setSkillFilter(skillId);
                        setSection('explore');
                      }
                    }}
                    className="surface-muted hover:bg-surface border border-hairline rounded-xl px-3 py-2.5 min-h-[44px] text-left transition-colors cursor-pointer"
                  >
                    <p className="text-xs font-medium text-strong">{label}</p>
                    <p className="text-[11px] text-subtle mt-0.5">
                      {skillId === 'speaking' || skillId === 'writing'
                        ? isVi
                          ? 'Luyện với AI'
                          : 'AI practice'
                        : isVi
                          ? 'Xem bài học'
                          : 'View lessons'}
                    </p>
                  </button>
                );
              })}
            </div>
          </section>

          {/* Active Goals + Stories / Audiobooks / Games Quick Access */}
          <BentoGrid>
            <BentoCard className="bento-span-7 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-xs sm:text-sm font-medium text-strong flex items-center gap-1.5">
                  <Target className="w-4 h-4 text-accent" aria-hidden="true" />
                  <span>{isVi ? 'Mục tiêu đang theo đuổi' : 'Active Goals'}</span>
                </h2>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setSection('progress')}
                >
                  {isVi ? 'Tuỳ chỉnh' : 'Customize'}
                </Button>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {goalPrefs.goals
                  .filter((g) => g.status === 'active')
                  .slice(0, 4)
                  .map((g) => {
                    const cat = goalCatalog.find((c) => c.goalId === g.goalId);
                    if (!cat) return null;
                    return (
                      <button
                        key={g.goalId}
                        type="button"
                        onClick={() => {
                          setGoalFilter(g.goalId);
                          setSkillFilter('all');
                          setSection('explore');
                        }}
                        className="text-left surface-muted hover:bg-surface border border-hairline rounded-xl p-3 transition-colors cursor-pointer"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-medium text-strong">
                            {isVi ? cat.labels.vi : cat.labels.en}
                          </span>
                          {g.goalId === goalPrefs.primaryGoalId && (
                            <span className="text-[11px] text-accent">
                              {isVi ? 'Chính' : 'Primary'}
                            </span>
                          )}
                        </div>
                        <p className="text-[11px] text-subtle mt-1 tabular-nums">
                          {cat.availability === 'coming_soon'
                            ? isVi
                              ? 'Đang bổ sung gói chuyên sâu'
                              : 'Dedicated packs coming soon'
                            : isVi
                              ? `${cat.matchingPackageCount ?? 0} bài học sẵn sàng`
                              : `${cat.matchingPackageCount ?? 0} lessons ready`}
                        </p>
                      </button>
                    );
                  })}
              </div>
            </BentoCard>

            <BentoCard className="bento-span-5 space-y-2.5">
              <h2 className="text-xs sm:text-sm font-medium text-strong">
                {isVi ? 'Mở rộng thực hành' : 'More Ways to Practice'}
              </h2>
              <div className="space-y-2">
                <button
                  type="button"
                  onClick={() => onNavigateTab('stories')}
                  className="w-full flex items-center justify-between gap-2 surface-muted hover:bg-surface border border-hairline rounded-xl px-3 py-2.5 min-h-[44px] text-left cursor-pointer"
                >
                  <span className="inline-flex items-center gap-2 text-xs font-medium text-strong">
                    <BookOpen className="w-4 h-4 text-accent" aria-hidden="true" />
                    <span>{isVi ? 'Đọc truyện song ngữ' : 'Bilingual Stories'}</span>
                  </span>
                  <ArrowRight className="w-3.5 h-3.5 text-subtle" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={() => onNavigateTab('audiobooks')}
                  className="w-full flex items-center justify-between gap-2 surface-muted hover:bg-surface border border-hairline rounded-xl px-3 py-2.5 min-h-[44px] text-left cursor-pointer"
                >
                  <span className="inline-flex items-center gap-2 text-xs font-medium text-strong">
                    <Headphones className="w-4 h-4 text-accent" aria-hidden="true" />
                    <span>{isVi ? 'Nghe sách nói tự do' : 'Audiobooks'}</span>
                  </span>
                  <ArrowRight className="w-3.5 h-3.5 text-subtle" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={() => onNavigateTab('games')}
                  className="w-full flex items-center justify-between gap-2 surface-muted hover:bg-surface border border-hairline rounded-xl px-3 py-2.5 min-h-[44px] text-left cursor-pointer"
                >
                  <span className="inline-flex items-center gap-2 text-xs font-medium text-strong">
                    <Gamepad2 className="w-4 h-4 text-accent" aria-hidden="true" />
                    <span>{isVi ? 'Luyện phản xạ từ vựng' : 'Vocabulary Drills'}</span>
                  </span>
                  <ArrowRight className="w-3.5 h-3.5 text-subtle" aria-hidden="true" />
                </button>
              </div>
            </BentoCard>
          </BentoGrid>
        </div>
      )}

      {/* SECTION 2: EXPLORE BY 6 GOALS & 6 SKILLS */}
      {section === 'explore' && (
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
                      ? 'Tìm chủ đề, từ vựng, kỹ năng...'
                      : 'Search topics, vocabulary, skills...'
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

          {activeGoalCatalogItem?.availability === 'coming_soon' &&
          exploredPackages.length === 0 ? (
            <ExperienceEmptyState
              title={
                isVi
                  ? `Học liệu chuyên sâu cho ${activeGoalCatalogItem.labels.vi} đang được biên soạn`
                  : `Dedicated ${activeGoalCatalogItem.labels.en} packs are coming soon`
              }
              description={
                isVi
                  ? 'TM-Lingo chỉ hiển thị các gói bài đã xuất bản thật. Trong lúc chờ, bạn có thể luyện kỹ năng nền tảng hoặc luyện viết/nói với AI Coach.'
                  : 'TM-Lingo only shows published lessons. Meanwhile, you can strengthen core skills or practice with AI Coach.'
              }
              actionLabel={isVi ? 'Xem tất cả bài học' : 'Show all lessons'}
              onAction={() => {
                setGoalFilter('all');
                setSkillFilter('all');
              }}
              secondaryActionLabel={isVi ? 'Luyện cùng AI Coach' : 'Open AI Coach'}
              onSecondaryAction={() => setSection('practice')}
            />
          ) : exploredPackages.length === 0 ? (
            <ExperienceEmptyState
              title={
                isVi
                  ? 'Không tìm thấy bài học khớp bộ lọc'
                  : 'No lessons match your current filter'
              }
              description={
                isVi
                  ? 'Hãy thử xoá bớt bộ lọc kỹ năng hoặc từ khoá tìm kiếm.'
                  : 'Try clearing the skill filter or search term.'
              }
              actionLabel={isVi ? 'Đặt lại bộ lọc' : 'Reset filters'}
              onAction={() => {
                setGoalFilter('all');
                setSkillFilter('all');
                setSearchQuery('');
              }}
            />
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {exploredPackages.map((pkg) => {
                const isDone = completedPackageIds.has(pkg.id);
                const pkgSkills = inferPackageSkillIds(pkg)
                  .slice(0, 3)
                  .map((s) => (isVi ? SKILL_LABELS[s].vi : SKILL_LABELS[s].en));
                const pkgGoals = inferPackageGoalIds(pkg)
                  .slice(0, 2)
                  .map((gid) => {
                    const match = goalCatalog.find((c) => c.goalId === gid);
                    return match
                      ? isVi
                        ? match.shortLabels.vi
                        : match.shortLabels.en
                      : gid;
                  });
                return (
                  <article
                    key={pkg.id}
                    className="glass rounded-xl p-4 border border-hairline flex flex-col justify-between gap-3"
                  >
                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between gap-2 text-[11px] text-subtle tabular-nums">
                        <span>
                          {LEARNING_LEVEL_LABELS[pkg.learningLevel].cefr} ·{' '}
                          {estimatePackageMinutes(pkg)}{' '}
                          {isVi ? 'phút' : 'min'}
                        </span>
                        {isDone && (
                          <span className="text-success font-medium">
                            {isVi ? 'Đã hoàn thành' : 'Completed'}
                          </span>
                        )}
                      </div>
                      <h3 className="text-xs sm:text-sm font-medium text-strong">
                        {getPackageTitle(pkg, interfaceLocale)}
                      </h3>
                      <p className="text-xs text-muted line-clamp-2 leading-relaxed">
                        {getPackageSummary(pkg, interfaceLocale)}
                      </p>
                      <p className="text-[11px] text-subtle">
                        {[...pkgGoals, ...pkgSkills].join(' · ')}
                      </p>
                    </div>
                    <div className="pt-2 border-t border-hairline flex items-center justify-between gap-2">
                      <span className="text-[11px] text-subtle tabular-nums">
                        {pkg.conceptCount} {isVi ? 'mục từ' : 'items'}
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
                            : 'Start'}
                      </Button>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </section>
      )}

      {/* SECTION 3: GUIDED PRACTICE (SPEAKING + WRITING + REVIEW) */}
      {section === 'practice' && (
        <section className="space-y-4">
          <div className="glass rounded-2xl p-4 border border-hairline flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              <Button
                variant={practiceTool === 'speaking' ? 'primary' : 'secondary'}
                size="md"
                icon={<MessageSquare className="w-3.5 h-3.5" aria-hidden="true" />}
                onClick={() => setPracticeTool('speaking')}
              >
                {isVi ? 'Hội thoại nhập vai AI' : 'AI Communication Roleplay'}
              </Button>
              <Button
                variant={practiceTool === 'writing' ? 'primary' : 'secondary'}
                size="md"
                icon={<PenTool className="w-3.5 h-3.5" aria-hidden="true" />}
                onClick={() => setPracticeTool('writing')}
              >
                {isVi ? 'Luyện viết có gợi ý' : 'Guided Writing Coach'}
              </Button>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <Button variant="ghost" size="sm" onClick={onOpenWordReview}>
                {isVi
                  ? `Ôn ${trickyCount} từ cần nhớ`
                  : `Review ${trickyCount} words`}
              </Button>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => onNavigateTab('games')}
              >
                {isVi ? 'Trò chơi từ vựng' : 'Word drills'}
              </Button>
            </div>
          </div>

          {practiceTool === 'speaking' ? (
            <AiRoleplayPractice learner={activeLearner} />
          ) : (
            <AiWritingCoach learner={activeLearner} />
          )}
        </section>
      )}

      {/* SECTION 4: PERSONAL PROGRESS & GOALS */}
      {section === 'progress' && (
        <section className="space-y-4">
          <BentoGrid>
            <BentoCard className="bento-span-4 space-y-1">
              <p className="text-xs text-subtle">
                {isVi ? 'Bài học đã hoàn thành' : 'Lessons Completed'}
              </p>
              <p className="text-xl font-medium text-strong tabular-nums">
                {completedPackageIds.size}
              </p>
              <p className="text-[11px] text-muted">
                {isVi ? 'Tính trên lộ trình hiện tại' : 'Across published courses'}
              </p>
            </BentoCard>
            <BentoCard className="bento-span-4 space-y-1">
              <p className="text-xs text-subtle">
                {isVi ? 'Từ vựng đã nắm vững' : 'Mastered Vocabulary'}
              </p>
              <p className="text-xl font-medium text-strong tabular-nums">
                {masteredCount}
              </p>
              <p className="text-[11px] text-muted tabular-nums">
                {isVi
                  ? `${trickyCount} từ đang trong hàng đợi ôn tập`
                  : `${trickyCount} words queued for review`}
              </p>
            </BentoCard>
            <BentoCard className="bento-span-4 space-y-1">
              <p className="text-xs text-subtle">
                {isVi ? 'Chuỗi ngày học liên tiếp' : 'Current Streak'}
              </p>
              <p className="text-xl font-medium text-strong tabular-nums">
                {streakSummary.currentStreak} {isVi ? 'ngày' : 'days'}
              </p>
              <p className="text-[11px] text-muted tabular-nums">
                {isVi
                  ? `Kỷ lục cá nhân: ${streakSummary.longestStreak} ngày`
                  : `Personal best: ${streakSummary.longestStreak} days`}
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
    </div>
  );
}
