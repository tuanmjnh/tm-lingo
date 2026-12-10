import { z } from 'zod';
import type {
  AgeGroupConfig,
  AgeGroupUiProfile,
  LearnerExperienceProfileId,
  LearnerGoalPreferences,
  LearnerLearningGoal,
  LearnerProfile,
  LearnerStudyPlan,
  LearningGoalAvailability,
  LearningGoalCatalogItem,
  LearningGoalId,
  LearningLevel,
  LearningPackageSummary,
  LearningSkillId,
  LessonProgressRecord,
  LocaleConfig,
  ResolvedLearnerExperience,
  StudyPlanTask,
} from '@/packages/contracts/types';

export const LEARNING_GOAL_IDS: readonly LearningGoalId[] = [
  'school_english',
  'communication',
  'ielts',
  'toeic',
  'academic_english',
  'other_languages',
] as const;

export const LEARNING_SKILL_IDS: readonly LearningSkillId[] = [
  'vocabulary',
  'grammar',
  'listening',
  'speaking',
  'reading',
  'writing',
] as const;

export const LEARNING_LEVEL_ORDER: readonly LearningLevel[] = [
  'starter',
  'foundation',
  'elementary',
  'intermediate',
  'upper_intermediate',
  'advanced',
] as const;

export const LEARNING_LEVEL_LABELS: Record<
  LearningLevel,
  { vi: string; en: string; cefr: string }
> = {
  starter: { vi: 'Mới bắt đầu', en: 'Starter', cefr: 'Pre-A1' },
  foundation: { vi: 'Nền tảng', en: 'Foundation', cefr: 'A1' },
  elementary: { vi: 'Sơ cấp', en: 'Elementary', cefr: 'A2' },
  intermediate: { vi: 'Trung cấp', en: 'Intermediate', cefr: 'B1' },
  upper_intermediate: {
    vi: 'Trung cao cấp',
    en: 'Upper Intermediate',
    cefr: 'B2',
  },
  advanced: { vi: 'Nâng cao', en: 'Advanced', cefr: 'C1' },
};

export const SKILL_LABELS: Record<LearningSkillId, { vi: string; en: string }> =
  {
    vocabulary: { vi: 'Từ vựng', en: 'Vocabulary' },
    grammar: { vi: 'Ngữ pháp', en: 'Grammar' },
    listening: { vi: 'Nghe hiểu', en: 'Listening' },
    speaking: { vi: 'Luyện nói', en: 'Speaking' },
    reading: { vi: 'Đọc hiểu', en: 'Reading' },
    writing: { vi: 'Luyện viết', en: 'Writing' },
  };

