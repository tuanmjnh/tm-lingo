'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import type {
  AgeGroupConfig,
  LearnerGoalPreferences,
  LearnerProfile,
  LearnerStudyPlan,
  LearningPackageSummary,
  LessonProgressRecord,
  LocaleConfig,
} from '@/packages/contracts/types';
import {
  computeGoalCatalogWithAvailability,
  normalizeLearnerGoalPreferences,
  normalizeLearnerStudyPlan,
  recommendPackagesForLearner,
  resolveLearnerExperience,
} from '@/lib/experienceProfile';
import {
  subscribeLearnerGoals,
  subscribeStudyPlan,
} from '@/lib/firestoreService';
import {
  loadLocalGoalPreferences,
  loadLocalStudyPlan,
  saveGoalPreferencesLocalFirst,
  saveLocalGoalPreferences,
  saveLocalStudyPlan,
  saveStudyPlanLocalFirst,
} from '@/lib/learnerWorkspaceSync';

interface UseLearnerWorkspaceParams {
  parentId: string | null;
  learner: LearnerProfile | null;
  ageGroups: AgeGroupConfig[];
  languages: LocaleConfig[];
  packages: LearningPackageSummary[];
  progressRecords: LessonProgressRecord[];
}

export function useLearnerWorkspace({
  parentId,
  learner,
  ageGroups,
  languages,
  packages,
  progressRecords,
}: UseLearnerWorkspaceParams) {
  const baseExperience = useMemo(
    () => resolveLearnerExperience(learner, ageGroups),
    [learner, ageGroups]
  );

  const [goalPrefs, setGoalPrefs] = useState<LearnerGoalPreferences | null>(
    null
  );
  const [studyPlan, setStudyPlan] = useState<LearnerStudyPlan | null>(null);
  const [syncState, setSyncState] = useState<'idle' | 'saving' | 'queued' | 'synced'>('idle');

  const learnerId = learner?.id ?? '';
  const profileId = baseExperience.profileId;
  const fallbackLevel = baseExperience.learningLevel;
  const defaultWeeklyMinutes = Math.max(
    60,
    (learner?.preferences.dailyMinutesLimit ??
      baseExperience.uiProfile.defaultDailyMinutes ??
      25) * 5
  );

  // 1. Hydrate immediately from localStorage for instant offline-first rendering
  useEffect(() => {
    if (!learnerId) {
      setGoalPrefs(null);
      setStudyPlan(null);
      return;
    }
    setGoalPrefs(loadLocalGoalPreferences(learnerId, profileId, fallbackLevel));
    setStudyPlan(loadLocalStudyPlan(learnerId, defaultWeeklyMinutes));
  }, [learnerId, profileId, fallbackLevel, defaultWeeklyMinutes]);

  // 2. Background real-time Firestore sync (newest updatedAt wins cleanly)
  useEffect(() => {
    if (!parentId || !learnerId) return;

    const unsubGoals = subscribeLearnerGoals(
      parentId,
      learnerId,
      (remote) => {
        if (!remote) return;
        const normalizedRemote = normalizeLearnerGoalPreferences(
          remote,
          learnerId,
          profileId,
          fallbackLevel
        );
        setGoalPrefs((current) => {
          if (
            current &&
            current.updatedAt &&
            normalizedRemote.updatedAt &&
            current.updatedAt > normalizedRemote.updatedAt
          ) {
            return current;
          }
          saveLocalGoalPreferences(learnerId, normalizedRemote);
          return normalizedRemote;
        });
      }
    );

    const unsubPlan = subscribeStudyPlan(
      parentId,
      learnerId,
      (remote) => {
        if (!remote) return;
        const normalizedRemote = normalizeLearnerStudyPlan(
          remote,
          learnerId,
          defaultWeeklyMinutes
        );
        setStudyPlan((current) => {
          if (
            current &&
            current.updatedAt &&
            normalizedRemote.updatedAt &&
            current.updatedAt > normalizedRemote.updatedAt
          ) {
            return current;
          }
          saveLocalStudyPlan(learnerId, normalizedRemote);
          return normalizedRemote;
        });
      }
    );

    return () => {
      unsubGoals();
      unsubPlan();
    };
  }, [parentId, learnerId, profileId, fallbackLevel, defaultWeeklyMinutes]);

  const effectiveGoalPrefs = useMemo(
    () =>
      learnerId
        ? (goalPrefs ??
          normalizeLearnerGoalPreferences(
            null,
            learnerId,
            profileId,
            fallbackLevel
          ))
        : null,
    [goalPrefs, learnerId, profileId, fallbackLevel]
  );

  const effectiveStudyPlan = useMemo(
    () =>
      learnerId
        ? (studyPlan ??
          normalizeLearnerStudyPlan(null, learnerId, defaultWeeklyMinutes))
        : null,
    [studyPlan, learnerId, defaultWeeklyMinutes]
  );

  const experience = useMemo(
    () =>
      resolveLearnerExperience(learner, ageGroups, {
        goalPrefs: effectiveGoalPrefs,
      }),
    [learner, ageGroups, effectiveGoalPrefs]
  );

  const goalCatalog = useMemo(
    () =>
      computeGoalCatalogWithAvailability(
        packages,
        languages,
        experience.profileId === 'middle_school'
          ? 'middle_school'
          : 'high_school'
      ),
    [packages, languages, experience.profileId]
  );

  const recommendedPackages = useMemo(() => {
    if (!learner || !effectiveGoalPrefs) return [];
    return recommendPackagesForLearner({
      packages,
      experience,
      goalPrefs: effectiveGoalPrefs,
      languages,
      learningLocale: learner.preferences.learningLocale || 'en',
      progressRecords,
    });
  }, [
    packages,
    experience,
    effectiveGoalPrefs,
    languages,
    learner,
    progressRecords,
  ]);

  const saveGoalPreferences = useCallback(
    async (next: LearnerGoalPreferences) => {
      if (!learnerId) return;
      const stamped: LearnerGoalPreferences = {
        ...next,
        learnerId,
        updatedAt: new Date().toISOString(),
      };
      setGoalPrefs(stamped);
      setSyncState('saving');
      const result = await saveGoalPreferencesLocalFirst({
        parentId,
        learnerId,
        prefs: stamped,
      });
      setSyncState(result.synced ? 'synced' : result.queued ? 'queued' : 'idle');
    },
    [parentId, learnerId]
  );

  const saveStudyPlan = useCallback(
    async (next: LearnerStudyPlan) => {
      if (!learnerId) return;
      const stamped: LearnerStudyPlan = {
        ...next,
        learnerId,
        updatedAt: new Date().toISOString(),
      };
      setStudyPlan(stamped);
      setSyncState('saving');
      const result = await saveStudyPlanLocalFirst({
        parentId,
        learnerId,
        plan: stamped,
      });
      setSyncState(result.synced ? 'synced' : result.queued ? 'queued' : 'idle');
    },
    [parentId, learnerId]
  );

  return {
    experience,
    goalPrefs: effectiveGoalPrefs,
    studyPlan: effectiveStudyPlan,
    goalCatalog,
    recommendedPackages,
    syncState,
    saveGoalPreferences,
    saveStudyPlan,
  };
}
