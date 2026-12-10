'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import dynamic from 'next/dynamic';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { AnimatePresence, motion } from 'motion/react';
import {
  Award,
  BookOpen,
  Brain,
  Check,
  Clock,
  Gamepad2,
  GraduationCap,
  Headphones,
  Home,
  Layers,
  Mail,
  RefreshCw,
  Settings,
  Sparkles,
  Sun,
  User,
  Users,
} from 'lucide-react';
import type {
  AccountType,
  AgeGroupConfig,
  AuthUserProfile,
  ExperienceMode,
  LearnerPreferences,
  LearnerProfile,
  LearningPackageSummary,
  LessonProgressRecord,
  LocaleConfig,
} from '@/packages/contracts/types';
import {
  completeParentGoogleRedirect,
  formatFirebaseAuthError,
  hasPendingGoogleRedirect,
  reloadParentAuthUser,
  resendParentVerificationEmail,
  signInParentWithEmail,
  signInParentWithGoogle,
  signOutParent,
  signUpParentWithEmail,
  subscribeParentAuth,
} from '@/lib/firebaseAuth';
import { apiClient } from '@/lib/apiClient';
import { getPackageCoverAssetRef } from '@/lib/assetRegistry';
import {
  createFirestoreLearner,
  deleteFirestoreLearner,
  ensureParentAccount,
  getAccountDoc,
  listFirestoreLearners,
  saveFirestoreLearnerGoals,
  saveFirestoreLearnerRewards,
  saveFirestoreProgress,
  saveFirestoreStoryPosition,
  saveFirestoreStudyPlan,
  subscribeLearnerRewards,
  subscribeLearners,
  subscribeProgress,
  syncStudentObserverSnapshots,
  updateFirestoreLearnerPreferences,
  updateFirestoreLearnerProfile,
  updateFirestoreParentalGate,
  upsertAccountDoc,
} from '@/lib/firestoreService';
import {
  enqueueOfflineMutation,
  flushOfflineQueue,
  shouldQueueOfflineError,
} from '@/lib/offlineQueue';
import { useLearnerWorkspace } from '@/hooks/useLearnerWorkspace';
import {
  applySyncedLearnerRewards,
  applySyncedParentalGate,
  areLearnerRewardsEqual,
  computeGoalStreak,
  getMasteredWordsList,
  getTodayDateKey,
  getTrickyWordsForReview,
  isParentalGateEnabled,
  LEARNER_REWARDS_UPDATED_EVENT,
  loadLearnerRewards,
  mergeLearnerRewards,
  recordDailyGoalMet,
  subscribeLocalParentalGateMutations,
  subscribeLocalRewardMutations,
} from '@/lib/learnerRewards';
import { importPackageWordsForLearner } from '@/lib/vocabularyImporter';
import {
  applyAppearanceToDocument,
  loadAppearanceSettings,
  saveAppearanceSettings,
  type AppAccentColor,
  type AppAppearanceSettings,
  type AppThemeMode,
} from '@/lib/appAppearance';
import { getUiMessages } from '@/lib/i18n/messages';
import { AssetImage } from '@/components/tm-ui/AssetImage';
import { PWAInstallButton } from '@/components/tm-ui/PWAInstallButton';
import { OfflineIndicator } from '@/components/tm-ui/OfflineIndicator';
import { DailyGoalProgressRing } from '@/components/tm-ui/DailyGoalProgressRing';
import { LearningTipOfTheDay } from '@/components/tm-ui/LearningTipOfTheDay';
import { playCelebrationFanfare } from '@/lib/audio/soundEffects';
import { NotificationBell } from '@/components/tm-ui/NotificationBell';
import { BrandLogo } from '@/components/tm-ui/BrandLogo';
import { AppLoadingScreen } from '@/components/tm-ui/AppLoadingScreen';
import { ModuleLoadingFallback } from '@/components/tm-ui/ModuleLoadingFallback';
import { Button } from '@/components/tm-ui/Button';
import { Select } from '@/components/tm-ui/Select';

// Lightweight helpers kept local so studio views stay code-split
function isLearnerEligibleForRoleplay(learner: LearnerProfile): boolean {
  return (
    learner.ageYears >= 6 ||
    ['6-8', '9-11', '12-14', '15-18'].includes(learner.ageBand)
  );
}

function isLearnerEligibleForPhonics(learner: LearnerProfile): boolean {
  return (
    learner.ageYears <= 8 ||
    ['3-5', '6-8'].includes(learner.ageBand)
  );
}

function isLearnerEligibleForWritingCoach(learner: LearnerProfile): boolean {
  return (
    learner.ageYears >= 9 ||
    ['9-11', '12-14', '15-18'].includes(learner.ageBand)
  );
}

// Heavy route views (code-split on demand)
const LandingHomepage = dynamic(
  () =>
    import('@/components/tm-ui/LandingHomepage').then((m) => m.LandingHomepage),
  { loading: () => <ModuleLoadingFallback variant="panel" /> }
);
const LearnerOnboardingFlow = dynamic(
  () =>
    import('@/components/tm-ui/LearnerOnboardingFlow').then(
      (m) => m.LearnerOnboardingFlow
    ),
  { loading: () => <ModuleLoadingFallback variant="panel" /> }
);
const FamilyHomeDashboard = dynamic(
  () =>
    import('@/components/home/FamilyHomeDashboard').then(
      (m) => m.FamilyHomeDashboard
    ),
  { loading: () => <ModuleLoadingFallback variant="panel" /> }
);
const MiddleSchoolWorkspace = dynamic(
  () =>
    import('@/components/experiences/middle-school/MiddleSchoolWorkspace').then(
      (m) => m.MiddleSchoolWorkspace
    ),
  { loading: () => <ModuleLoadingFallback variant="panel" /> }
);
const HighSchoolWorkspace = dynamic(
  () =>
    import('@/components/experiences/high-school/HighSchoolWorkspace').then(
      (m) => m.HighSchoolWorkspace
    ),
  { loading: () => <ModuleLoadingFallback variant="panel" /> }
);
const LessonPlayer = dynamic(
  () =>
    import('@/components/lesson-player/LessonPlayer').then(
      (m) => m.LessonPlayer
    ),
  { loading: () => <ModuleLoadingFallback variant="panel" /> }
);
const AiRoleplayPractice = dynamic(
  () =>
    import('@/components/experiences/AiRoleplayPractice').then(
      (m) => m.AiRoleplayPractice
    ),
  { ssr: false, loading: () => <ModuleLoadingFallback variant="card" /> }
);
const PhonicsTracingStudio = dynamic(
  () =>
    import('@/components/experiences/PhonicsTracingStudio').then(
      (m) => m.PhonicsTracingStudio
    ),
  { ssr: false, loading: () => <ModuleLoadingFallback variant="card" /> }
);
const AiWritingCoach = dynamic(
  () =>
    import('@/components/experiences/AiWritingCoach').then(
      (m) => m.AiWritingCoach
    ),
  { ssr: false, loading: () => <ModuleLoadingFallback variant="card" /> }
);
const GamesHubView = dynamic(
  () => import('@/components/games/GamesHubView').then((m) => m.GamesHubView),
  { loading: () => <ModuleLoadingFallback variant="panel" /> }
);
const StoryReader = dynamic(
  () =>
    import('@/components/story-reader/StoryReader').then((m) => m.StoryReader),
  { loading: () => <ModuleLoadingFallback variant="panel" /> }
);
const ParentPanel = dynamic(
  () => import('@/components/parent/ParentPanel').then((m) => m.ParentPanel),
  { loading: () => <ModuleLoadingFallback variant="panel" /> }
);
const StudentSelfHub = dynamic(
  () =>
    import('@/components/student/StudentSelfHub').then((m) => m.StudentSelfHub),
  { loading: () => <ModuleLoadingFallback variant="panel" /> }
);
// Heavy overlays & modals (loaded only when opened)
const SettingsSlideover = dynamic(
  () =>
    import('@/components/tm-ui/SettingsSlideover').then(
      (m) => m.SettingsSlideover
    ),
  { ssr: false }
);
const AccountAuthModal = dynamic(
  () =>
    import('@/components/tm-ui/AccountAuthModal').then(
      (m) => m.AccountAuthModal
    ),
  { ssr: false }
);
const DailyGoalCelebrationOverlay = dynamic(
  () =>
    import('@/components/tm-ui/DailyGoalCelebrationOverlay').then(
      (m) => m.DailyGoalCelebrationOverlay
    ),
  { ssr: false }
);
const StickerBookModal = dynamic(
  () =>
    import('@/components/tm-ui/StickerBookModal').then(
      (m) => m.StickerBookModal
    ),
  { ssr: false }
);
const SmartWordReviewModal = dynamic(
  () =>
    import('@/components/tm-ui/SmartWordReviewModal').then(
      (m) => m.SmartWordReviewModal
    ),
  { ssr: false }
);
const ParentalGateModal = dynamic(
  () =>
    import('@/components/tm-ui/ParentalGateModal').then(
      (m) => m.ParentalGateModal
    ),
  { ssr: false }
);
const OfflinePacksModal = dynamic(
  () =>
    import('@/components/tm-ui/OfflinePacksModal').then(
      (m) => m.OfflinePacksModal
    ),
  { ssr: false }
);

type AppTab =
  | 'home'
  | 'learn'
  | 'games'
  | 'stories'
  | 'audiobooks'
  | 'parents';

interface AppProps {
  initialTab?: AppTab;
}

const CONSUMER_TABS: ReadonlySet<string> = new Set([
  'home',
  'learn',
  'games',
  'stories',
  'audiobooks',
  'parents',
]);