export const LEARNING_GOAL_CATALOG: readonly LearningGoalCatalogItem[] = [
  {
    goalId: 'school_english',
    labels: {
      vi: 'Tiếng Anh trường học',
      en: 'School English',
    },
    shortLabels: {
      vi: 'Trường học',
      en: 'School',
    },
    descriptions: {
      vi: 'Từ vựng, ngữ pháp ứng dụng, đọc hiểu và luyện viết theo chủ đề học đường, dễ dàng ôn lại nền tảng khi cần.',
      en: 'Curriculum-aligned vocabulary, applied grammar, reading, and writing with easy revision of earlier foundations.',
    },
    recommendedSkills: ['vocabulary', 'grammar', 'reading', 'writing'],
    requiresTargetLocale: false,
    supportsTargetBand: false,
    defaultEmphasis: {
      middle_school: 'high',
      high_school: 'medium',
    },
    availability: 'active',
  },
  {
    goalId: 'communication',
    labels: {
      vi: 'Giao tiếp thực tế',
      en: 'Communication',
    },
    shortLabels: {
      vi: 'Giao tiếp',
      en: 'Communication',
    },
    descriptions: {
      vi: 'Hội thoại tình huống đời sống, luyện nghe phản xạ, phát âm tự nhiên và nhập vai AI an toàn.',
      en: 'Real-life scenarios, natural listening pace, supportive pronunciation practice, and guided AI role-play.',
    },
    recommendedSkills: ['listening', 'speaking', 'vocabulary'],
    requiresTargetLocale: false,
    supportsTargetBand: false,
    defaultEmphasis: {
      middle_school: 'high',
      high_school: 'high',
    },
    availability: 'active',
  },
  {
    goalId: 'ielts',
    labels: {
      vi: 'IELTS',
      en: 'IELTS',
    },
    shortLabels: {
      vi: 'IELTS',
      en: 'IELTS',
    },
    descriptions: {
      vi: 'Lộ trình 4 kỹ năng Nghe · Nói · Đọc · Viết theo mục tiêu cá nhân với phản hồi theo tiêu chí rõ ràng.',
      en: 'Four-skill Listening, Speaking, Reading, and Writing practice with transparent rubric feedback.',
    },
    recommendedSkills: ['listening', 'reading', 'writing', 'speaking'],
    requiresTargetLocale: false,
    supportsTargetBand: true,
    defaultEmphasis: {
      middle_school: 'exploratory',
      high_school: 'high',
    },
    availability: 'active',
  },
  {
    goalId: 'toeic',
    labels: {
      vi: 'TOEIC',
      en: 'TOEIC',
    },
    shortLabels: {
      vi: 'TOEIC',
      en: 'TOEIC',
    },
    descriptions: {
      vi: 'Luyện Nghe và Đọc hiểu ứng dụng, củng cố từ vựng & ngữ pháp trọng tâm theo dạng câu hỏi.',
      en: 'Focused Listening and Reading practice with targeted vocabulary and grammar review by question pattern.',
    },
    recommendedSkills: ['listening', 'reading', 'vocabulary', 'grammar'],
    requiresTargetLocale: false,
    supportsTargetBand: true,
    defaultEmphasis: {
      middle_school: 'exploratory',
      high_school: 'medium',
    },
    availability: 'active',
  },
  {
    goalId: 'academic_english',
    labels: {
      vi: 'Tiếng Anh học thuật',
      en: 'Academic English',
    },
    shortLabels: {
      vi: 'Học thuật',
      en: 'Academic',
    },
    descriptions: {
      vi: 'Từ vựng học thuật, collocations, đọc văn bản dài, ghi chú tóm tắt, diễn đạt lại (paraphrasing) và thuyết trình.',
      en: 'Academic vocabulary, collocations, long-form reading, note-taking, paraphrasing, and structured writing.',
    },
    recommendedSkills: ['reading', 'writing', 'vocabulary', 'grammar'],
    requiresTargetLocale: false,
    supportsTargetBand: false,
    defaultEmphasis: {
      middle_school: 'medium',
      high_school: 'high',
    },
    availability: 'active',
  },
  {
    goalId: 'other_languages',
    labels: {
      vi: 'Ngôn ngữ khác',
      en: 'Other Languages',
    },
    shortLabels: {
      vi: 'Đa ngôn ngữ',
      en: 'Other Langs',
    },
    descriptions: {
      vi: 'Học thêm ngôn ngữ đang mở trong Language Registry với cờ năng lực nghe, giải thích và phát âm trung thực.',
      en: 'Explore additional enabled languages from the Language Registry with truthful audio, explanation, and speech capabilities.',
    },
    recommendedSkills: ['vocabulary', 'listening', 'speaking', 'reading'],
    requiresTargetLocale: true,
    supportsTargetBand: false,
    defaultEmphasis: {
      middle_school: 'medium',
      high_school: 'medium',
    },
    availability: 'active',
  },
];

export const DEFAULT_UI_PROFILE: AgeGroupUiProfile = {
  visualDensity: 'medium',
  typographyScale: 'standard',
  touchTarget: 'md',
  accentTone: 'sky',
  illustrationEmphasis: 'balanced',
  showPhoneticsByDefault: true,
  showBilingualExplanation: true,
  defaultAudioSpeed: 1.0,
  defaultDailyMinutes: 25,
  recommendedModes: ['guided', 'flashcards', 'listening', 'explore', 'story'],
  interactionPacing: 'guided-step',
  gamificationStyle: 'badges-streaks',
};

