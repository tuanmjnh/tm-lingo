'use client';

import type {
  LearnerExperienceProfileId,
  LearnerGoalPreferences,
  LearnerStudyPlan,
  LearningLevel,
  LearningPackageSummary,
  LessonProgressRecord,
  LocaleConfig,
  ResolvedLearnerExperience,
  StudyPlanTask,
} from '@/packages/contracts/types';
import {
  estimatePackageMinutes,
  getPackageTitle,
  inferPackageGoalIds,
  inferPackageSkillIds,
  normalizeLearnerGoalPreferences,
  normalizeLearnerStudyPlan,
  recommendPackagesForLearner,
} from '@/lib/experienceProfile';
import {
  saveFirestoreLearnerGoals,
  saveFirestoreStudyPlan,
} from '@/lib/firestoreService';
import {
  enqueueOfflineMutation,
  shouldQueueOfflineError,
} from '@/lib/offlineQueue';

const GOALS_KEY_PREFIX = 'tm_lingo_learner_goals_v1:';
const PLAN_KEY_PREFIX = 'tm_lingo_study_plan_v1:';

function safeStorageGet(key: string): string | null {
  if (typeof window === 'undefined') return null;
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
}

function safeStorageSet(key: string, value: string): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(key, value);
  } catch {
    // ignore quota errors
  }
}

export function loadLocalGoalPreferences(
  learnerId: string,
  profileId: LearnerExperienceProfileId,
  fallbackLevel: LearningLevel
): LearnerGoalPreferences {
  const raw = safeStorageGet(`${GOALS_KEY_PREFIX}${learnerId}`);
  if (!raw) {
    return normalizeLearnerGoalPreferences(null, learnerId, profileId, fallbackLevel);
  }
  try {
    return normalizeLearnerGoalPreferences(
      JSON.parse(raw),
      learnerId,
      profileId,
      fallbackLevel
    );
  } catch {
    return normalizeLearnerGoalPreferences(null, learnerId, profileId, fallbackLevel);
  }
}

export function saveLocalGoalPreferences(
  learnerId: string,
  prefs: LearnerGoalPreferences
): void {
  safeStorageSet(`${GOALS_KEY_PREFIX}${learnerId}`, JSON.stringify(prefs));
}

export async function saveGoalPreferencesLocalFirst(params: {
  parentId: string | null;
  learnerId: string;
  prefs: LearnerGoalPreferences;
}): Promise<{ synced: boolean; queued: boolean }> {
  const { parentId, learnerId, prefs } = params;
  const stamped: LearnerGoalPreferences = {
    ...prefs,
    learnerId,
    updatedAt: new Date().toISOString(),
  };

  // 1. Persist locally immediately for <16ms optimistic UX
  saveLocalGoalPreferences(learnerId, stamped);

  if (!parentId) {
    return { synced: false, queued: false };
  }

  // 2. Background sync to Firestore; coalesce into IndexedDB queue if offline/transient failure
  if (typeof navigator !== 'undefined' && !navigator.onLine) {
    await enqueueOfflineMutation({
      kind: 'learner_goals',
      learnerId,
      payload: stamped,
    });
    return { synced: false, queued: true };
  }

  try {
    await saveFirestoreLearnerGoals(parentId, learnerId, stamped);
    return { synced: true, queued: false };
  } catch (err) {
    if (shouldQueueOfflineError(err)) {
      await enqueueOfflineMutation({
        kind: 'learner_goals',
        learnerId,
        payload: stamped,
      });
      return { synced: false, queued: true };
    }
    return { synced: false, queued: false };
  }
}

export function loadLocalStudyPlan(
  learnerId: string,
  defaultWeeklyMinutes = 150
): LearnerStudyPlan {
  const raw = safeStorageGet(`${PLAN_KEY_PREFIX}${learnerId}`);
  if (!raw) {
    return normalizeLearnerStudyPlan(null, learnerId, defaultWeeklyMinutes);
  }
  try {
    return normalizeLearnerStudyPlan(
      JSON.parse(raw),
      learnerId,
      defaultWeeklyMinutes
    );
  } catch {
    return normalizeLearnerStudyPlan(null, learnerId, defaultWeeklyMinutes);
  }
}

export function saveLocalStudyPlan(
  learnerId: string,
  plan: LearnerStudyPlan
): void {
  safeStorageSet(`${PLAN_KEY_PREFIX}${learnerId}`, JSON.stringify(plan));
}

export async function saveStudyPlanLocalFirst(params: {
  parentId: string | null;
  learnerId: string;
  plan: LearnerStudyPlan;
}): Promise<{ synced: boolean; queued: boolean }> {
  const { parentId, learnerId, plan } = params;
  const stamped: LearnerStudyPlan = {
    ...plan,
    learnerId,
    updatedAt: new Date().toISOString(),
  };

  // 1. Persist locally immediately
  saveLocalStudyPlan(learnerId, stamped);

  if (!parentId) {
    return { synced: false, queued: false };
  }

  // 2. Background sync to Firestore with offline queue fallback
  if (typeof navigator !== 'undefined' && !navigator.onLine) {
    await enqueueOfflineMutation({
      kind: 'study_plan',
      learnerId,
      payload: stamped,
    });
    return { synced: false, queued: true };
  }

  try {
    await saveFirestoreStudyPlan(parentId, learnerId, stamped);
    return { synced: true, queued: false };
  } catch (err) {
    if (shouldQueueOfflineError(err)) {
      await enqueueOfflineMutation({
        kind: 'study_plan',
        learnerId,
        payload: stamped,
      });
      return { synced: false, queued: true };
    }
    return { synced: false, queued: false };
  }
}

function getIsoDateOffset(daysFromToday: number): string {
  const d = new Date();
  d.setDate(d.getDate() + daysFromToday);
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

/**
 * Generates realistic study plan tasks strictly from currently published packages
 * and real active goals—never invents placeholder courses or fabricated exams.
 */
export function buildRecommendedStudyTasks(params: {
  packages: LearningPackageSummary[];
  experience: ResolvedLearnerExperience;
  goalPrefs: LearnerGoalPreferences;
  languages: LocaleConfig[];
  learningLocale: string;
  interfaceLocale: string;
  progressRecords: LessonProgressRecord[];
}): StudyPlanTask[] {
  const recommended = recommendPackagesForLearner(params).slice(0, 4);
  if (recommended.length === 0) return [];

  const isVi = params.interfaceLocale === 'vi';
  const primaryGoal = params.goalPrefs.primaryGoalId ?? 'communication';

  return recommended.map((pkg, idx) => {
    const pkgGoals = inferPackageGoalIds(pkg);
    const pkgSkills = inferPackageSkillIds(pkg);
    const goalId = pkgGoals.includes(primaryGoal)
      ? primaryGoal
      : pkgGoals[0] ?? primaryGoal;
    const skillId = pkgSkills[0] ?? 'vocabulary';
    const title = getPackageTitle(pkg, params.interfaceLocale);

    return {
      id: `rec-${pkg.id}-${idx}`,
      title: isVi ? `Học gói: ${title}` : `Study: ${title}`,
      goalId,
      skillId,
      packageId: pkg.id,
      estimatedMinutes: estimatePackageMinutes(pkg),
      scheduledDate: getIsoDateOffset(idx === 0 ? 0 : idx),
      completed: false,
      completedAt: null,
      source: 'recommended',
    };
  });
}