export function App({ initialTab = 'home' }: AppProps) {
  const pathname = usePathname();
  const [activeTab, setActiveTab] = useState<AppTab>(initialTab);
  const [practiceStudioTab, setPracticeStudioTab] = useState<'roleplay' | 'writing'>('roleplay');

  // If the URL ever enters /admin (e.g. typed directly in preview bar or via pushState/popstate),
  // perform a clean hard navigation so Next.js mounts the isolated AdminClientShell.
  useEffect(() => {
    const currentPath = pathname || window.location.pathname;
    if (currentPath === '/admin' || currentPath.startsWith('/admin/')) {
      window.location.assign(
        new URL(`${currentPath}${window.location.search}`, window.location.origin)
          .href
      );
    }
  }, [pathname]);

  // One-time mount sync for deep links, hash anchors, and legacy ?tab=admin bookmarks
  useEffect(() => {
    if (window.location.hash) {
      const hashId = window.location.hash.slice(1);
      if (hashId === 'pathways' || hashId === 'method' || hashId === 'start') {
        const cleanUrl = `${window.location.pathname}${window.location.search}`;
        window.history.replaceState(null, '', cleanUrl);
        requestAnimationFrame(() => {
          document
            .getElementById(hashId)
            ?.scrollIntoView({ behavior: 'smooth', block: 'start' });
        });
      }
    }

    const pathSegment = window.location.pathname.replace(/^\/+/, '').split('/')[0];
    const param = new URLSearchParams(window.location.search).get('tab');

    if (pathSegment === 'admin' || param === 'admin') {
      const target =
        pathSegment === 'admin'
          ? `${window.location.pathname}${window.location.search}`
          : '/admin';
      window.location.assign(target);
      return;
    }

    if (CONSUMER_TABS.has(pathSegment)) {
      setActiveTab(pathSegment as AppTab);
      return;
    }

    if (param && CONSUMER_TABS.has(param)) {
      setActiveTab(param as AppTab);
    }
  }, []);

  // SPA browser navigation (Back / Forward button handling)
  useEffect(() => {
    const handlePopState = () => {
      const pathSegment = window.location.pathname.replace(/^\/+/, '').split('/')[0];
      const param = new URLSearchParams(window.location.search).get('tab');

      if (pathSegment === 'admin' || param === 'admin') {
        const target =
          pathSegment === 'admin'
            ? `${window.location.pathname}${window.location.search}`
            : '/admin';
        window.location.assign(target);
        return;
      }

      if (CONSUMER_TABS.has(pathSegment)) {
        setActiveTab(pathSegment as AppTab);
      } else if (param && CONSUMER_TABS.has(param)) {
        setActiveTab(param as AppTab);
      } else {
        setActiveTab('home');
      }
    };

    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  const scrollToLandingSection = useCallback(
    (sectionId: 'pathways' | 'method' | 'start') => {
      document
        .getElementById(sectionId)
        ?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    },
    []
  );

  // Global App Appearance (Dark/Light/System, Accent Color, Language, Reduced Motion)
  const [appearance, setAppearance] = useState<AppAppearanceSettings>({
    themeMode: 'light',
    accentColor: 'sky',
    guestLocale: 'vi',
    reducedMotion: false,
  });
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [offlinePacksOpen, setOfflinePacksOpen] = useState(false);

  // Account Auth Modal & Pre-selected Age Band from Landing Page
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [authModalMode, setAuthModalMode] = useState<'signin' | 'signup'>(
    'signup'
  );
  const [pendingPreferredAgeBand, setPendingPreferredAgeBand] = useState<
    string | null
  >(null);

  // Hydrate & sync document theme + accent classes
  useEffect(() => {
    const initial = loadAppearanceSettings();
    setAppearance(initial);
    applyAppearanceToDocument(initial);
  }, []);

  useEffect(() => {
    applyAppearanceToDocument(appearance);
    saveAppearanceSettings(appearance);

    if (appearance.themeMode !== 'system' || typeof window === 'undefined') {
      return;
    }
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    const handleMediaChange = () => applyAppearanceToDocument(appearance);
    mq.addEventListener('change', handleMediaChange);
    return () => mq.removeEventListener('change', handleMediaChange);
  }, [appearance]);

  // Dual Auth Track 1: Consumer Account (Parent/Family 3-11 OR Independent Student 12-18)
  const [parentUser, setParentUser] = useState<AuthUserProfile | null>(null);
  const [accountType, setAccountType] = useState<AccountType>('parent');
  const [parentAuthBusy, setParentAuthBusy] = useState(false);
  const [parentAuthError, setParentAuthError] = useState<string | null>(null);
  const [parentAuthNotice, setParentAuthNotice] = useState<string | null>(null);
  const [verifyBusy, setVerifyBusy] = useState(false);
  const [verifyMessage, setVerifyMessage] = useState<string | null>(null);

  const [languages, setLanguages] = useState<LocaleConfig[]>([]);
  const [ageGroups, setAgeGroups] = useState<AgeGroupConfig[]>([]);
  const [packageAgeFilter, setPackageAgeFilter] = useState<string>('all');
  const [packages, setPackages] = useState<LearningPackageSummary[]>([]);
  const [activePackageId, setActivePackageId] = useState<string>('lp-fruits-a1');
  const [learners, setLearners] = useState<LearnerProfile[]>([]);
  const [activeLearnerId, setActiveLearnerId] = useState<string>('');
  const [progressRecords, setProgressRecords] = useState<LessonProgressRecord[]>(
    []
  );
  const [experienceMode, setExperienceMode] =
    useState<ExperienceMode>('guided');
  const [loading, setLoading] = useState(true);
  const [minSplashElapsed, setMinSplashElapsed] = useState(false);
  const [splashForceDismissed, setSplashForceDismissed] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [lastSyncedCount, setLastSyncedCount] = useState(0);
  const [dailyUsedSeconds, setDailyUsedSeconds] = useState(0);
  const [extraMinutesGranted, setExtraMinutesGranted] = useState(0);
  const [storyDailyUsedSeconds, setStoryDailyUsedSeconds] = useState(0);
  const [extraStoryMinutesGranted, setExtraStoryMinutesGranted] = useState(0);

  // Interactive UX overlays: Kid Focus Mode, Sticker Book, Parental Gate
  const [kidFocusMode, setKidFocusMode] = useState(false);
  const [stickerBookOpen, setStickerBookOpen] = useState(false);
  const [wordReviewOpen, setWordReviewOpen] = useState(false);
  const [preferredGameDeck, setPreferredGameDeck] = useState<
    'package' | 'tricky' | 'mixed'
  >('package');
  const [goalCelebrationOpen, setGoalCelebrationOpen] = useState(false);
  const [goalStreakVersion, setGoalStreakVersion] = useState(0);
  const [parentGateOpen, setParentGateOpen] = useState(false);
  const [parentGateUnlockedSession, setParentGateUnlockedSession] =
    useState(false);
  const [authRedirectPending, setAuthRedirectPending] = useState(false);

  // PWA initial splash timing (prevents flash, caps max wait at 2.4s)
  useEffect(() => {
    const minTimer = window.setTimeout(() => setMinSplashElapsed(true), 420);
    const maxTimer = window.setTimeout(() => setSplashForceDismissed(true), 2400);
    return () => {
      window.clearTimeout(minTimer);
      window.clearTimeout(maxTimer);
    };
  }, []);

  // Subscribe to Consumer Auth (Firebase) + idempotent Google redirect completion
  useEffect(() => {
    let mounted = true;

    if (hasPendingGoogleRedirect()) {
      setAuthRedirectPending(true);
    }

    void completeParentGoogleRedirect().then((res) => {
      if (!mounted) return;
      setAuthRedirectPending(false);
      if (res.error) {
        setParentAuthError(formatFirebaseAuthError(res.error, 'vi'));
        setAuthModalOpen(true);
      } else if (res.user && res.returnPath && typeof window !== 'undefined') {
        const cleanTab = res.returnPath.replace(/^\//, '').split(/[/?#]/)[0];
        if (
          cleanTab === 'learn' ||
          cleanTab === 'games' ||
          cleanTab === 'stories' ||
          cleanTab === 'audiobooks' ||
          cleanTab === 'parents'
        ) {
          setActiveTab(cleanTab);
        }
      }
    });

    const unsubscribe = subscribeParentAuth((fbUser) => {
      if (!mounted) return;
      if (!fbUser) {
        setParentUser(null);
        setAccountType('parent');
        setLearners([]);
        setActiveLearnerId('');
        setProgressRecords([]);
        return;
      }
      const nextProfile: AuthUserProfile = {
        id: fbUser.uid,
        email: fbUser.email ?? null,
        displayName: fbUser.displayName ?? fbUser.email ?? null,
        role: 'parent',
        emailVerified: fbUser.emailVerified,
        provider: 'firebase',
      };
      setParentUser(nextProfile);
      setAuthModalOpen(false);
      setParentAuthError(null);

      if (fbUser.emailVerified) {
        void getAccountDoc(fbUser.uid)
          .then((acc) => {
            if (mounted && acc?.accountType) {
              setAccountType(acc.accountType);
            }
          })
          .catch(() => undefined);
      }

      apiClient
        .getCurrentUser()
        .then((res) => {
          const apiUser = res.user;
          if (mounted && apiUser) {
            setParentUser((prev) => ({
              ...apiUser,
              emailVerified: prev?.emailVerified ?? fbUser.emailVerified,
              accountType: prev?.accountType,
            }));
          }
        })
        .catch(() => {
          // Keep Firebase profile directly — Firestore works independently of backend RAM
        });
    });

    return () => {
      mounted = false;
      unsubscribe();
    };
  }, []);

  // Service worker maintenance
  useEffect(() => {
    if (typeof window !== 'undefined' && 'serviceWorker' in navigator) {
      navigator.serviceWorker
        .getRegistrations()
        .then((registrations) =>
          Promise.all(
            registrations
              .filter((reg) => {
                const scriptUrl =
                  reg.active?.scriptURL ||
                  reg.waiting?.scriptURL ||
                  reg.installing?.scriptURL ||
                  '';
                return (
                  scriptUrl.includes('/dev-sw.js') ||
                  scriptUrl.endsWith('/sw.js')
                );
              })
              .map((reg) => reg.unregister())
          )
        )
        .catch(() => undefined)
        .finally(() => {
          navigator.serviceWorker
            .register('/push-sw.js', { updateViaCache: 'none' })
            .then((reg) => {
              void reg.update().catch(() => undefined);
            })
            .catch((err) => {
              console.warn('Service worker registration failed:', err);
            });
        });
    }
  }, []);

  const verifiedFirebaseUid =
    parentUser &&
    parentUser.provider === 'firebase' &&
    parentUser.emailVerified !== false
      ? parentUser.id
      : null;

  const loadBootstrapData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [langRes, ageRes, pkgRes] = await Promise.all([
        apiClient.getLanguages(),
        apiClient.getAgeGroups().catch(() => ({ ageGroups: [] })),
        apiClient.getPackages(),
      ]);
      setLanguages(langRes.languages);
      setAgeGroups(ageRes.ageGroups);
      setPackages(pkgRes.packages);
      if (pkgRes.packages.length > 0) {
        setActivePackageId((prev) =>
          pkgRes.packages.some((p) => p.id === prev)
            ? prev
            : pkgRes.packages[0].id
        );
      }

      if (verifiedFirebaseUid) {
        const [accDoc, fsLearners] = await Promise.all([
          getAccountDoc(verifiedFirebaseUid).catch(() => null),
          listFirestoreLearners(verifiedFirebaseUid).catch(() => []),
        ]);
        if (accDoc?.accountType) {
          setAccountType(accDoc.accountType);
        }
        if (typeof accDoc?.parentalGateEnabled === 'boolean') {
          applySyncedParentalGate(accDoc.parentalGateEnabled);
        }
        setLearners(fsLearners);
        if (fsLearners.length > 0) {
          setActiveLearnerId((prev) =>
            fsLearners.some((l) => l.id === prev) ? prev : fsLearners[0].id
          );
        } else {
          setActiveLearnerId('');
        }
      } else {
        setLearners([]);
        setActiveLearnerId('');
      }
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Unable to connect to TM-Lingo API'
      );
    } finally {
      setLoading(false);
    }
  }, [verifiedFirebaseUid]);

  useEffect(() => {
    void loadBootstrapData();
  }, [verifiedFirebaseUid, loadBootstrapData]);

  // Real-time Firebase Firestore subscription for learner profiles (syncs across devices & Cloudflare restarts)
  useEffect(() => {
    if (!verifiedFirebaseUid) return;
    const unsubscribe = subscribeLearners(
      verifiedFirebaseUid,
      (fsLearners) => {
        setLearners(fsLearners);
        if (fsLearners.length > 0) {
          setActiveLearnerId((prev) =>
            fsLearners.some((l) => l.id === prev) ? prev : fsLearners[0].id
          );
        } else {
          setActiveLearnerId('');
        }
      },
      () => {
        // Ignore transient offline listener errors; initial list already hydrated
      }
    );
    return () => unsubscribe();
  }, [verifiedFirebaseUid]);

  const refreshProgress = useCallback(
    async (learnerId: string) => {
      if (!learnerId || verifiedFirebaseUid) return;
      try {
        const res = await apiClient.getProgress(learnerId);
        setProgressRecords(res.progress);
      } catch {
        // non-blocking
      }
    },
    [verifiedFirebaseUid]
  );

  // Real-time Firebase Firestore progress subscription for active learner
  useEffect(() => {
    if (!activeLearnerId) {
      setProgressRecords([]);
      return;
    }
    if (verifiedFirebaseUid) {
      const unsubscribe = subscribeProgress(
        verifiedFirebaseUid,
        activeLearnerId,
        (records) => {
          setProgressRecords(records);
        },
        () => {
          // non-blocking
        }
      );
      return () => unsubscribe();
    }
    void refreshProgress(activeLearnerId);
  }, [activeLearnerId, verifiedFirebaseUid, refreshProgress]);

  // Reactively re-read local reward summaries whenever local or cloud sync updates them
  const [rewardsSyncTick, setRewardsSyncTick] = useState(0);
  useEffect(() => {
    const onUpdated = () => setRewardsSyncTick((v) => v + 1);
    window.addEventListener(LEARNER_REWARDS_UPDATED_EVENT, onUpdated);
    return () =>
      window.removeEventListener(LEARNER_REWARDS_UPDATED_EVENT, onUpdated);
  }, []);

  // Two-way Firestore sync for active learner rewards (stickers, streaks, dailyLog, trickyWords)
  useEffect(() => {
    if (!verifiedFirebaseUid || !activeLearnerId) return;
    const unsubscribe = subscribeLearnerRewards(
      verifiedFirebaseUid,
      activeLearnerId,
      (remote) => {
        const local = loadLearnerRewards(activeLearnerId);
        if (!remote) {
          const hasLocalData =
            local.unlockedStickerIds.length > 1 ||
            local.placedStickers.length > 0 ||
            Object.keys(local.dailyLog).length > 0 ||
            Object.keys(local.trickyWords).length > 0 ||
            (local.goalMetDates?.length ?? 0) > 0;
          if (hasLocalData) {
            void saveFirestoreLearnerRewards(
              verifiedFirebaseUid,
              activeLearnerId,
              local
            ).catch((err) => {
              if (shouldQueueOfflineError(err)) {
                void enqueueOfflineMutation({
                  kind: 'learner_rewards',
                  learnerId: activeLearnerId,
                  payload: local,
                });
              }
            });
          }
          return;
        }
        const merged = mergeLearnerRewards(local, remote);
        if (!areLearnerRewardsEqual(local, merged)) {
          applySyncedLearnerRewards(activeLearnerId, merged);
        }
        if (!areLearnerRewardsEqual(remote, merged)) {
          void saveFirestoreLearnerRewards(
            verifiedFirebaseUid,
            activeLearnerId,
            merged
          ).catch((err) => {
            if (shouldQueueOfflineError(err)) {
              void enqueueOfflineMutation({
                kind: 'learner_rewards',
                learnerId: activeLearnerId,
                payload: merged,
              });
            }
          });
        }
      },
      () => {
        // non-blocking when offline or rules not yet deployed
      }
    );
    return () => unsubscribe();
  }, [verifiedFirebaseUid, activeLearnerId]);

  // Debounced upload of local reward mutations to Firestore (with IndexedDB offline fallback)
  useEffect(() => {
    if (!verifiedFirebaseUid) return;
    const timers = new Map<string, number>();
    const unsubscribe = subscribeLocalRewardMutations((learnerId, state) => {
      const existingTimer = timers.get(learnerId);
      if (existingTimer) window.clearTimeout(existingTimer);
      const timerId = window.setTimeout(() => {
        timers.delete(learnerId);
        if (typeof navigator !== 'undefined' && !navigator.onLine) {
          void enqueueOfflineMutation({
            kind: 'learner_rewards',
            learnerId,
            payload: state,
          });
          return;
        }
        void saveFirestoreLearnerRewards(
          verifiedFirebaseUid,
          learnerId,
          state
        ).catch((err) => {
          if (shouldQueueOfflineError(err)) {
            void enqueueOfflineMutation({
              kind: 'learner_rewards',
              learnerId,
              payload: state,
            });
          }
        });
      }, 600);
      timers.set(learnerId, timerId);
    });
    return () => {
      unsubscribe();
      timers.forEach((id) => window.clearTimeout(id));
      timers.clear();
    };
  }, [verifiedFirebaseUid]);

  // Sync Parental Gate toggle changes to Firestore parent account document
  useEffect(() => {
    if (!verifiedFirebaseUid) return;
    return subscribeLocalParentalGateMutations((enabled) => {
      void updateFirestoreParentalGate(verifiedFirebaseUid, enabled).catch(
        () => undefined
      );
    });
  }, [verifiedFirebaseUid]);

  // Flush IndexedDB offline sync queue on mount and reconnect
  useEffect(() => {
    let active = true;
    const runFlush = () => {
      void flushOfflineQueue({
        syncProgress: (lessonId, payload) =>
          verifiedFirebaseUid
            ? saveFirestoreProgress(verifiedFirebaseUid, {
                lessonId,
                ...payload,
              })
            : apiClient.saveProgress(lessonId, payload),
        syncStoryPosition: (storyId, payload) =>
          verifiedFirebaseUid
            ? saveFirestoreStoryPosition(verifiedFirebaseUid, {
                storyId,
                ...payload,
              })
            : apiClient.saveStoryPosition(storyId, payload),
        syncLearnerRewards: verifiedFirebaseUid
          ? (learnerId, payload) =>
              saveFirestoreLearnerRewards(
                verifiedFirebaseUid,
                learnerId,
                payload
              )
          : undefined,
        syncLearnerGoals: verifiedFirebaseUid
          ? (learnerId, payload) =>
              saveFirestoreLearnerGoals(verifiedFirebaseUid, learnerId, payload)
          : undefined,
        syncStudyPlan: verifiedFirebaseUid
          ? (learnerId, payload) =>
              saveFirestoreStudyPlan(verifiedFirebaseUid, learnerId, payload)
          : undefined,
      }).then((res) => {
        if (!active || res.synced === 0) return;
        setLastSyncedCount(res.synced);
        if (activeLearnerId && !verifiedFirebaseUid) {
          void refreshProgress(activeLearnerId);
        }
        setTimeout(() => {
          if (active) setLastSyncedCount(0);
        }, 4000);
      });
    };

    runFlush();
    window.addEventListener('online', runFlush);
    return () => {
      active = false;
      window.removeEventListener('online', runFlush);
    };
  }, [activeLearnerId, verifiedFirebaseUid, refreshProgress]);

  // Independent daily time trackers: Learn (timed) + Picture Stories (timed separately).
  // Audiobooks & Long Stories remain 100% unlimited!
  useEffect(() => {
    if (!activeLearnerId || typeof window === 'undefined') return;
    const today = new Date().toISOString().slice(0, 10);
    const learnKey = `tm_lingo_usage_${today}_${activeLearnerId}`;
    const storyKey = `tm_lingo_story_usage_${today}_${activeLearnerId}`;
    try {
      const storedLearn = Number(window.localStorage.getItem(learnKey) || '0');
      setDailyUsedSeconds(Number.isFinite(storedLearn) ? storedLearn : 0);
      const storedStory = Number(window.localStorage.getItem(storyKey) || '0');
      setStoryDailyUsedSeconds(Number.isFinite(storedStory) ? storedStory : 0);
    } catch {
      setDailyUsedSeconds(0);
      setStoryDailyUsedSeconds(0);
    }
    setExtraMinutesGranted(0);
    setExtraStoryMinutesGranted(0);
  }, [activeLearnerId]);

  useEffect(() => {
    if (
      !activeLearnerId ||
      (activeTab !== 'learn' && activeTab !== 'stories') ||
      typeof window === 'undefined'
    ) {
      return;
    }
    const today = new Date().toISOString().slice(0, 10);
    const isStoryTimer = activeTab === 'stories';
    const storageKey = isStoryTimer
      ? `tm_lingo_story_usage_${today}_${activeLearnerId}`
      : `tm_lingo_usage_${today}_${activeLearnerId}`;
    const timer = window.setInterval(() => {
      const updateFn = isStoryTimer
        ? setStoryDailyUsedSeconds
        : setDailyUsedSeconds;
      updateFn((prev) => {
        const next = prev + 15;
        try {
          window.localStorage.setItem(storageKey, String(next));
        } catch {
          // ignore storage quota errors
        }
        return next;
      });
    }, 15000);
    return () => window.clearInterval(timer);
  }, [activeLearnerId, activeTab]);

  const activeLearner =
    learners.find((l) => l.id === activeLearnerId) ?? learners[0] ?? null;

  // Automatically match lesson shelf filter & active package to the learner's exact age band
  const activeLearnerAgeBand = activeLearner?.ageBand ?? '';
  useEffect(() => {
    if (!activeLearnerAgeBand) return;
    setPackageAgeFilter(activeLearnerAgeBand);
    if (packages.length === 0) return;
    const matched = packages.filter((p) =>
      p.ageBand.includes(activeLearnerAgeBand)
    );
    if (matched.length > 0) {
      setActivePackageId((prev) =>
        matched.some((p) => p.id === prev) ? prev : matched[0].id
      );
    }
  }, [activeLearner?.id, activeLearnerAgeBand, packages]);

  const uiLocales = languages.filter((l) => l.enabled && l.uiEnabled);
  const quickInterfaceLocales =
    uiLocales.length > 0
      ? uiLocales
      : [
          { locale: 'vi', nativeName: 'Tiếng Việt', displayName: 'Vietnamese' },
          { locale: 'en', nativeName: 'English', displayName: 'English' },
        ];
  const currentInterfaceLocale =
    activeLearner?.preferences.interfaceLocale ?? appearance.guestLocale ?? 'vi';
  const messages = getUiMessages(currentInterfaceLocale);

  useEffect(() => {
    document.documentElement.lang = currentInterfaceLocale;
  }, [currentInterfaceLocale]);

  // ---------- Appearance & Settings Handlers ----------
  const handleChangeThemeMode = (themeMode: AppThemeMode) => {
    setAppearance((prev) => ({ ...prev, themeMode }));
  };

  const handleChangeAccentColor = (accentColor: AppAccentColor) => {
    setAppearance((prev) => ({ ...prev, accentColor }));
  };

  const handleChangeReducedMotion = (reducedMotion: boolean) => {
    setAppearance((prev) => ({ ...prev, reducedMotion }));
    if (activeLearner) {
      void handleUpdatePreferences({ reducedMotion });
    }
  };

  const handleChangeInterfaceLocale = (locale: string) => {
    setAppearance((prev) => ({ ...prev, guestLocale: locale }));
    if (activeLearner) {
      void handleUpdatePreferences({ interfaceLocale: locale });
    }
  };

  const openAuthModal = (
    mode: 'signin' | 'signup',
    preferredAgeBand?: string
  ) => {
    setParentAuthError(null);
    setParentAuthNotice(null);
    if (preferredAgeBand !== undefined) {
      setPendingPreferredAgeBand(preferredAgeBand);
    }
    setAuthModalMode(mode);
    setAuthModalOpen(true);
  };

  // ---------- Parent Auth Handlers ----------
  const handleParentSignInGoogle = async () => {
    setParentAuthBusy(true);
    setParentAuthError(null);
    setParentAuthNotice(null);
    try {
      const outcome = await signInParentWithGoogle();
      if (outcome.mode === 'redirect') {
        setParentAuthNotice(
          currentInterfaceLocale === 'vi'
            ? 'Đang chuyển tới trang đăng nhập Google...'
            : 'Redirecting to Google Sign-In...'
        );
        return;
      }
    } catch (err) {
      setParentAuthError(
        formatFirebaseAuthError(err, currentInterfaceLocale)
      );
    } finally {
      setParentAuthBusy(false);
    }
  };

  const handleParentSignInEmail = async (email: string, password: string) => {
    setParentAuthBusy(true);
    setParentAuthError(null);
    setParentAuthNotice(null);
    try {
      await signInParentWithEmail(email, password);
    } catch (err) {
      setParentAuthError(
        formatFirebaseAuthError(err, currentInterfaceLocale)
      );
    } finally {
      setParentAuthBusy(false);
    }
  };

  const handleParentSignUpEmail = async (
    email: string,
    password: string,
    displayName: string
  ) => {
    setParentAuthBusy(true);
    setParentAuthError(null);
    setParentAuthNotice(null);
    try {
      await signUpParentWithEmail(email, password, displayName);
      setParentAuthNotice(messages.parent.signUpCheckEmail);
    } catch (err) {
      setParentAuthError(
        formatFirebaseAuthError(err, currentInterfaceLocale)
      );
    } finally {
      setParentAuthBusy(false);
    }
  };

  const handleParentSignOut = async () => {
    setParentAuthBusy(true);
    setParentAuthError(null);
    setParentAuthNotice(null);
    try {
      await signOutParent();
      setLearners([]);
      setActiveLearnerId('');
      setProgressRecords([]);
      setActiveTab('home');
    } catch (err) {
      setParentAuthError(err instanceof Error ? err.message : 'Sign-out failed');
    } finally {
      setParentAuthBusy(false);
    }
  };

  // ---------- Learner Handlers (Cloud-Persisted in Firestore) ----------
  const handleUpdatePreferences = async (patch: Partial<LearnerPreferences>) => {
    if (!activeLearner) return;
    setLearners((prev) =>
      prev.map((l) =>
        l.id === activeLearner.id
          ? { ...l, preferences: { ...l.preferences, ...patch } }
          : l
      )
    );
    if (verifiedFirebaseUid) {
      await updateFirestoreLearnerPreferences(
        verifiedFirebaseUid,
        activeLearner.id,
        patch
      );
      return;
    }
    const res = await apiClient.updateLearnerPreferences(
      activeLearner.id,
      patch
    );
    setLearners((prev) =>
      prev.map((l) => (l.id === res.learner.id ? res.learner : l))
    );
  };

  const handleCreateLearner = async (payload: {
    accountType?: AccountType;
    nickname: string;
    ageYears: number;
    ageBand?: string;
    gradeLevel?: number | null;
    avatarTone: LearnerProfile['avatarTone'];
    learningLocale?: string;
    explanationLocale?: string;
  }) => {
    const learningLocale =
      payload.learningLocale ??
      activeLearner?.preferences.learningLocale ??
      'en';
    const explanationLocale =
      payload.explanationLocale ??
      activeLearner?.preferences.explanationLocale ??
      (currentInterfaceLocale === 'en' ? 'en' : 'vi');

    const matchedGroup =
      ageGroups.find((g) => g.id === payload.ageBand) ??
      ageGroups.find(
        (g) => payload.ageYears >= g.minAge && payload.ageYears <= g.maxAge
      );

    if (verifiedFirebaseUid) {
      const targetAccountType: AccountType = payload.accountType ?? accountType;
      const accountDisplayName =
        parentUser?.displayName?.trim() ||
        parentUser?.email?.split('@')[0] ||
        payload.nickname;
      await upsertAccountDoc(
        verifiedFirebaseUid,
        accountDisplayName,
        targetAccountType
      );
      setAccountType(targetAccountType);

      const created = await createFirestoreLearner(verifiedFirebaseUid, {
        nickname: payload.nickname,
        ageYears: payload.ageYears,
        ageBand: payload.ageBand ?? matchedGroup?.id,
        gradeLevel: payload.gradeLevel,
        avatarTone: payload.avatarTone,
        interfaceLocale: currentInterfaceLocale,
        learningLocale,
        explanationLocale,
        narrationLocale: learningLocale,
        dailyMinutesLimit: matchedGroup?.uiProfile.defaultDailyMinutes,
        audioSpeed: matchedGroup?.uiProfile.defaultAudioSpeed,
      });

      setLearners((prev) =>
        prev.some((l) => l.id === created.id) ? prev : [...prev, created]
      );
      setActiveLearnerId(created.id);
      setPackageAgeFilter(created.ageBand);
      const matchedPkg = packages.find((p) =>
        p.ageBand.includes(created.ageBand)
      );
      if (matchedPkg) {
        setActivePackageId(matchedPkg.id);
      }
      return;
    }

    const res = await apiClient.createLearner({
      nickname: payload.nickname,
      ageYears: payload.ageYears,
      ageBand: payload.ageBand,
      gradeLevel: payload.gradeLevel,
      avatarTone: payload.avatarTone,
      interfaceLocale: currentInterfaceLocale,
      learningLocale,
      explanationLocale,
      narrationLocale: learningLocale,
    });
    setLearners((prev) => [...prev, res.learner]);
    setActiveLearnerId(res.learner.id);
    setPackageAgeFilter(res.learner.ageBand);
    const matchedPkg = packages.find((p) =>
      p.ageBand.includes(res.learner.ageBand)
    );
    if (matchedPkg) {
      setActivePackageId(matchedPkg.id);
    }
  };

  const handleUpdateLearnerProfile = async (
    learnerId: string,
    patch: {
      nickname?: string;
      ageYears?: number;
      ageBand?: string;
      gradeLevel?: number | null;
      avatarTone?: LearnerProfile['avatarTone'];
      applyAgeDefaults?: boolean;
    }
  ) => {
    if (verifiedFirebaseUid) {
      const matchedGroup = patch.applyAgeDefaults
        ? (ageGroups.find((g) => g.id === patch.ageBand) ??
          (typeof patch.ageYears === 'number'
            ? ageGroups.find(
                (g) =>
                  patch.ageYears! >= g.minAge && patch.ageYears! <= g.maxAge
              )
            : undefined))
        : undefined;

      await updateFirestoreLearnerProfile(verifiedFirebaseUid, learnerId, {
        nickname: patch.nickname,
        ageYears: patch.ageYears,
        ageBand: patch.ageBand,
        gradeLevel: patch.gradeLevel,
        avatarTone: patch.avatarTone,
        dailyMinutesLimit: matchedGroup?.uiProfile.defaultDailyMinutes,
        audioSpeed: matchedGroup?.uiProfile.defaultAudioSpeed,
      });
      return;
    }
    const res = await apiClient.updateLearnerProfile(learnerId, patch);
    setLearners((prev) =>
      prev.map((l) => (l.id === res.learner.id ? res.learner : l))
    );
  };

  const handleDeleteLearner = async (learnerId: string) => {
    if (verifiedFirebaseUid) {
      await deleteFirestoreLearner(verifiedFirebaseUid, learnerId);
    } else {
      await apiClient.deleteLearner(learnerId);
    }

    if (typeof window !== 'undefined') {
      try {
        window.localStorage.removeItem(`tm-lingo-rewards-v1:${learnerId}`);
        window.localStorage.removeItem(`tm-lingo-game-scores-v1:${learnerId}`);
      } catch {
        // ignore storage errors
      }
    }

    setLearners((prev) => {
      const remaining = prev.filter((l) => l.id !== learnerId);
      if (activeLearnerId === learnerId) {
        const nextLearner = remaining[0];
        setActiveLearnerId(nextLearner ? nextLearner.id : '');
        if (nextLearner) {
          setPackageAgeFilter(nextLearner.ageBand);
        }
      }
      return remaining;
    });
  };

  const parentAccountLabel =
    parentUser?.displayName?.trim() || parentUser?.email || 'User';

  // Ensure root account exists when a verified Firebase user logs in
  useEffect(() => {
    if (!verifiedFirebaseUid) return;
    void ensureParentAccount(
      verifiedFirebaseUid,
      parentAccountLabel,
      accountType
    ).catch(() => undefined);
  }, [verifiedFirebaseUid, parentAccountLabel, accountType]);

  const activeLearnerForSync =
    learners.find((l) => l.id === activeLearnerId) ?? learners[0] ?? null;
  const syncLearnerId = activeLearnerForSync?.id ?? '';
  const syncStudentName = activeLearnerForSync?.nickname ?? '';
  const syncAgeYears = activeLearnerForSync?.ageYears ?? 13;
  const syncAgeBand = activeLearnerForSync?.ageBand ?? '12-14';
  const syncGradeLevel = activeLearnerForSync?.gradeLevel ?? 7;
  const syncAvatarTone = activeLearnerForSync?.avatarTone ?? 'sky';
  const syncDailyGoal =
    activeLearnerForSync?.preferences.dailyMinutesLimit ?? 30;
  const syncCompletedLessonsCount = progressRecords.filter(
    (r) => r.completed
  ).length;
  const syncTotalActivitiesCompleted = progressRecords.reduce(
    (sum, r) => sum + r.completedActivityIds.length,
    0
  );

  // Sync independent student progress snapshot to any linked parent observers
  useEffect(() => {
    if (
      !verifiedFirebaseUid ||
      accountType !== 'student' ||
      !syncLearnerId ||
      !syncStudentName
    ) {
      return;
    }
    const streak = computeGoalStreak(syncLearnerId);
    void syncStudentObserverSnapshots(verifiedFirebaseUid, {
      studentName: syncStudentName,
      ageYears: syncAgeYears,
      ageBand: syncAgeBand,
      gradeLevel: syncGradeLevel,
      avatarTone: syncAvatarTone,
      completedLessonsCount: syncCompletedLessonsCount,
      totalActivitiesCompleted: syncTotalActivitiesCompleted,
      currentStreakDays: streak.currentStreak,
      dailyMinutesGoal: syncDailyGoal,
    });
  }, [
    verifiedFirebaseUid,
    accountType,
    syncLearnerId,
    syncStudentName,
    syncAgeYears,
    syncAgeBand,
    syncGradeLevel,
    syncAvatarTone,
    syncDailyGoal,
    syncCompletedLessonsCount,
    syncTotalActivitiesCompleted,
  ]);

  const getLocaleName = (code: string) => {
    const match = languages.find((l) => l.locale === code);
    return match ? match.nativeName : code.toUpperCase();
  };

  const scrollToLessonStage = () => {
    navigateTab('learn');
    setTimeout(() => {
      document
        .getElementById('lesson-stage')
        ?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 50);
  };

  const appScrollRef = useRef<HTMLDivElement | null>(null);

  const navigateTab = (tab: AppTab) => {
    setKidFocusMode(false);
    if (
      tab === 'parents' &&
      accountType !== 'student' &&
      !parentGateUnlockedSession &&
      isParentalGateEnabled()
    ) {
      setParentGateOpen(true);
      return;
    }
    setActiveTab(tab);
    appScrollRef.current?.scrollTo({ top: 0 });
    if (typeof window !== 'undefined') {
      const targetPath = tab === 'home' ? '/' : `/${tab}`;
      if (window.location.pathname !== targetPath) {
        window.history.pushState(null, '', targetPath);
      }
    }
  };

  const getPackageCoverRef = (pkgId: string, topicId?: string): string =>
    getPackageCoverAssetRef(pkgId, topicId);

  const openPackageFromStory = (packageId?: string) => {
    if (packageId && packages.some((p) => p.id === packageId)) {
      setActivePackageId(packageId);
    }
    scrollToLessonStage();
  };

  const signedInActorId = parentUser?.id ?? null;
  const isVi = currentInterfaceLocale === 'vi';
  const hasAuthenticatedWorkspace = Boolean(parentUser && activeLearner);
  const isGuestLanding = !parentUser;
  const isOnboarding = Boolean(parentUser && !activeLearner);

  const activeAgeGroup = activeLearner
    ? (ageGroups.find((g) => g.id === activeLearner.ageBand) ??
      ageGroups.find(
        (g) =>
          activeLearner.ageYears >= g.minAge &&
          activeLearner.ageYears <= g.maxAge
      ))
    : undefined;

  const {
    experience: learnerExperience,
    goalPrefs: learnerGoalPrefs,
    studyPlan: learnerStudyPlan,
    goalCatalog: learnerGoalCatalog,
    recommendedPackages: learnerRecommendedPackages,
    saveGoalPreferences,
    saveStudyPlan,
  } = useLearnerWorkspace({
    parentId: verifiedFirebaseUid,
    learner: activeLearner ?? null,
    ageGroups,
    languages,
    packages,
    progressRecords,
  });

  const filteredPackages =
    packageAgeFilter === 'all'
      ? packages
      : packages.filter((p) => p.ageBand.includes(packageAgeFilter));

  const todayRewards =
    activeLearner && rewardsSyncTick >= 0
      ? loadLearnerRewards(activeLearner.id)
      : null;
  const todayEntry = todayRewards?.dailyLog[getTodayDateKey()];
  const completedLessonToday = (todayEntry?.lessonsCompleted ?? 0) > 0;
  const completedStoryToday = (todayEntry?.storiesRead ?? 0) > 0;

  const isStudentAccount = accountType === 'student';

  const dailyLimitMinutes =
    (activeLearner?.preferences.dailyMinutesLimit ?? 15) + extraMinutesGranted;
  const dailyUsedMinutes = Math.floor(dailyUsedSeconds / 60);
  const isDailyLimitReached =
    !isStudentAccount &&
    Boolean(activeLearner) &&
    dailyUsedMinutes >= dailyLimitMinutes;

  const storyDailyLimitMinutes =
    (activeLearner?.preferences.storyDailyMinutesLimit ?? 15) +
    extraStoryMinutesGranted;
  const storyDailyUsedMinutes = Math.floor(storyDailyUsedSeconds / 60);
  const isStoryLimitReached =
    !isStudentAccount &&
    Boolean(activeLearner) &&
    storyDailyUsedMinutes >= storyDailyLimitMinutes;

  // Per-child daily usage snapshot for the Family Home Dashboard
  const dailyUsedMinutesMap: Record<string, number> = {};
  const storyUsedMinutesMap: Record<string, number> = {};
  if (typeof window !== 'undefined') {
    const todayIso = new Date().toISOString().slice(0, 10);
    for (const child of learners) {
      if (child.id === activeLearner?.id) {
        dailyUsedMinutesMap[child.id] = dailyUsedMinutes;
        storyUsedMinutesMap[child.id] = storyDailyUsedMinutes;
      } else {
        try {
          const lSec = Number(
            window.localStorage.getItem(`tm_lingo_usage_${todayIso}_${child.id}`) || '0'
          );
          const sSec = Number(
            window.localStorage.getItem(
              `tm_lingo_story_usage_${todayIso}_${child.id}`
            ) || '0'
          );
          dailyUsedMinutesMap[child.id] = Number.isFinite(lSec)
            ? Math.floor(lSec / 60)
            : 0;
          storyUsedMinutesMap[child.id] = Number.isFinite(sSec)
            ? Math.floor(sSec / 60)
            : 0;
        } catch {
          dailyUsedMinutesMap[child.id] = 0;
          storyUsedMinutesMap[child.id] = 0;
        }
      }
    }
  }

  // Record daily goal completion & trigger celebratory 100% overlay once per learner/day/goal milestone
  const activeLearnerIdForGoal = activeLearner?.id ?? '';
  useEffect(() => {
    if (!activeLearnerIdForGoal || !isDailyLimitReached) return;
    if (typeof window === 'undefined') return;
    const todayKey = getTodayDateKey();
    recordDailyGoalMet(activeLearnerIdForGoal, todayKey);
    setGoalStreakVersion((v) => v + 1);
    const milestoneKey = `tm_lingo_goal_celebrated_v1:${activeLearnerIdForGoal}:${todayKey}:${dailyLimitMinutes}`;
    try {
      if (window.localStorage.getItem(milestoneKey) === '1') return;
      window.localStorage.setItem(milestoneKey, '1');
    } catch {
      // ignore storage errors
    }
    setGoalCelebrationOpen(true);
    playCelebrationFanfare();
  }, [activeLearnerIdForGoal, isDailyLimitReached, dailyLimitMinutes]);

  const goalStreakSummary =
    activeLearner && goalStreakVersion >= 0
      ? computeGoalStreak(activeLearner.id, {
          includeToday: isDailyLimitReached,
        })
      : null;

  const trickyReviewCount =
    activeLearner && goalStreakVersion >= 0
      ? getTrickyWordsForReview(activeLearner.id).length
      : 0;
  const masteredReviewCount =
    activeLearner && goalStreakVersion >= 0
      ? getMasteredWordsList(activeLearner.id).length
      : 0;

  const navItems: Array<[AppTab, string]> = [
    ['home', messages.nav.home],
    ['learn', messages.nav.learn],
    ['games', messages.nav.games],
    ['stories', messages.nav.stories],
    ['audiobooks', messages.nav.audiobooks],
    ['parents', isStudentAccount ? (isVi ? 'Tự học' : 'My Hub') : messages.nav.parents],
  ];

  const isFocusStage =
    kidFocusMode && activeTab === 'learn' && hasAuthenticatedWorkspace;
  const effectiveReducedMotion =
    appearance.reducedMotion || Boolean(activeLearner?.preferences.reducedMotion);
  const showInitialSplash =
    !splashForceDismissed && (loading || !minSplashElapsed);

  return (
    <div
      className={`fixed inset-0 flex flex-col overflow-hidden text-[var(--app-fg)] transition-colors ${
        effectiveReducedMotion ? 'reduced-motion' : ''
      }`}
    >
      {/* Top Bar — 3-Zone Contract: Brand Wordmark | Single-line Nav Links (lg+) | Primary CTA + Notification + Settings */}
      {!isFocusStage && (
        <header className="glass-header safe-top-inset shrink-0 z-20 transition-colors">
          <div className="max-w-[1200px] mx-auto px-3.5 sm:px-6 lg:px-8 h-14 md:h-16 flex items-center justify-between gap-3 lg:gap-5">
            <button
              type="button"
              onClick={() => navigateTab('home')}
              aria-label="TM-Lingo"
              className="inline-flex items-center shrink-0 cursor-pointer hover:opacity-90 transition-opacity"
            >
              <BrandLogo size="md" />
            </button>

            {/* Zone 2: Navigation (desktop lg+ to prevent horizontal overflow on tablets 768px–1023px) */}
            {hasAuthenticatedWorkspace ? (
              <nav
                aria-label="Primary navigation"
                className="hidden lg:flex items-center justify-center min-w-0 flex-1 gap-4 xl:gap-6 text-[13px] xl:text-sm font-medium text-muted"
              >
                {navItems.map(([tabKey, label]) => {
                  const isActive = activeTab === tabKey;
                  return (
                    <button
                      key={tabKey}
                      type="button"
                      onClick={() => navigateTab(tabKey)}
                      className={`py-1 whitespace-nowrap shrink-0 border-b-2 transition-colors cursor-pointer ${
                        isActive
                          ? 'border-accent-active text-strong font-semibold'
                          : 'border-transparent hover:text-strong hover:border-hairline-strong'
                      }`}
                    >
                      {label}
                    </button>
                  );
                })}
              </nav>
            ) : isGuestLanding ? (
              <nav
                aria-label={isVi ? 'Điều hướng giới thiệu' : 'Overview navigation'}
                className="hidden md:flex items-center gap-7 text-sm font-medium text-muted"
              >
                <button
                  type="button"
                  onClick={() => scrollToLandingSection('pathways')}
                  className="hover:text-strong transition-colors whitespace-nowrap cursor-pointer"
                >
                  {isVi ? 'Lộ trình theo tuổi' : 'Age pathways'}
                </button>
                <button
                  type="button"
                  onClick={() => scrollToLandingSection('method')}
                  className="hover:text-strong transition-colors whitespace-nowrap cursor-pointer"
                >
                  {isVi ? 'Phương pháp' : 'Method'}
                </button>
                <button
                  type="button"
                  onClick={() => scrollToLandingSection('start')}
                  className="hover:text-strong transition-colors whitespace-nowrap cursor-pointer"
                >
                  {isVi ? 'Bắt đầu' : 'Get started'}
                </button>
              </nav>
            ) : (
              <div className="hidden md:block text-xs font-medium text-subtle">
                {isOnboarding
                  ? isVi
                    ? 'Thiết lập hồ sơ học viên đầu tiên'
                    : 'Set up your first learner profile'
                  : ''}
              </div>
            )}

            {/* Zone 3: Right Actions — Consumer Learner App */}
            <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
              {!parentUser ? (
                <Button
                  variant="primary"
                  size="lg"
                  onClick={() => openAuthModal('signup')}
                  className="px-3 sm:px-4"
                >
                  {isVi ? 'Tạo tài khoản' : 'Create account'}
                </Button>
              ) : hasAuthenticatedWorkspace ? (
                <Button
                  variant="primary"
                  size="lg"
                  onClick={scrollToLessonStage}
                  className="px-3 sm:px-4"
                >
                  {messages.nav.startLesson}
                </Button>
              ) : null}

              {signedInActorId && (
                <NotificationBell
                  userId={signedInActorId}
                  interfaceLocale={currentInterfaceLocale}
                  onNavigateTab={navigateTab}
                />
              )}

              <Button
                variant="secondary"
                size="square"
                onClick={() => setSettingsOpen(true)}
                aria-label={
                  isVi
                    ? 'Mở cài đặt giao diện, ngôn ngữ và màu sắc'
                    : 'Open appearance, language and color settings'
                }
                title={isVi ? 'Cài đặt ứng dụng' : 'App settings'}
                className="shrink-0"
              >
                <Settings className="w-4 h-4" aria-hidden="true" />
              </Button>
            </div>
          </div>
        </header>
      )}

      <div
        id="tm-app-scroll"
        ref={appScrollRef}
        className="flex-1 min-h-0 overflow-y-auto overflow-x-clip overscroll-y-contain"
      >
      <main className="max-w-[1200px] w-full min-w-0 mx-auto px-3.5 sm:px-6 lg:px-8 py-5 sm:py-8 md:py-10 space-y-6 sm:space-y-8 md:space-y-10">
        <AnimatePresence mode="wait" initial={false}>
          <motion.div
            key={activeTab}
            initial={effectiveReducedMotion ? false : { opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={effectiveReducedMotion ? undefined : { opacity: 0 }}
            transition={
              effectiveReducedMotion
                ? { duration: 0 }
                : { duration: 0.18, ease: [0.22, 1, 0.36, 1] }
            }
            className="min-w-0 w-full max-w-full space-y-6 sm:space-y-8 md:space-y-10"
          >
        {authRedirectPending && (
          <div
            role="status"
            className="notice text-xs flex items-center justify-center gap-2"
          >
            <RefreshCw className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
            <span>
              {isVi
                ? 'Đang hoàn tất đăng nhập Google...'
                : 'Completing Google sign-in...'}
            </span>
          </div>
        )}
        {!parentUser ? (
          /* State 1: Unauthenticated Visitor — Clean App Introduction ONLY (Zero Demo Data) */
          <LandingHomepage
            interfaceLocale={currentInterfaceLocale}
            ageGroups={ageGroups}
            onCreateAccount={(band) => openAuthModal('signup', band)}
            onSignIn={() => openAuthModal('signin')}
          />
        ) : loading ? (
          <AppLoadingScreen
            variant="page"
            locale={currentInterfaceLocale}
            subtitle={
              isVi
                ? 'Đang tải hồ sơ và lộ trình học phù hợp...'
                : 'Loading your profile and tailored lessons...'
            }
          />
        ) : error ? (
          <div className="rounded-2xl border border-amber-200 dark:border-amber-900/60 bg-amber-50 dark:bg-amber-950/40 p-8 space-y-3">
            <p className="font-semibold text-amber-900 dark:text-amber-200">
              {error}
            </p>
            <button
              type="button"
              onClick={() => void loadBootstrapData()}
              className="px-4 py-2 rounded-xl bg-invert text-sm font-semibold cursor-pointer"
            >
              {isVi ? 'Thử lại' : 'Retry'}
            </button>
          </div>
        ) : parentUser.emailVerified === false ? (
          /* Email verification required before writing to cloud Firestore */
          <section className="max-w-xl mx-auto surface-card rounded-2xl p-8 space-y-5 text-center">
            <div className="inline-flex items-center justify-center w-14 h-14 rounded-2xl bg-sky-50 dark:bg-sky-950/50 text-sky-600 dark:text-sky-400">
              <Mail className="w-7 h-7" aria-hidden="true" />
            </div>
            <h1 className="text-2xl font-bold text-strong">
              {isVi
                ? 'Xác nhận email để đồng bộ dữ liệu đám mây'
                : 'Verify your email to enable cloud sync'}
            </h1>
            <p className="text-sm text-muted leading-relaxed">
              {isVi
                ? `Chúng tôi đã gửi liên kết xác nhận đến ${parentUser.email ?? 'email của bạn'}. Vui lòng mở hộp thư và bấm xác nhận, sau đó nhấn nút bên dưới để tiếp tục.`
                : `We sent a verification link to ${parentUser.email ?? 'your inbox'}. Confirm your email and click below to continue.`}
            </p>
            {verifyMessage && (
              <p className="text-xs text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-900/60 rounded-xl px-3.5 py-2.5">
                {verifyMessage}
              </p>
            )}
            <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
              <button
                type="button"
                disabled={verifyBusy}
                onClick={async () => {
                  setVerifyBusy(true);
                  setVerifyMessage(null);
                  try {
                    const refreshed = await reloadParentAuthUser();
                    if (refreshed?.emailVerified) {
                      setParentUser((prev) =>
                        prev ? { ...prev, emailVerified: true } : prev
                      );
                    } else {
                      setVerifyMessage(
                        isVi
                          ? 'Email chưa được xác nhận. Vui lòng kiểm tra hộp thư (kể cả mục Spam).'
                          : 'Email not verified yet. Please check your inbox or spam folder.'
                      );
                    }
                  } finally {
                    setVerifyBusy(false);
                  }
                }}
                className="inline-flex items-center gap-2 px-5 py-2.5 min-h-[38px] rounded-xl btn-accent text-sm font-semibold disabled:opacity-50 cursor-pointer"
              >
                <RefreshCw className="w-4 h-4" aria-hidden="true" />
                <span>
                  {isVi ? 'Tôi đã xác nhận email' : 'I verified my email'}
                </span>
              </button>
              <button
                type="button"
                disabled={verifyBusy}
                onClick={async () => {
                  setVerifyBusy(true);
                  setVerifyMessage(null);
                  try {
                    await resendParentVerificationEmail();
                    setVerifyMessage(
                      isVi
                        ? 'Đã gửi lại email xác nhận.'
                        : 'Verification email resent.'
                    );
                  } catch (err) {
                    setVerifyMessage(
                      err instanceof Error
                        ? err.message
                        : 'Unable to resend email right now.'
                    );
                  } finally {
                    setVerifyBusy(false);
                  }
                }}
                className="px-4 py-2.5 min-h-[38px] rounded-xl border border-hairline text-sm font-semibold text-muted hover:bg-surface disabled:opacity-50 cursor-pointer"
              >
                {isVi ? 'Gửi lại email' : 'Resend email'}
              </button>
              <button
                type="button"
                onClick={() => void handleParentSignOut()}
                className="px-4 py-2.5 min-h-[38px] rounded-xl text-sm font-medium text-subtle hover:text-strong cursor-pointer"
              >
                {messages.parent.signOutButton}
              </button>
            </div>
          </section>
        ) : !activeLearner ? (
          /* State 2: Signed-in New Account — Guided Account Mode, Age & Profile Onboarding */
          <LearnerOnboardingFlow
            interfaceLocale={currentInterfaceLocale}
            ageGroups={ageGroups}
            languages={languages}
            initialAgeBand={pendingPreferredAgeBand}
            parentEmail={parentUser.email}
            onComplete={async (payload) => {
              await handleCreateLearner(payload);
              setPendingPreferredAgeBand(null);
            }}
          />
        ) : (
          /* State 3: Authenticated Workspace with Family/Student Home, Lessons, Stories, and Unlimited Audiobooks */
          <>
            {activeTab === 'home' &&
              parentUser &&
              (learnerExperience.profileId === 'middle_school' &&
              learnerGoalPrefs ? (
                <MiddleSchoolWorkspace
                  learners={learners}
                  activeLearner={activeLearner}
                  experience={learnerExperience}
                  goalPrefs={learnerGoalPrefs}
                  goalCatalog={learnerGoalCatalog}
                  languages={languages}
                  packages={packages}
                  recommendedPackages={learnerRecommendedPackages}
                  progressRecords={progressRecords}
                  dailyUsedMinutes={dailyUsedMinutes}
                  dailyLimitMinutes={dailyLimitMinutes}
                  interfaceLocale={currentInterfaceLocale}
                  onSelectLearner={setActiveLearnerId}
                  onStartPackage={(packageId) => {
                    setActivePackageId(packageId);
                    navigateTab('learn');
                  }}
                  onNavigateTab={navigateTab}
                  onOpenWordReview={() => setWordReviewOpen(true)}
                  onSaveGoalPreferences={saveGoalPreferences}
                  onChangeLearningLocale={(locale) =>
                    handleUpdatePreferences({
                      learningLocale: locale,
                      narrationLocale: locale,
                    })
                  }
                />
              ) : learnerExperience.profileId === 'high_school' &&
                learnerGoalPrefs &&
                learnerStudyPlan ? (
                <HighSchoolWorkspace
                  learners={learners}
                  activeLearner={activeLearner}
                  experience={learnerExperience}
                  goalPrefs={learnerGoalPrefs}
                  studyPlan={learnerStudyPlan}
                  goalCatalog={learnerGoalCatalog}
                  languages={languages}
                  packages={packages}
                  recommendedPackages={learnerRecommendedPackages}
                  progressRecords={progressRecords}
                  dailyUsedMinutes={dailyUsedMinutes}
                  interfaceLocale={currentInterfaceLocale}
                  onSelectLearner={setActiveLearnerId}
                  onStartPackage={(packageId) => {
                    setActivePackageId(packageId);
                    navigateTab('learn');
                  }}
                  onNavigateTab={navigateTab}
                  onOpenWordReview={() => setWordReviewOpen(true)}
                  onSaveGoalPreferences={saveGoalPreferences}
                  onSaveStudyPlan={saveStudyPlan}
                  onChangeLearningLocale={(locale) =>
                    handleUpdatePreferences({
                      learningLocale: locale,
                      narrationLocale: locale,
                    })
                  }
                />
              ) : (
                <FamilyHomeDashboard
                  parentUser={parentUser}
                  accountType={accountType}
                  learners={learners}
                  activeLearner={activeLearner}
                  ageGroups={ageGroups}
                  languages={languages}
                  packages={packages}
                  activeLearnerProgress={progressRecords}
                  dailyUsedMinutesMap={dailyUsedMinutesMap}
                  storyUsedMinutesMap={storyUsedMinutesMap}
                  interfaceLocale={currentInterfaceLocale}
                  quickInterfaceLocales={quickInterfaceLocales}
                  messages={messages}
                  reducedMotion={effectiveReducedMotion}
                  onSelectLearner={setActiveLearnerId}
                  onNavigateTab={navigateTab}
                  onChangeInterfaceLocale={handleChangeInterfaceLocale}
                  onOpenStickerBook={() => setStickerBookOpen(true)}
                  onOpenWordReview={() => setWordReviewOpen(true)}
                  onStartPackage={(packageId) => {
                    setActivePackageId(packageId);
                    navigateTab('learn');
                  }}
                  onApplyRecommendedAgeBand={(ageBand, packageId) => {
                    setPackageAgeFilter(ageBand);
                    if (activeLearner && activeLearner.ageBand !== ageBand) {
                      void handleUpdateLearnerProfile(activeLearner.id, {
                        ageBand,
                        applyAgeDefaults: false,
                      }).catch(() => undefined);
                    }
                    if (packageId) {
                      setActivePackageId(packageId);
                    }
                    navigateTab('learn');
                  }}
                />
              ))}

            {activeTab === 'learn' && isDailyLimitReached ? (
              <section className="max-w-xl mx-auto surface-card rounded-2xl p-8 sm:p-10 text-center space-y-5">
                <div className="inline-flex items-center justify-center w-14 h-14 rounded-2xl bg-amber-50 dark:bg-amber-950/50 text-amber-600 dark:text-amber-400">
                  <Sun className="w-8 h-8" aria-hidden="true" />
                </div>
                <h2 className="text-2xl sm:text-3xl font-bold text-strong">
                  {currentInterfaceLocale === 'vi'
                    ? `Hôm nay ${activeLearner.nickname} đã hoàn thành giờ học bài!`
                    : `Great lesson time today, ${activeLearner.nickname}!`}
                </h2>
                <p className="text-base text-muted leading-relaxed">
                  {currentInterfaceLocale === 'vi'
                    ? `Bé đã hoàn thành đủ ${dailyLimitMinutes} phút học bài hôm nay. Bé có thể chuyển sang nghe Sách nói (không giới hạn thời gian) hoặc đọc Truyện kể nếu còn thời lượng nhé.`
                    : `You reached today's ${dailyLimitMinutes}-minute lesson limit. Enjoy unlimited Audiobooks anytime or switch to Picture Stories if time remains.`}
                </p>
                <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
                  <button
                    type="button"
                    onClick={() => navigateTab('audiobooks')}
                    className="inline-flex items-center gap-2 px-5 py-2.5 min-h-[38px] rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold transition-colors cursor-pointer"
                  >
                    <Headphones className="w-4 h-4" aria-hidden="true" />
                    <span>
                      {currentInterfaceLocale === 'vi'
                        ? 'Nghe Sách nói (Không giới hạn)'
                        : 'Listen to Audiobooks (Unlimited)'}
                    </span>
                  </button>
                  {!isStoryLimitReached && (
                    <button
                      type="button"
                      onClick={() => navigateTab('stories')}
                      className="inline-flex items-center gap-2 px-5 py-2.5 min-h-[38px] rounded-xl border border-hairline surface-base text-sm font-semibold text-strong hover:bg-surface cursor-pointer"
                    >
                      <BookOpen className="w-4 h-4 text-indigo-600 dark:text-indigo-400" aria-hidden="true" />
                      <span>
                        {currentInterfaceLocale === 'vi'
                          ? `Đọc Truyện kể (${storyDailyLimitMinutes - storyDailyUsedMinutes}p còn lại)`
                          : `Picture Stories (${storyDailyLimitMinutes - storyDailyUsedMinutes}m left)`}
                      </span>
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => setExtraMinutesGranted((m) => m + 5)}
                    className="inline-flex items-center gap-2 px-5 py-2.5 min-h-[38px] rounded-xl btn-accent text-sm font-semibold cursor-pointer"
                  >
                    <Clock className="w-4 h-4" aria-hidden="true" />
                    <span>
                      {currentInterfaceLocale === 'vi'
                        ? 'Phụ huynh: Thêm 5 phút bài học'
                        : 'Parent: Allow 5 more minutes'}
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={() => navigateTab('parents')}
                    className="px-5 py-2.5 min-h-[38px] rounded-xl border border-hairline surface-base text-sm font-semibold text-muted hover:bg-surface cursor-pointer"
                  >
                    {currentInterfaceLocale === 'vi'
                      ? 'Điều chỉnh khung giờ'
                      : 'Adjust limits'}
                  </button>
                </div>
              </section>
            ) : activeTab === 'stories' && isStoryLimitReached ? (
              <section className="max-w-xl mx-auto surface-card rounded-2xl p-8 sm:p-10 text-center space-y-5">
                <div className="inline-flex items-center justify-center w-14 h-14 rounded-2xl bg-indigo-50 dark:bg-indigo-950/50 text-indigo-600 dark:text-indigo-400">
                  <BookOpen className="w-8 h-8" aria-hidden="true" />
                </div>
                <h2 className="text-2xl sm:text-3xl font-bold text-strong">
                  {currentInterfaceLocale === 'vi'
                    ? `Đã hết ${storyDailyLimitMinutes} phút đọc Truyện kể hôm nay`
                    : `Today's ${storyDailyLimitMinutes}-minute story session is complete`}
                </h2>
                <p className="text-base text-muted leading-relaxed">
                  {currentInterfaceLocale === 'vi'
                    ? `${activeLearner.nickname} đã đọc trọn vẹn khung giờ Truyện kể tranh hôm nay. Bé vẫn có thể chuyển sang nghe Sách nói & Truyện dài hoàn toàn không giới hạn thời gian!`
                    : `${activeLearner.nickname} completed today's picture story limit. Switch to Audiobooks & Long Stories for unlimited calm listening anytime!`}
                </p>
                <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
                  <button
                    type="button"
                    onClick={() => navigateTab('audiobooks')}
                    className="inline-flex items-center gap-2 px-5 py-2.5 min-h-[38px] rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold transition-colors cursor-pointer"
                  >
                    <Headphones className="w-4 h-4" aria-hidden="true" />
                    <span>
                      {currentInterfaceLocale === 'vi'
                        ? 'Mở Sách nói (Không giới hạn)'
                        : 'Open Audiobooks (Unlimited)'}
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setExtraStoryMinutesGranted((m) => m + 5)}
                    className="inline-flex items-center gap-2 px-5 py-2.5 min-h-[38px] rounded-xl btn-accent text-sm font-semibold cursor-pointer"
                  >
                    <Clock className="w-4 h-4" aria-hidden="true" />
                    <span>
                      {currentInterfaceLocale === 'vi'
                        ? 'Phụ huynh: Thêm 5 phút truyện kể'
                        : 'Parent: Allow 5 more story minutes'}
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={() => navigateTab('parents')}
                    className="px-5 py-2.5 min-h-[38px] rounded-xl border border-hairline surface-base text-sm font-semibold text-muted hover:bg-surface cursor-pointer"
                  >
                    {currentInterfaceLocale === 'vi'
                      ? 'Điều chỉnh khung giờ'
                      : 'Adjust limits'}
                  </button>
                </div>
              </section>
            ) : (
              <>
                {activeTab === 'learn' && (
                  <>
                    {/* Quick Learner Switcher & Sticker Book Toolbar */}
                    {!isFocusStage && (
                      <section
                        aria-label={
                          isVi
                            ? 'Thanh chọn hồ sơ học sinh'
                            : 'Learner switcher bar'
                        }
                        className="surface-card rounded-2xl px-4 py-3 flex flex-wrap items-center justify-between gap-3"
                      >
                        <div className="flex flex-wrap items-center gap-2.5">
                          <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-subtle">
                            <User
                              className="w-3.5 h-3.5 text-accent"
                              aria-hidden="true"
                            />
                            <span>{isVi ? 'Đang học:' : 'Learner:'}</span>
                          </span>
                          <div className="flex flex-wrap items-center gap-1.5">
                            {learners.map((profile) => {
                              const selected = profile.id === activeLearner.id;
                              const gradeTag =
                                profile.gradeLevel && profile.gradeLevel > 0
                                  ? isVi
                                    ? `Lớp ${profile.gradeLevel}`
                                    : `G${profile.gradeLevel}`
                                  : isVi
                                    ? `${profile.ageYears}t`
                                    : `${profile.ageYears}y`;
                              return (
                                <button
                                  key={profile.id}
                                  type="button"
                                  onClick={() => setActiveLearnerId(profile.id)}
                                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border text-xs font-semibold transition-colors cursor-pointer ${
                                    selected
                                      ? 'border-accent bg-accent-soft'
                                      : 'border-hairline glass text-muted hover:bg-surface'
                                  }`}
                                >
                                  <span>{profile.nickname}</span>
                                  <span className="text-[11px] opacity-75 tabular-nums">
                                    · {gradeTag}
                                  </span>
                                </button>
                              );
                            })}
                          </div>
                        </div>

                        <div className="flex flex-wrap items-center gap-2.5">
                          <DailyGoalProgressRing
                            dailyUsedMinutes={dailyUsedMinutes}
                            dailyLimitMinutes={dailyLimitMinutes}
                            isVi={isVi}
                            minutesUnit={messages.parent.minutesUnit}
                            onCelebrationClick={() => setGoalCelebrationOpen(true)}
                          />
                          {activeAgeGroup && (
                            <span className="inline-flex items-center gap-1 text-xs font-medium text-muted">
                              <GraduationCap
                                className="w-3.5 h-3.5 text-accent"
                                aria-hidden="true"
                              />
                              <span>
                                {isVi
                                  ? activeAgeGroup.shortLabels.vi
                                  : activeAgeGroup.shortLabels.en}
                              </span>
                            </span>
                          )}
                          <Select
                            size="sm"
                            className="w-auto"
                              aria-label={
                                isVi
                                  ? 'Tùy chọn ngôn ngữ'
                                  : 'Language Preferences'
                              }
                              value={currentInterfaceLocale}
                              onChange={(value) =>
                                handleChangeInterfaceLocale(value)
                              }
                            >
                              {quickInterfaceLocales.map((loc) => (
                                <option
                                  key={loc.locale}
                                  value={loc.locale}
                                  className="glass text-strong"
                                >
                                  {loc.nativeName} ({loc.locale.toUpperCase()})
                                </option>
                              ))}
                            </Select>
                          <button
                            type="button"
                            onClick={() => setStickerBookOpen(true)}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-amber-200 dark:border-amber-800/70 bg-amber-50 dark:bg-amber-950/50 text-xs font-semibold text-amber-900 dark:text-amber-200 hover:bg-amber-100 dark:hover:bg-amber-900/50 cursor-pointer"
                          >
                            <Award
                              className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400"
                              aria-hidden="true"
                            />
                            <span>
                              {isVi ? 'Sổ Sticker' : 'Sticker Book'} (
                              {todayRewards?.unlockedStickerIds.length ?? 1})
                            </span>
                          </button>
                        </div>
                      </section>
                    )}

                    {/* Personalized Hero Section */}
                    {!isFocusStage && (
                      <section className="grid grid-cols-1 lg:grid-cols-12 gap-5 sm:gap-8 items-stretch min-w-0">
                        <div className="lg:col-span-7 min-w-0 flex flex-col justify-center space-y-4 sm:space-y-5">
                          <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs font-medium text-subtle tabular-nums">
                            <span>
                              {messages.hero.learningMeta}:{' '}
                              <strong className="text-strong">
                                {getLocaleName(
                                  activeLearner.preferences.learningLocale
                                )}
                              </strong>
                            </span>
                            <span aria-hidden="true">·</span>
                            <span>
                              {messages.hero.explanationMeta}:{' '}
                              <strong className="text-strong">
                                {getLocaleName(
                                  activeLearner.preferences.explanationLocale
                                )}
                              </strong>
                            </span>
                            <span aria-hidden="true">·</span>
                            <span>
                              {activeAgeGroup
                                ? isVi
                                  ? activeAgeGroup.shortLabels.vi
                                  : activeAgeGroup.shortLabels.en
                                : messages.hero.ageBand}
                            </span>
                            <span aria-hidden="true">·</span>
                            <span>
                              {dailyUsedMinutes}/{dailyLimitMinutes}{' '}
                              {messages.parent.minutesUnit}
                            </span>
                          </div>

                          <h1 className="text-2xl sm:text-4xl lg:text-5xl font-bold tracking-tight text-strong leading-[1.14] [text-wrap:balance] break-words">
                            {messages.hero.greeting}, {activeLearner.nickname}!
                          </h1>

                          <p className="text-base sm:text-lg text-muted leading-relaxed max-w-xl">
                            {activeAgeGroup
                              ? isVi
                                ? activeAgeGroup.descriptions.vi
                                : activeAgeGroup.descriptions.en
                              : messages.hero.subtitle}
                          </p>

                          <div className="flex flex-wrap items-center gap-3 pt-1">
                            <button
                              type="button"
                              onClick={scrollToLessonStage}
                              className="px-5 py-3 min-h-[36px] rounded-xl btn-accent font-semibold transition-colors whitespace-nowrap cursor-pointer"
                            >
                              {messages.hero.continueButton}
                            </button>
                            <button
                              type="button"
                              onClick={() => navigateTab('audiobooks')}
                              className="px-5 py-3 min-h-[36px] rounded-xl border border-hairline glass text-strong font-semibold hover:bg-surface transition-colors whitespace-nowrap cursor-pointer"
                            >
                              {messages.hero.openStoryButton}
                            </button>
                            <PWAInstallButton
                              locale={activeLearner.preferences.interfaceLocale}
                            />
                          </div>
                        </div>

                        <div className="lg:col-span-5">
                          <div className="h-full min-h-[240px] rounded-2xl overflow-hidden surface-card">
                            <AssetImage
                              assetRef={getPackageCoverRef(
                                activePackageId,
                                packages.find((p) => p.id === activePackageId)
                                  ?.topicId
                              )}
                              altOverride={
                                packages.find((p) => p.id === activePackageId)
                                  ?.titles[currentInterfaceLocale] ??
                                'TM-Lingo learning theme illustration'
                              }
                              className="w-full h-full object-cover"
                            />
                          </div>
                        </div>
                      </section>
                    )}

                    {/* Learning Tip of the Day */}
                    {!isFocusStage && (
                      <LearningTipOfTheDay
                        learnerId={activeLearner.id}
                        learnerName={activeLearner.nickname}
                        interfaceLocale={currentInterfaceLocale}
                        reducedMotion={effectiveReducedMotion}
                      />
                    )}

                    {/* Daily Routine Card */}
                    {!isFocusStage && (
                      <section
                        aria-label={
                          isVi
                            ? 'Lộ trình học mỗi ngày'
                            : 'Daily learning routine'
                        }
                        className="surface-card rounded-2xl p-5 flex flex-col md:flex-row md:items-center justify-between gap-4"
                      >
                        <div className="space-y-1">
                          <p className="text-xs font-semibold text-accent inline-flex items-center gap-1.5">
                            <Sparkles
                              className="w-3.5 h-3.5"
                              aria-hidden="true"
                            />
                            <span>
                              {isVi
                                ? `Lộ trình ${activeAgeGroup?.uiProfile.defaultDailyMinutes ?? 10} phút hôm nay`
                                : `Today's ${activeAgeGroup?.uiProfile.defaultDailyMinutes ?? 10}-Minute Routine`}
                            </span>
                          </p>
                          <p className="text-sm text-muted">
                            {isVi
                              ? 'Hoàn thành 1 bài từ vựng đúng độ tuổi và nghe 1 truyện song ngữ để giữ nhịp học đều đặn.'
                              : 'Complete 1 age-matched vocabulary lesson and enjoy 1 story to build a steady daily habit.'}
                          </p>
                        </div>

                        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                          <button
                            type="button"
                            onClick={scrollToLessonStage}
                            className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-xl border text-xs font-semibold cursor-pointer transition-colors ${
                              completedLessonToday
                                ? 'border-emerald-200 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/50 text-emerald-900 dark:text-emerald-200'
                                : 'border-hairline surface-muted text-strong hover:border-accent'
                            }`}
                          >
                            {completedLessonToday ? (
                              <Check
                                className="w-4 h-4 text-emerald-600 dark:text-emerald-400"
                                aria-hidden="true"
                              />
                            ) : (
                              <Layers
                                className="w-4 h-4 text-accent"
                                aria-hidden="true"
                              />
                            )}
                            <span>
                              {isVi
                                ? '1. Học từ vựng'
                                : '1. Vocabulary lesson'}
                            </span>
                          </button>

                          <button
                            type="button"
                            onClick={() => navigateTab('stories')}
                            className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-xl border text-xs font-semibold cursor-pointer transition-colors ${
                              completedStoryToday
                                ? 'border-emerald-200 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/50 text-emerald-900 dark:text-emerald-200'
                                : 'border-hairline surface-muted text-strong hover:border-accent'
                            }`}
                          >
                            {completedStoryToday ? (
                              <Check
                                className="w-4 h-4 text-emerald-600 dark:text-emerald-400"
                                aria-hidden="true"
                              />
                            ) : (
                              <BookOpen
                                className="w-4 h-4 text-accent"
                                aria-hidden="true"
                              />
                            )}
                            <span>
                              {isVi ? '2. Đọc 1 truyện' : '2. Read 1 story'}
                            </span>
                          </button>

                          <button
                            type="button"
                            onClick={() => setWordReviewOpen(true)}
                            className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-xl border text-xs font-semibold cursor-pointer transition-colors ${
                              trickyReviewCount > 0
                                ? 'border-amber-200 dark:border-amber-800/70 bg-amber-50 dark:bg-amber-950/50 text-amber-900 dark:text-amber-200 hover:bg-amber-100 dark:hover:bg-amber-900/50'
                                : masteredReviewCount > 0
                                  ? 'border-emerald-200 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/50 text-emerald-900 dark:text-emerald-200'
                                  : 'border-hairline surface-muted text-strong hover:border-accent'
                            }`}
                          >
                            <Brain
                              className={`w-4 h-4 ${
                                trickyReviewCount > 0
                                  ? 'text-amber-600 dark:text-amber-400'
                                  : masteredReviewCount > 0
                                    ? 'text-emerald-600 dark:text-emerald-400'
                                    : 'text-accent'
                              }`}
                              aria-hidden="true"
                            />
                            <span className="tabular-nums">
                              {trickyReviewCount > 0
                                ? isVi
                                  ? `3. Ôn từ khó (${trickyReviewCount})`
                                  : `3. Review words (${trickyReviewCount})`
                                : isVi
                                  ? '3. Ôn từ khó'
                                  : '3. Word review'}
                            </span>
                          </button>
                        </div>
                      </section>
                    )}

                    {/* Learning Package Shelf (Auto-matched to learner ageBand) */}
                    {!isFocusStage && packages.length > 0 && (
                      <section
                        aria-label={
                          isVi ? 'Chủ đề bài học' : 'Learning topics'
                        }
                        className="space-y-3"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-3">
                          <h2 className="text-sm font-bold text-strong inline-flex items-center gap-2">
                            <Layers
                              className="w-4 h-4 text-accent"
                              aria-hidden="true"
                            />
                            <span>
                              {isVi
                                ? 'Bài học phù hợp lứa tuổi'
                                : 'Age-matched learning topics'}
                            </span>
                          </h2>
                          <div className="flex flex-wrap items-center gap-2">
                            {ageGroups.length > 0 && (
                              <Select
                                value={packageAgeFilter}
                                onChange={(value) =>
                                  setPackageAgeFilter(value)
                                }
                                aria-label={
                                  isVi
                                    ? 'Lọc gói bài học theo nhóm tuổi'
                                    : 'Filter packages by age group'
                                }
                              >
                                <option value="all">
                                  {isVi ? 'Mọi nhóm tuổi' : 'All age groups'} (
                                  {packages.length})
                                </option>
                                {ageGroups.map((g) => (
                                  <option key={g.id} value={g.id}>
                                    {isVi
                                      ? g.shortLabels.vi
                                      : g.shortLabels.en}
                                  </option>
                                ))}
                              </Select>
                            )}
                          </div>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                          {(filteredPackages.length > 0
                            ? filteredPackages
                            : packages
                          ).map((pkg) => {
                            const selected = pkg.id === activePackageId;
                            const pkgTitle =
                              pkg.titles[currentInterfaceLocale] ||
                              pkg.titles.en ||
                              Object.values(pkg.titles)[0] ||
                              pkg.id;
                            const pkgSummary =
                              pkg.summaries[currentInterfaceLocale] ||
                              pkg.summaries.vi ||
                              Object.values(pkg.summaries)[0] ||
                              '';
                            return (
                              <button
                                key={pkg.id}
                                type="button"
                                onClick={() => setActivePackageId(pkg.id)}
                                aria-pressed={selected}
                                className={`group text-left rounded-2xl border p-3 flex items-center gap-3.5 transition-colors cursor-pointer ${
                                  selected
                                    ? 'border-accent bg-accent-soft'
                                    : 'border-hairline glass hover:border-accent'
                                }`}
                              >
                                <div className="w-20 h-16 rounded-xl overflow-hidden border border-hairline surface-muted shrink-0">
                                  <AssetImage
                                    assetRef={getPackageCoverRef(
                                      pkg.id,
                                      pkg.topicId
                                    )}
                                    altOverride={pkgTitle}
                                    className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform"
                                  />
                                </div>
                                <div className="min-w-0 flex-1 space-y-0.5">
                                  <div className="flex items-center justify-between gap-2">
                                    <p className="text-sm font-bold text-strong truncate">
                                      {pkgTitle}
                                    </p>
                                    {selected && (
                                      <Check
                                        className="w-4 h-4 text-accent shrink-0"
                                        aria-hidden="true"
                                      />
                                    )}
                                  </div>
                                  <p className="text-xs text-subtle line-clamp-2">
                                    {pkgSummary}
                                  </p>
                                  <p className="text-[11px] font-medium text-subtle tabular-nums pt-0.5">
                                    {pkg.conceptCount}{' '}
                                    {isVi ? 'từ vựng' : 'words'} ·{' '}
                                    {pkg.ageBand.join(', ')}
                                  </p>
                                </div>
                              </button>
                            );
                          })}
                        </div>
                      </section>
                    )}

                    <div id="lesson-stage" className="scroll-mt-24">
                      <LessonPlayer
                        learner={activeLearner}
                        activeAgeGroup={activeAgeGroup}
                        packages={packages}
                        activePackageId={activePackageId}
                        onSelectPackage={setActivePackageId}
                        mode={experienceMode}
                        messages={messages}
                        focusMode={kidFocusMode}
                        onToggleFocusMode={() => setKidFocusMode((v) => !v)}
                        onOpenStickerBook={() => setStickerBookOpen(true)}
                        onModeChange={setExperienceMode}
                        onOpenStory={() => navigateTab('stories')}
                        onOpenGames={() => navigateTab('games')}
                        accountUid={verifiedFirebaseUid}
                        onProgressUpdated={() =>
                          void refreshProgress(activeLearner.id)
                        }
                      />
                    </div>

                    {!kidFocusMode && isLearnerEligibleForPhonics(activeLearner) && (
                      <PhonicsTracingStudio
                        learner={activeLearner}
                        onActivityCompleted={() => setGoalStreakVersion((v) => v + 1)}
                      />
                    )}

                    {!kidFocusMode && isLearnerEligibleForRoleplay(activeLearner) && (
                      <div className="space-y-4">
                        {isLearnerEligibleForWritingCoach(activeLearner) && (
                          <div
                            role="tablist"
                            aria-label={
                              isVi
                                ? 'Chọn phòng luyện kỹ năng AI'
                                : 'Choose AI skill studio'
                            }
                            className="inline-flex items-center p-1 rounded-xl border border-hairline surface-muted-strong gap-1"
                          >
                            <button
                              type="button"
                              role="tab"
                              aria-selected={practiceStudioTab === 'roleplay'}
                              onClick={() => setPracticeStudioTab('roleplay')}
                              className={`px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                                practiceStudioTab === 'roleplay'
                                  ? 'surface-base text-strong shadow-soft'
                                  : 'text-muted hover:text-strong'
                              }`}
                            >
                              {isVi ? 'Hội thoại AI Roleplay' : 'AI Roleplay Studio'}
                            </button>
                            <button
                              type="button"
                              role="tab"
                              aria-selected={practiceStudioTab === 'writing'}
                              onClick={() => setPracticeStudioTab('writing')}
                              className={`px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                                practiceStudioTab === 'writing'
                                  ? 'surface-base text-strong shadow-soft'
                                  : 'text-muted hover:text-strong'
                              }`}
                            >
                              {isVi ? 'Luyện viết AI Coach' : 'AI Writing Coach'}
                            </button>
                          </div>
                        )}

                        {!isLearnerEligibleForWritingCoach(activeLearner) ||
                        practiceStudioTab === 'roleplay' ? (
                          <AiRoleplayPractice
                            learner={activeLearner}
                            onWordSaved={() => setGoalStreakVersion((v) => v + 1)}
                          />
                        ) : (
                          <AiWritingCoach
                            learner={activeLearner}
                            onWordSaved={() => setGoalStreakVersion((v) => v + 1)}
                          />
                        )}
                      </div>
                    )}
                  </>
                )}

                {activeTab === 'games' && (
                  <GamesHubView
                    learner={activeLearner}
                    packages={packages}
                    activePackageId={activePackageId}
                    onSelectPackage={setActivePackageId}
                    messages={messages}
                    onOpenStickerBook={() => setStickerBookOpen(true)}
                    initialDeckMode={preferredGameDeck}
                    onDeckModeConsumed={() => setPreferredGameDeck('package')}
                  />
                )}

                {activeTab === 'stories' && (
                  <StoryReader
                    learner={activeLearner}
                    ageGroups={ageGroups}
                    languages={languages}
                    messages={messages}
                    sectionMode="stories"
                    storyUsedMinutes={storyDailyUsedMinutes}
                    storyLimitMinutes={storyDailyLimitMinutes}
                    accountUid={verifiedFirebaseUid}
                    onSwitchSection={(nextTab) => navigateTab(nextTab)}
                    onOpenPackage={openPackageFromStory}
                  />
                )}

                {activeTab === 'audiobooks' && (
                  <StoryReader
                    learner={activeLearner}
                    ageGroups={ageGroups}
                    languages={languages}
                    messages={messages}
                    sectionMode="audiobooks"
                    accountUid={verifiedFirebaseUid}
                    onSwitchSection={(nextTab) => navigateTab(nextTab)}
                    onOpenPackage={openPackageFromStory}
                  />
                )}
              </>
            )}

            {activeTab === 'parents' &&
              (isStudentAccount && parentUser ? (
                <StudentSelfHub
                  authUser={parentUser}
                  authBusy={parentAuthBusy}
                  onSignOut={handleParentSignOut}
                  studentProfile={activeLearner}
                  ageGroups={ageGroups}
                  languages={languages}
                  progressRecords={progressRecords}
                  messages={messages}
                  onUpdateLearnerProfile={handleUpdateLearnerProfile}
                  onUpdatePreferences={handleUpdatePreferences}
                  onOpenWordReview={() => setWordReviewOpen(true)}
                />
              ) : (
                <ParentPanel
                  authUser={parentUser}
                  authBusy={parentAuthBusy}
                  authError={parentAuthError}
                  authNotice={parentAuthNotice}
                  onSignInGoogle={handleParentSignInGoogle}
                  onSignInEmail={handleParentSignInEmail}
                  onSignUpEmail={handleParentSignUpEmail}
                  onSignOut={handleParentSignOut}
                  learners={learners}
                  activeLearner={activeLearner}
                  ageGroups={ageGroups}
                  languages={languages}
                  packages={packages}
                  progressRecords={progressRecords}
                  messages={messages}
                  onSelectLearner={setActiveLearnerId}
                  onCreateLearner={handleCreateLearner}
                  onUpdateLearnerProfile={handleUpdateLearnerProfile}
                  onDeleteLearner={handleDeleteLearner}
                  onUpdatePreferences={handleUpdatePreferences}
                  onFamilyDataChanged={loadBootstrapData}
                  onOpenWordReview={() => setWordReviewOpen(true)}
                />
              ))}
          </>
        )}
          </motion.div>
        </AnimatePresence>
      </main>

      {!isFocusStage && (
        <footer className="border-t border-hairline surface-base mt-14 transition-colors">
          <div className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8 py-6 flex flex-wrap items-center justify-between gap-4 text-xs text-subtle">
            <span className="inline-flex items-center gap-2">
              <BrandLogo size="sm" showWordmark={false} />
              <span>
                {isVi
                  ? 'TM-Lingo · Nền tảng học đa ngôn ngữ theo lộ trình (Mầm non – Lớp 12)'
                  : 'TM-Lingo · Multilingual Learning Platform (Pre-K – Grade 12)'}
              </span>
            </span>
            <div className="flex flex-wrap items-center gap-4">
              <Link
                href="/privacy"
                className="font-medium text-muted hover:text-accent transition-colors"
              >
                {messages.footer.privacyPolicy}
              </Link>
              <Link
                href="/terms"
                className="font-medium text-muted hover:text-accent transition-colors"
              >
                {messages.footer.termsOfService}
              </Link>
              <button
                type="button"
                onClick={() => setSettingsOpen(true)}
                className="font-medium text-muted hover:text-accent transition-colors cursor-pointer"
              >
                {isVi ? 'Cài đặt giao diện' : 'Appearance & Language'}
              </button>
            </div>
          </div>
        </footer>
      )}
      </div>

      {/* Thumb-friendly Mobile & Tablet Bottom Navigation — Flex-pinned at bottom of fixed viewport shell so it never scrolls out of view */}
      {hasAuthenticatedWorkspace && !isFocusStage && (
        <nav
          aria-label={isVi ? 'Điều hướng di động' : 'Mobile navigation'}
          className="glass-nav safe-bottom-inset lg:hidden shrink-0 w-full z-40 min-h-[58px] pt-1 px-1 sm:px-3"
        >
          <div
            className="max-w-[720px] mx-auto w-full grid"
            style={{
              gridTemplateColumns: `repeat(${navItems.length}, minmax(0, 1fr))`,
            }}
          >
            {navItems.map(([tabKey, label]) => {
              const isActive = activeTab === tabKey;
              const Icon =
                tabKey === 'home'
                  ? Home
                  : tabKey === 'learn'
                    ? Layers
                    : tabKey === 'games'
                      ? Gamepad2
                      : tabKey === 'stories'
                        ? BookOpen
                        : tabKey === 'audiobooks'
                          ? Headphones
                          : isStudentAccount
                            ? GraduationCap
                            : Users;
              return (
                <button
                  key={tabKey}
                  type="button"
                  aria-current={isActive ? 'page' : undefined}
                  onClick={() => navigateTab(tabKey)}
                  className={`relative flex flex-col items-center justify-center gap-0.5 min-h-[48px] min-w-0 rounded-xl text-[10px] sm:text-[11px] leading-tight font-semibold transition-colors cursor-pointer ${
                    isActive ? 'text-accent' : 'text-subtle'
                  }`}
                >
                  {isActive && (
                    <span
                      aria-hidden="true"
                      className="absolute top-0.5 w-6 h-0.5 rounded-full bg-current"
                    />
                  )}
                  <Icon
                    className={`w-[18px] h-[18px] sm:w-5 sm:h-5 shrink-0 ${isActive ? 'stroke-[2.3]' : ''}`}
                    aria-hidden="true"
                  />
                  <span className="truncate max-w-full px-0.5">{label}</span>
                </button>
              );
            })}
          </div>
        </nav>
      )}

      {/* Consumer Settings Slideover */}
      {settingsOpen && (
        <SettingsSlideover
          open={settingsOpen}
          onClose={() => setSettingsOpen(false)}
          interfaceLocale={currentInterfaceLocale}
          uiLocales={uiLocales}
          appearance={appearance}
          onChangeThemeMode={handleChangeThemeMode}
          onChangeAccentColor={handleChangeAccentColor}
          onChangeReducedMotion={handleChangeReducedMotion}
          onChangeInterfaceLocale={handleChangeInterfaceLocale}
          parentUser={parentUser}
          onOpenAuth={(mode) => openAuthModal(mode)}
          onSignOut={() => void handleParentSignOut()}
          onOpenOfflineManager={() => {
            setSettingsOpen(false);
            setOfflinePacksOpen(true);
          }}
        />
      )}

      {/* Offline Packs & Cache Storage Manager Modal */}
      {offlinePacksOpen && (
        <OfflinePacksModal
          open={offlinePacksOpen}
          onClose={() => setOfflinePacksOpen(false)}
          interfaceLocale={currentInterfaceLocale}
          learningLocale={activeLearner?.preferences.learningLocale || 'en'}
          explanationLocale={
            activeLearner?.preferences.explanationLocale ||
            currentInterfaceLocale ||
            'vi'
          }
          narrationLocale={
            activeLearner?.preferences.narrationLocale ||
            activeLearner?.preferences.learningLocale ||
            'en'
          }
          packages={packages}
          messages={messages}
        />
      )}

      {/* Account Sign Up / Sign In Modal */}
      {authModalOpen && (
        <AccountAuthModal
          open={authModalOpen}
          initialMode={authModalMode}
          interfaceLocale={currentInterfaceLocale}
          busy={parentAuthBusy}
          error={parentAuthError}
          notice={parentAuthNotice}
          onClose={() => setAuthModalOpen(false)}
          onSignInGoogle={handleParentSignInGoogle}
          onSignInEmail={handleParentSignInEmail}
          onSignUpEmail={handleParentSignUpEmail}
        />
      )}

      {/* Daily 100% Learning Goal Celebration Overlay */}
      {goalCelebrationOpen && activeLearner && (
        <DailyGoalCelebrationOverlay
          open={goalCelebrationOpen}
          learnerName={activeLearner.nickname}
          dailyUsedMinutes={dailyUsedMinutes}
          dailyLimitMinutes={dailyLimitMinutes}
          stickerCount={todayRewards?.unlockedStickerIds.length ?? 1}
          streakDays={Math.max(1, goalStreakSummary?.currentStreak ?? 1)}
          longestStreakDays={Math.max(1, goalStreakSummary?.longestStreak ?? 1)}
          streakLast7Days={goalStreakSummary?.last7Days ?? []}
          nextStreakMilestone={goalStreakSummary?.nextMilestone ?? 3}
          isVi={isVi}
          minutesUnit={messages.parent.minutesUnit}
          reducedMotion={effectiveReducedMotion}
          onClose={() => setGoalCelebrationOpen(false)}
          onOpenStickerBook={() => setStickerBookOpen(true)}
          onExtendFiveMinutes={() => setExtraMinutesGranted((m) => m + 5)}
        />
      )}

      {/* Sticker Book Modal */}
      {stickerBookOpen && activeLearner && (
        <StickerBookModal
          learnerId={activeLearner.id}
          learnerName={activeLearner.nickname}
          isVi={isVi}
          onClose={() => setStickerBookOpen(false)}
        />
      )}

      {/* Smart Tricky-Words Review Modal */}
      {wordReviewOpen && activeLearner && (
        <SmartWordReviewModal
          open={wordReviewOpen}
          learnerId={activeLearner.id}
          learnerName={activeLearner.nickname}
          defaultLearningLocale={activeLearner.preferences.learningLocale}
          audioSpeed={activeLearner.preferences.audioSpeed}
          isVi={isVi}
          reducedMotion={effectiveReducedMotion}
          availablePackages={packages.map((pkg) => ({
            id: pkg.id,
            title:
              pkg.titles[currentInterfaceLocale] ||
              pkg.titles[activeLearner.preferences.learningLocale] ||
              pkg.titles.en ||
              pkg.id,
            conceptCount: pkg.conceptCount,
          }))}
          onImportPackageWords={(packageId) =>
            importPackageWordsForLearner({
              learner: activeLearner,
              packageId,
              packages,
              interfaceLocale: currentInterfaceLocale,
            })
          }
          onClose={() => setWordReviewOpen(false)}
          onReviewChanged={() => setGoalStreakVersion((v) => v + 1)}
          onPlayTrickyWordsGame={() => {
            setWordReviewOpen(false);
            setPreferredGameDeck('tricky');
            navigateTab('games');
          }}
        />
      )}

      {/* Parental Gate Modal */}
      {parentGateOpen && (
        <ParentalGateModal
          isVi={isVi}
          onUnlocked={() => {
            setParentGateUnlockedSession(true);
            setParentGateOpen(false);
            setActiveTab('parents');
          }}
          onCancel={() => setParentGateOpen(false)}
        />
      )}

      <OfflineIndicator
        locale={currentInterfaceLocale}
        lastSyncedCount={lastSyncedCount}
      />

      <AnimatePresence>
        {showInitialSplash && (
          <AppLoadingScreen
            key="pwa-splash"
            variant="splash"
            phase="workspace"
            locale={currentInterfaceLocale}
          />
        )}
      </AnimatePresence>
    </div>
  );
}

export default App;