const GOAL_ID_SCHEMA = z.enum([
  'ielts',
  'school_english',
  'communication',
  'toeic',
  'academic_english',
  'other_languages',
]);

const SKILL_ID_SCHEMA = z.enum([
  'vocabulary',
  'grammar',
  'listening',
  'speaking',
  'reading',
  'writing',
]);

const LEVEL_SCHEMA = z.enum([
  'starter',
  'foundation',
  'elementary',
  'intermediate',
  'upper_intermediate',
  'advanced',
]);

export const learnerLearningGoalSchema = z.object({
  goalId: GOAL_ID_SCHEMA,
  priority: z.number().int().min(1).max(10),
  status: z.enum(['active', 'paused', 'completed']),
  targetLocale: z
    .string()
    .regex(/^[a-zA-Z-]{2,10}$/)
    .optional(),
  targetLevel: LEVEL_SCHEMA.optional(),
  targetBand: z.string().trim().max(24).optional(),
  targetDate: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/)
    .nullable()
    .optional(),
  createdAt: z.string().max(40),
  updatedAt: z.string().max(40),
});

export const learnerGoalPreferencesSchema = z.object({
  learnerId: z.string().min(1).max(64),
  primaryGoalId: GOAL_ID_SCHEMA.nullable(),
  proficiencyLevel: LEVEL_SCHEMA,
  goals: z.array(learnerLearningGoalSchema).max(6),
  updatedAt: z.string().max(40),
});

export const studyPlanTaskSchema = z.object({
  id: z.string().min(1).max(64),
  title: z.string().trim().min(1).max(120),
  goalId: GOAL_ID_SCHEMA,
  skillId: SKILL_ID_SCHEMA,
  packageId: z.string().max(64).nullable().optional(),
  estimatedMinutes: z.number().int().min(5).max(180),
  scheduledDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  completed: z.boolean(),
  completedAt: z.string().max(40).nullable().optional(),
  source: z.enum(['recommended', 'manual', 'review', 'assessment']),
});

export const learnerStudyPlanSchema = z.object({
  learnerId: z.string().min(1).max(64),
  weeklyMinutesTarget: z.number().int().min(30).max(1200),
  tasks: z.array(studyPlanTaskSchema).max(60),
  updatedAt: z.string().max(40),
});

export interface ExperienceFeatureFlags {
  middleSchoolEnabled?: boolean;
  highSchoolEnabled?: boolean;
}

export function getExperienceFeatureFlags(): Required<ExperienceFeatureFlags> {
  return {
    middleSchoolEnabled:
      process.env.NEXT_PUBLIC_MIDDLE_SCHOOL_UX_ENABLED !== 'false',
    highSchoolEnabled:
      process.env.NEXT_PUBLIC_HIGH_SCHOOL_UX_ENABLED !== 'false',
  };
}

function inferProfileIdFromBandOrAge(
  ageBand: string,
  ageYears: number
): LearnerExperienceProfileId {
  const normalized = ageBand.trim().toLowerCase();
  if (normalized === '15-18' || normalized === 'high_school') {
    return 'high_school';
  }
  if (normalized === '12-14' || normalized === 'middle_school') {
    return 'middle_school';
  }
  if (normalized === '9-11' || normalized === 'primary_upper') {
    return 'primary_upper';
  }
  if (normalized === '6-8' || normalized === 'primary_lower') {
    return 'primary_lower';
  }
  if (normalized === '3-5' || normalized === 'preschool') {
    return 'preschool';
  }
  if (ageYears >= 15) return 'high_school';
  if (ageYears >= 12) return 'middle_school';
  if (ageYears >= 9) return 'primary_upper';
  if (ageYears >= 6) return 'primary_lower';
  return 'preschool';
}

function mapStageToProfileId(
  stage: AgeGroupConfig['stage'],
  fallbackBand: string,
  ageYears: number
): LearnerExperienceProfileId {
  if (
    stage === 'preschool' ||
    stage === 'primary_lower' ||
    stage === 'primary_upper' ||
    stage === 'middle_school' ||
    stage === 'high_school'
  ) {
    return stage;
  }
  return inferProfileIdFromBandOrAge(fallbackBand, ageYears);
}

/**
 * Single authoritative UX Experience Profile resolver shared by onboarding,
 * app shell navigation, dashboards, recommendations, and study planning.
 * Never treats gradeLevel as a language proficiency level.
 */
export function resolveLearnerExperience(
  learner: LearnerProfile | null | undefined,
  ageGroups: AgeGroupConfig[],
  options?: {
    goalPrefs?: LearnerGoalPreferences | null;
    flags?: ExperienceFeatureFlags;
  }
): ResolvedLearnerExperience {
  const flags = {
    ...getExperienceFeatureFlags(),
    ...(options?.flags ?? {}),
  };

  if (!learner) {
    return {
      profileId: 'preschool',
      ageGroupId: '3-5',
      ageGroup: ageGroups.find((g) => g.enabled && g.stage === 'preschool') ?? null,
      gradeLevel: null,
      learningLevel: 'starter',
      uiProfile: DEFAULT_UI_PROFILE,
      availableGoals: [...LEARNING_GOAL_IDS],
      isSecondaryProfile: false,
    };
  }

  const enabledGroups = ageGroups.filter((g) => g.enabled && !g.archivedAt);
  const matchedGroup =
    enabledGroups.find((g) => g.id === learner.ageBand) ??
    enabledGroups.find(
      (g) => learner.ageYears >= g.minAge && learner.ageYears <= g.maxAge
    ) ??
    ageGroups.find((g) => g.id === learner.ageBand) ??
    null;

  let profileId: LearnerExperienceProfileId = matchedGroup
    ? mapStageToProfileId(matchedGroup.stage, learner.ageBand, learner.ageYears)
    : inferProfileIdFromBandOrAge(learner.ageBand, learner.ageYears);

  // Safe rollback switches: if a secondary UX profile is explicitly disabled, fall back safely
  if (profileId === 'middle_school' && !flags.middleSchoolEnabled) {
    profileId = 'primary_upper';
  } else if (profileId === 'high_school' && !flags.highSchoolEnabled) {
    profileId = 'primary_upper';
  }

  const defaultLevel: LearningLevel =
    matchedGroup?.defaultLearningLevel ??
    (profileId === 'high_school'
      ? 'upper_intermediate'
      : profileId === 'middle_school'
        ? 'intermediate'
        : profileId === 'primary_upper'
          ? 'elementary'
          : profileId === 'primary_lower'
            ? 'foundation'
            : 'starter');

  // Proficiency is strictly separate from gradeLevel
  const learningLevel = options?.goalPrefs?.proficiencyLevel ?? defaultLevel;

  return {
    profileId,
    ageGroupId: matchedGroup?.id ?? learner.ageBand ?? '3-5',
    ageGroup: matchedGroup,
    gradeLevel:
      typeof learner.gradeLevel === 'number' ? learner.gradeLevel : null,
    learningLevel,
    uiProfile: matchedGroup?.uiProfile ?? DEFAULT_UI_PROFILE,
    availableGoals: [...LEARNING_GOAL_IDS],
    isSecondaryProfile:
      profileId === 'middle_school' || profileId === 'high_school',
  };
}

export function getDefaultGoalPreferences(
  learnerId: string,
  profileId: LearnerExperienceProfileId,
  fallbackLevel: LearningLevel
): LearnerGoalPreferences {
  const now = new Date().toISOString();
  const initialGoalIds: LearningGoalId[] =
    profileId === 'high_school'
      ? ['communication', 'academic_english']
      : ['school_english', 'communication'];

  return {
    learnerId,
    primaryGoalId: initialGoalIds[0],
    proficiencyLevel: fallbackLevel,
    goals: initialGoalIds.map((goalId, index) => ({
      goalId,
      priority: index + 1,
      status: 'active',
      createdAt: now,
      updatedAt: now,
    })),
    updatedAt: now,
  };
}

/**
 * Backward-compatible normalizer so legacy learner profiles without goals
 * always resolve cleanly without mutating or breaking old documents.
 */
export function normalizeLearnerGoalPreferences(
  raw: unknown,
  learnerId: string,
  profileId: LearnerExperienceProfileId,
  fallbackLevel: LearningLevel
): LearnerGoalPreferences {
  if (!raw || typeof raw !== 'object') {
    return getDefaultGoalPreferences(learnerId, profileId, fallbackLevel);
  }
  const parsed = learnerGoalPreferencesSchema.safeParse({
    ...(raw as Record<string, unknown>),
    learnerId,
  });
  if (!parsed.success) {
    return getDefaultGoalPreferences(learnerId, profileId, fallbackLevel);
  }
  const data = parsed.data;
  const deduped = new Map<LearningGoalId, LearnerLearningGoal>();
  for (const item of data.goals) {
    if (!deduped.has(item.goalId)) {
      deduped.set(item.goalId, item);
    }
  }
  const goals = Array.from(deduped.values())
    .sort((a, b) => a.priority - b.priority)
    .map((item, idx) => ({ ...item, priority: idx + 1 }));

  const activeGoals = goals.filter((g) => g.status === 'active');
  const primaryValid =
    data.primaryGoalId &&
    activeGoals.some((g) => g.goalId === data.primaryGoalId)
      ? data.primaryGoalId
      : activeGoals[0]?.goalId ?? null;

  return {
    learnerId,
    primaryGoalId: primaryValid,
    proficiencyLevel: data.proficiencyLevel,
    goals,
    updatedAt: data.updatedAt,
  };
}

export function normalizeLearnerStudyPlan(
  raw: unknown,
  learnerId: string,
  defaultWeeklyMinutes = 150
): LearnerStudyPlan {
  const now = new Date().toISOString();
  if (!raw || typeof raw !== 'object') {
    return {
      learnerId,
      weeklyMinutesTarget: defaultWeeklyMinutes,
      tasks: [],
      updatedAt: now,
    };
  }
  const parsed = learnerStudyPlanSchema.safeParse({
    ...(raw as Record<string, unknown>),
    learnerId,
  });
  if (!parsed.success) {
    return {
      learnerId,
      weeklyMinutesTarget: defaultWeeklyMinutes,
      tasks: [],
      updatedAt: now,
    };
  }
  return parsed.data;
}

/**
 * Derives truthful goal tags from a published package's explicit metadata or
 * real topic/locale attributes without fabricating exam datasets.
 */
export function inferPackageGoalIds(
  pkg: LearningPackageSummary
): LearningGoalId[] {
  if (Array.isArray(pkg.goalIds) && pkg.goalIds.length > 0) {
    return pkg.goalIds;
  }
  const inferred = new Set<LearningGoalId>();
  const topic = `${pkg.topicId} ${Object.values(pkg.titles).join(' ')}`.toLowerCase();

  if (topic.includes('ielts')) inferred.add('ielts');
  if (topic.includes('toeic')) inferred.add('toeic');
  if (
    topic.includes('academic') ||
    topic.includes('science') ||
    topic.includes('space') ||
    topic.includes('essay') ||
    topic.includes('research') ||
    pkg.learningLevel === 'upper_intermediate' ||
    pkg.learningLevel === 'advanced'
  ) {
    inferred.add('academic_english');
  }
  if (
    topic.includes('school') ||
    topic.includes('classroom') ||
    topic.includes('grammar') ||
    pkg.ageBand.some((b) => b === '12-14' || b === '15-18' || b === '9-11')
  ) {
    inferred.add('school_english');
  }
  if (
    pkg.availableExperienceModes.includes('listening') ||
    pkg.availableExperienceModes.includes('explore') ||
    topic.includes('travel') ||
    topic.includes('daily') ||
    topic.includes('family') ||
    topic.includes('food') ||
    topic.includes('city')
  ) {
    inferred.add('communication');
  }
  if (pkg.learningLocales.some((loc) => loc !== 'en')) {
    inferred.add('other_languages');
  }
  if (inferred.size === 0) {
    inferred.add('school_english');
    inferred.add('communication');
  }
  return Array.from(inferred);
}

export function inferPackageSkillIds(
  pkg: LearningPackageSummary
): LearningSkillId[] {
  if (Array.isArray(pkg.skillIds) && pkg.skillIds.length > 0) {
    return pkg.skillIds;
  }
  const skills = new Set<LearningSkillId>(['vocabulary']);
  if (pkg.availableExperienceModes.includes('listening')) {
    skills.add('listening');
  }
  if (pkg.availableExperienceModes.includes('explore')) {
    skills.add('speaking');
  }
  if (
    pkg.availableExperienceModes.includes('story') ||
    pkg.availableExperienceModes.includes('guided')
  ) {
    skills.add('reading');
  }
  if (
    pkg.learningLevel === 'intermediate' ||
    pkg.learningLevel === 'upper_intermediate' ||
    pkg.learningLevel === 'advanced'
  ) {
    skills.add('grammar');
    skills.add('writing');
  }
  return Array.from(skills);
}

export function estimatePackageMinutes(pkg: LearningPackageSummary): number {
  if (typeof pkg.estimatedMinutes === 'number' && pkg.estimatedMinutes > 0) {
    return pkg.estimatedMinutes;
  }
  return Math.max(5, Math.min(25, Math.round(pkg.conceptCount * 1.5)));
}

export function getPublishedPackages(
  packages: LearningPackageSummary[]
): LearningPackageSummary[] {
  return packages.filter((p) => p.status === 'published' && !p.archivedAt);
}

export function computeGoalCatalogWithAvailability(
  packages: LearningPackageSummary[],
  languages: LocaleConfig[],
  profileId: 'middle_school' | 'high_school' = 'high_school'
): LearningGoalCatalogItem[] {
  const published = getPublishedPackages(packages);
  const enabledLearningLocales = languages.filter(
    (l) => l.enabled && l.learningEnabled && !l.archivedAt
  );
  const nonEnglishLocales = enabledLearningLocales.filter(
    (l) => l.locale !== 'en'
  );

  const emphasisRank = { high: 0, medium: 1, exploratory: 2 };

  return LEARNING_GOAL_CATALOG.map((item) => {
    const matchingPackages = published.filter((pkg) => {
      const goals = inferPackageGoalIds(pkg);
      if (item.goalId === 'other_languages') {
        return pkg.learningLocales.some((loc) =>
          nonEnglishLocales.some((l) => l.locale === loc)
        );
      }
      return goals.includes(item.goalId);
    });

    let availability: LearningGoalAvailability = 'active';
    if (item.goalId === 'other_languages' && nonEnglishLocales.length === 0) {
      availability = 'coming_soon';
    } else if (
      (item.goalId === 'ielts' || item.goalId === 'toeic') &&
      matchingPackages.length === 0
    ) {
      availability = 'coming_soon';
    }

    return {
      ...item,
      availability,
      matchingPackageCount: matchingPackages.length,
    };
  }).sort(
    (a, b) =>
      emphasisRank[a.defaultEmphasis[profileId]] -
      emphasisRank[b.defaultEmphasis[profileId]]
  );
}

export function recommendPackagesForLearner(params: {
  packages: LearningPackageSummary[];
  experience: ResolvedLearnerExperience;
  goalPrefs: LearnerGoalPreferences;
  languages: LocaleConfig[];
  learningLocale: string;
  progressRecords: LessonProgressRecord[];
  filterGoalId?: LearningGoalId | 'all';
  filterSkillId?: LearningSkillId | 'all';
}): LearningPackageSummary[] {
  const {
    packages,
    experience,
    goalPrefs,
    languages,
    learningLocale,
    progressRecords,
    filterGoalId = 'all',
    filterSkillId = 'all',
  } = params;

  const enabledLocaleCodes = new Set(
    languages
      .filter((l) => l.enabled && l.learningEnabled && !l.archivedAt)
      .map((l) => l.locale)
  );
  const completedIds = new Set(
    progressRecords.filter((r) => r.completed).map((r) => r.lessonId)
  );
  const inProgressIds = new Set(
    progressRecords
      .filter((r) => !r.completed && r.completedActivityIds.length > 0)
      .map((r) => r.lessonId)
  );

  const published = getPublishedPackages(packages).filter((pkg) => {
    if (enabledLocaleCodes.size > 0) {
      const hasEnabledLocale = pkg.learningLocales.some((loc) =>
        enabledLocaleCodes.has(loc)
      );
      if (!hasEnabledLocale) return false;
    }
    if (filterGoalId !== 'all') {
      if (filterGoalId === 'other_languages') {
        const hasNonEn = pkg.learningLocales.some(
          (loc) => loc !== 'en' && enabledLocaleCodes.has(loc)
        );
        if (!hasNonEn) return false;
      } else if (!inferPackageGoalIds(pkg).includes(filterGoalId)) {
        return false;
      }
    }
    if (filterSkillId !== 'all') {
      if (!inferPackageSkillIds(pkg).includes(filterSkillId)) {
        return false;
      }
    }
    return true;
  });

  const targetLevelIndex = LEARNING_LEVEL_ORDER.indexOf(
    experience.learningLevel
  );
  const activeGoalSet = new Set(
    goalPrefs.goals.filter((g) => g.status === 'active').map((g) => g.goalId)
  );

  return [...published].sort((a, b) => {
    const score = (pkg: LearningPackageSummary): number => {
      let s = 0;
      if (inProgressIds.has(pkg.id)) s += 50;
      if (!completedIds.has(pkg.id)) s += 15;
      if (pkg.learningLocales.includes(learningLocale)) s += 20;
      const pkgGoals = inferPackageGoalIds(pkg);
      if (goalPrefs.primaryGoalId && pkgGoals.includes(goalPrefs.primaryGoalId)) {
        s += 25;
      }
      if (pkgGoals.some((g) => activeGoalSet.has(g))) {
        s += 10;
      }
      const pkgLevelIdx = LEARNING_LEVEL_ORDER.indexOf(pkg.learningLevel);
      const levelDistance = Math.abs(pkgLevelIdx - targetLevelIndex);
      s += Math.max(0, 18 - levelDistance * 6);
      if (pkg.ageBand.includes(experience.ageGroupId)) {
        s += 8;
      }
      return s;
    };
    return score(b) - score(a);
  });
}

export function getSupportedTargetLocales(
  languages: LocaleConfig[]
): LocaleConfig[] {
  return languages.filter(
    (l) => l.enabled && l.learningEnabled && !l.archivedAt
  );
}

export function getPackageTitle(
  pkg: LearningPackageSummary,
  locale: string
): string {
  return (
    pkg.titles[locale] ||
    pkg.titles.vi ||
    pkg.titles.en ||
    Object.values(pkg.titles)[0] ||
    pkg.topicId
  );
}

export function getPackageSummary(
  pkg: LearningPackageSummary,
  locale: string
): string {
  return (
    pkg.summaries[locale] ||
    pkg.summaries.vi ||
    pkg.summaries.en ||
    Object.values(pkg.summaries)[0] ||
    ''
  );
}
