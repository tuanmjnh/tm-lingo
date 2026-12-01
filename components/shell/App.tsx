'use client';

import { useCallback, useEffect, useState } from 'react';
import dynamic from 'next/dynamic';
import { usePathname, useRouter } from 'next/navigation';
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
  DeleteMode,
  ExperienceMode,
  LearnerPreferences,
  LearnerProfile,
  LearningPackageSummary,
  LessonProgressRecord,
  LocaleConfig,
  MediaAssetRecord,
} from '@/packages/contracts/types';
import {
  reloadParentAuthUser,
  resendParentVerificationEmail,
  signInParentWithEmail,
  signInParentWithGoogle,
  signOutParent,
  signUpParentWithEmail,
  subscribeParentAuth,
} from '@/lib/firebaseAuth';
import { apiClient } from '@/lib/apiClient';
import {
  createFirestoreLearner,
  ensureParentAccount,
  getAccountDoc,
  listFirestoreLearners,
  saveFirestoreLearnerRewards,
  saveFirestoreProgress,
  saveFirestoreStoryPosition,
  subscribeLearnerRewards,
  subscribeLearners,
  subscribeProgress,
  syncStudentObserverSnapshots,
  updateFirestoreLearnerPreferences,
  updateFirestoreLearnerProfile,
  updateFirestoreParentalGate,
  upsertAccountDoc,
} from '@/lib/firestoreService';
import { enqueueOfflineMutation, flushOfflineQueue } from '@/lib/offlineQueue';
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
import { getAdminPath, type AdminSection } from '@/lib/adminRoutes';

// Lightweight helper kept local so AiRoleplayPractice stays code-split
function isLearnerEligibleForRoleplay(learner: LearnerProfile): boolean {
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
const AdminWorkspace = dynamic(
  () =>
    import('@/components/admin/AdminWorkspace').then((m) => m.AdminWorkspace),
  { loading: () => <ModuleLoadingFallback variant="workspace" /> }
);
const AdminLoginView = dynamic(
  () =>
    import('@/components/admin/AdminLoginView').then((m) => m.AdminLoginView),
  { loading: () => <ModuleLoadingFallback variant="panel" /> }
);
const AdminNotificationBell = dynamic(
  () =>
    import('@/components/admin/AdminNotificationBell').then(
      (m) => m.AdminNotificationBell
    ),
  { ssr: false }
);

// Heavy overlays & modals (loaded only when opened)
const AdminSettingsSlideover = dynamic(
  () =>
    import('@/components/admin/AdminSettingsSlideover').then(
      (m) => m.AdminSettingsSlideover
    ),
  { ssr: false }
);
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
  | 'parents'
  | 'admin';

interface AppProps {
  initialTab?: AppTab;
}

export function App({ initialTab = 'home' }: AppProps) {
  const router = useRouter();
  const pathname = usePathname();
  const [activeTab, setActiveTab] = useState<AppTab>(initialTab);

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

    const pathSegment = (pathname || (typeof window !== 'undefined' ? window.location.pathname : ''))
      .replace(/^\/+/, '')
      .split('/')[0];

    if (initialTab === 'admin' || pathSegment === 'admin') {
      setActiveTab('admin');
      return;
    }
    if (
      pathSegment === 'home' ||
      pathSegment === 'learn' ||
      pathSegment === 'games' ||
      pathSegment === 'stories' ||
      pathSegment === 'audiobooks' ||
      pathSegment === 'parents'
    ) {
      setActiveTab(pathSegment as AppTab);
      return;
    }
    const param = typeof window !== 'undefined'
      ? new URLSearchParams(window.location.search).get('tab')
      : null;
    if (
      param === 'home' ||
      param === 'learn' ||
      param === 'games' ||
      param === 'stories' ||
      param === 'audiobooks' ||
      param === 'parents' ||
      param === 'admin'
    ) {
      setActiveTab(param as AppTab);
    }
  }, [initialTab, pathname]);

  // SPA browser navigation (Back / Forward button handling)
  useEffect(() => {
    const handlePopState = () => {
      const pathSegment = window.location.pathname.replace(/^\/+/, '').split('/')[0];
      if (pathSegment === 'admin') {
        setActiveTab('admin');
      } else if (
        pathSegment === 'home' ||
        pathSegment === 'learn' ||
        pathSegment === 'games' ||
        pathSegment === 'stories' ||
        pathSegment === 'audiobooks' ||
        pathSegment === 'parents'
      ) {
        setActiveTab(pathSegment as AppTab);
      } else {
        const param = new URLSearchParams(window.location.search).get('tab');
        if (
          param === 'home' ||
          param === 'learn' ||
          param === 'games' ||
          param === 'stories' ||
          param === 'audiobooks' ||
          param === 'parents' ||
          param === 'admin'
        ) {
          setActiveTab(param as AppTab);
        } else {
          setActiveTab('home');
        }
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

  // Dual Auth Track 2: Staff Session
  const [staffUser, setStaffUser] = useState<AuthUserProfile | null>(null);
  const [staffChecking, setStaffChecking] = useState(true);
  const [iamMode, setIamMode] = useState<'tm-hub' | 'local-dev'>('local-dev');
  const [databaseMode, setDatabaseMode] = useState<
    'mongodb' | 'in-memory' | undefined
  >(undefined);
  const [staffBusy, setStaffBusy] = useState(false);
  const [staffError, setStaffError] = useState<string | null>(null);

  const navigateAdminSection = useCallback((section: AdminSection) => {
    const targetPath = getAdminPath(section);
    if (typeof window !== 'undefined') {
      if (window.location.pathname !== targetPath) {
        window.history.pushState({}, '', targetPath);
      }
      window.dispatchEvent(new PopStateEvent('popstate'));
    }
  }, []);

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
  const [mediaAssets, setMediaAssets] = useState<MediaAssetRecord[]>([]);
  const [storageSummary, setStorageSummary] = useState<{
    bucket: string;
    provider: string;
  }>({ bucket: 'local-public', provider: 'local-public' });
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

  // PWA initial splash timing (prevents flash, caps max wait at 2.4s)
  useEffect(() => {
    const minTimer = window.setTimeout(() => setMinSplashElapsed(true), 420);
    const maxTimer = window.setTimeout(() => setSplashForceDismissed(true), 2400);
    return () => {
      window.clearTimeout(minTimer);
      window.clearTimeout(maxTimer);
    };
  }, []);

  // Subscribe to Consumer Auth (Firebase)
  useEffect(() => {
    let mounted = true;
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

  // Check Staff session on mount
  useEffect(() => {
    let mounted = true;
    apiClient
      .getHealth()
      .then((health) => {
        if (mounted) {
          setIamMode(health.iamMode);
          setDatabaseMode(health.databaseMode);
          setStorageSummary({
            bucket: health.storageBucket,
            provider: health.storageProvider,
          });
        }
      })
      .catch(() => undefined);

    apiClient
      .getStaffMe()
      .then((res) => {
        if (mounted) {
          setStaffUser(res.user);
          setIamMode(res.iamMode);
        }
      })
      .catch(() => {
        if (mounted) setStaffUser(null);
      })
      .finally(() => {
        if (mounted) setStaffChecking(false);
      });

    return () => {
      mounted = false;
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

  const loadPublishedPackages = useCallback(async () => {
    try {
      const res = await apiClient.getPackages();
      setPackages(res.packages);
      if (res.packages.length > 0) {
        setActivePackageId((prev) =>
          res.packages.some((p) => p.id === prev) ? prev : res.packages[0].id
        );
      }
    } catch {
      // non-blocking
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

  const loadLanguages = useCallback(async () => {
    try {
      const res = await apiClient.getLanguages();
      setLanguages(res.languages);
    } catch {
      // non-blocking
    }
  }, []);

  const loadAgeGroups = useCallback(async () => {
    try {
      const res = await apiClient.getAgeGroups();
      setAgeGroups(res.ageGroups);
    } catch {
      // non-blocking
    }
  }, []);

  const loadAdminMedia = useCallback(async () => {
    if (!staffUser) {
      setMediaAssets([]);
      return;
    }
    try {
      const res = await apiClient.listMedia({ includeArchived: true });
      setMediaAssets(res.assets);
      setStorageSummary({ bucket: res.bucket, provider: res.provider });
    } catch {
      setMediaAssets([]);
    }
  }, [staffUser]);

  useEffect(() => {
    void loadAdminMedia();
  }, [loadAdminMedia]);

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
            ).catch(() =>
              enqueueOfflineMutation({
                kind: 'learner_rewards',
                learnerId: activeLearnerId,
                payload: local,
              })
            );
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
          ).catch(() =>
            enqueueOfflineMutation({
              kind: 'learner_rewards',
              learnerId: activeLearnerId,
              payload: merged,
            })
          );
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
        ).catch(() =>
          enqueueOfflineMutation({
            kind: 'learner_rewards',
            learnerId,
            payload: state,
          })
        );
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
      await signInParentWithGoogle();
    } catch (err) {
      setParentAuthError(
        err instanceof Error ? err.message : 'Google sign-in failed'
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
      setParentAuthError(err instanceof Error ? err.message : 'Sign-in failed');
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
      setParentAuthError(err instanceof Error ? err.message : 'Sign-up failed');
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

  // ---------- Staff Auth Handlers ----------
  const handleStaffLogin = async (identifier: string, password: string) => {
    setStaffBusy(true);
    setStaffError(null);
    try {
      const res = await apiClient.staffLogin(identifier, password);
      setStaffUser(res.user);
      setIamMode(res.iamMode);
    } catch (err) {
      setStaffError(
        err instanceof Error ? err.message : 'Staff sign-in failed'
      );
    } finally {
      setStaffBusy(false);
    }
  };

  const handleStaffSignOut = async () => {
    setStaffBusy(true);
    try {
      await apiClient.staffLogout();
      setStaffUser(null);
      setMediaAssets([]);
      setActiveTab('home');
      if (typeof window !== 'undefined' && window.location.pathname !== '/') {
        window.history.pushState(null, '', '/');
      }
    } finally {
      setStaffBusy(false);
    }
  };

  // ---------- Learner & Media Handlers (Cloud-Persisted in Firestore) ----------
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

  const handleUploadMedia = async (payload: {
    file: File;
    title: string;
    locale: string;
  }) => {
    const res = await apiClient.uploadMedia(payload);
    setMediaAssets((prev) => [res.asset, ...prev]);
  };

  const handleDeleteMedia = async (assetId: string, mode: DeleteMode) => {
    await apiClient.deleteMedia(assetId, mode);
    await loadAdminMedia();
  };

  const handleRestoreMedia = async (assetId: string) => {
    await apiClient.restoreMedia(assetId);
    await loadAdminMedia();
  };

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

  const leaveAdminToHome = () => {
    setKidFocusMode(false);
    setActiveTab('home');
    if (typeof window !== 'undefined' && window.location.pathname !== '/') {
      window.history.pushState(null, '', '/');
    }
  };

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
    if (typeof window !== 'undefined') {
      const targetPath = tab === 'home' ? '/' : `/${tab}`;
      if (window.location.pathname !== targetPath) {
        window.history.pushState(null, '', targetPath);
      }
    }
  };

  const getPackageCoverRef = (pkgId: string, topicId?: string): string => {
    if (pkgId === 'lp-farm-a1' || topicId?.includes('farm')) {
      return 'img-story-sunny-farm';
    }
    if (pkgId === 'lp-fruits-a1' || topicId?.includes('fruit')) {
      return 'img-story-fruit-market';
    }
    if (pkgId.includes('primary') || pkgId.includes('6-8')) {
      return 'img-story-sunny-farm';
    }
    if (pkgId.includes('science') || pkgId.includes('9-11')) {
      return 'img-story-fruit-market';
    }
    return 'img-apple';
  };

  const openPackageFromStory = (packageId?: string) => {
    if (packageId && packages.some((p) => p.id === packageId)) {
      setActivePackageId(packageId);
    }
    scrollToLessonStage();
  };

  const signedInActorId = parentUser?.id ?? staffUser?.id ?? null;
  const isVi = currentInterfaceLocale === 'vi';
  const hasAuthenticatedWorkspace = Boolean(parentUser && activeLearner);
  const isGuestLanding = !parentUser && activeTab !== 'admin';
  const isOnboarding = Boolean(parentUser && !activeLearner && activeTab !== 'admin');

  const activeAgeGroup = activeLearner
    ? (ageGroups.find((g) => g.id === activeLearner.ageBand) ??
      ageGroups.find(
        (g) =>
          activeLearner.ageYears >= g.minAge &&
          activeLearner.ageYears <= g.maxAge
      ))
    : undefined;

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
      className={`min-h-screen flex flex-col text-[var(--app-fg)] transition-colors ${
        hasAuthenticatedWorkspace && !isFocusStage
          ? 'pb-[calc(4.5rem+env(safe-area-inset-bottom))] md:pb-0'
          : ''
      } ${effectiveReducedMotion ? 'reduced-motion' : ''}`}
    >
      {/* Top Bar — 3-Zone Contract: Brand Wordmark | 5 Single-line Nav Links | Primary CTA + Notification + Settings */}
      {!isFocusStage && (
        <header className="glass-header sticky top-0 z-20 transition-colors">
          <div className="max-w-[1200px] mx-auto px-3.5 sm:px-6 lg:px-8 h-14 md:h-16 flex items-center justify-between gap-3 sm:gap-6">
            <button
              type="button"
              onClick={leaveAdminToHome}
              aria-label="TM-Lingo"
              className="inline-flex items-center shrink-0 cursor-pointer hover:opacity-90 transition-opacity"
            >
              <BrandLogo size="md" />
            </button>

            {/* Zone 2: Navigation */}
            {hasAuthenticatedWorkspace ? (
              <nav
                aria-label="Primary navigation"
                className="hidden md:flex items-center gap-6 text-sm font-medium text-muted"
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
            ) : activeTab === 'admin' ? (
              <div className="hidden md:flex items-center gap-2 text-xs font-medium text-muted">
                <span className="inline-flex items-center rounded-md border border-hairline surface-muted px-2 py-0.5 text-[11px] font-medium text-strong">
                  {isVi ? 'Cổng quản trị' : 'Admin Console'}
                </span>
              </div>
            ) : (
              <div className="hidden md:block text-xs font-medium text-subtle">
                {isOnboarding
                  ? isVi
                    ? 'Thiết lập hồ sơ học viên đầu tiên'
                    : 'Set up your first learner profile'
                  : ''}
              </div>
            )}

            {/* Zone 3: Right Actions — Distinct Admin vs Consumer Notification & Settings Slideovers */}
            <div className="flex items-center gap-2 shrink-0">
              {activeTab === 'admin' ? (
                <>
                  <Button
                    variant="ghost"
                    size="md"
                    onClick={leaveAdminToHome}
                    className="hidden sm:inline-flex"
                  >
                    {isVi ? 'Về ứng dụng' : 'Learner App'}
                  </Button>
                  {staffUser && (
                    <AdminNotificationBell
                      uiLocale={currentInterfaceLocale}
                      staffUser={staffUser}
                      onNavigateSection={navigateAdminSection}
                    />
                  )}
                  <Button
                    variant="secondary"
                    size="square"
                    onClick={() => setSettingsOpen(true)}
                    aria-label={
                      isVi
                        ? 'Mở cài đặt trang quản trị'
                        : 'Open admin console preferences'
                    }
                    title={isVi ? 'Cài đặt quản trị' : 'Admin preferences'}
                    className="shrink-0"
                  >
                    <Settings className="w-[18px] h-[18px]" aria-hidden="true" />
                  </Button>
                </>
              ) : (
                <>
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
                    <Settings className="w-[18px] h-[18px]" aria-hidden="true" />
                  </Button>
                </>
              )}
            </div>
          </div>
        </header>
      )}

      <main className="flex-1 max-w-[1200px] w-full min-w-0 mx-auto px-3.5 sm:px-6 lg:px-8 py-5 sm:py-8 md:py-10 space-y-6 sm:space-y-8 md:space-y-10">
        <AnimatePresence mode="wait" initial={false}>
          <motion.div
            key={activeTab}
            initial={effectiveReducedMotion ? false : { opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={effectiveReducedMotion ? undefined : { opacity: 0, y: -6 }}
            transition={
              effectiveReducedMotion
                ? { duration: 0 }
                : { duration: 0.24, ease: [0.22, 1, 0.36, 1] }
            }
            className="space-y-6 sm:space-y-8 md:space-y-10"
          >
        {activeTab === 'admin' ? (
          staffUser ? (
            <AdminWorkspace
              staffUser={staffUser}
              iamMode={iamMode}
              interfaceLocale={currentInterfaceLocale}
              activeLearningLocale={
                activeLearner?.preferences.learningLocale ?? 'en'
              }
              languages={languages}
              ageGroups={ageGroups}
              mediaAssets={mediaAssets}
              storageSummary={storageSummary}
              messages={messages}
              onUploadMedia={handleUploadMedia}
              onDeleteMedia={handleDeleteMedia}
              onRestoreMedia={handleRestoreMedia}
              onReloadMedia={loadAdminMedia}
              onStaffSignOut={handleStaffSignOut}
              onContentPublished={() => void loadPublishedPackages()}
              onLanguagesUpdated={() => void loadLanguages()}
              onAgeGroupsUpdated={() => void loadAgeGroups()}
            />
          ) : staffChecking ? (
            <AppLoadingScreen
              variant="page"
              locale={currentInterfaceLocale}
              subtitle={
                isVi
                  ? 'Đang khôi phục phiên quản trị...'
                  : 'Restoring admin session...'
              }
            />
          ) : (
            <AdminLoginView
              staffBusy={staffBusy}
              staffError={staffError}
              iamMode={iamMode}
              interfaceLocale={currentInterfaceLocale}
              onStaffLogin={handleStaffLogin}
              onBackToLearn={leaveAdminToHome}
            />
          )
        ) : !parentUser ? (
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
            {activeTab === 'home' && parentUser && (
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
              />
            )}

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
                      <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
                        <div className="lg:col-span-7 flex flex-col justify-center space-y-5">
                          <div className="flex flex-wrap items-center gap-2 text-xs font-medium text-subtle tabular-nums">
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

                          <h1 className="text-4xl sm:text-5xl font-bold tracking-tight text-strong leading-[1.12] [text-wrap:balance]">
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

                    {!kidFocusMode && isLearnerEligibleForRoleplay(activeLearner) && (
                      <AiRoleplayPractice
                        learner={activeLearner}
                        onWordSaved={() => setGoalStreakVersion((v) => v + 1)}
                      />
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
                  progressRecords={progressRecords}
                  messages={messages}
                  onSelectLearner={setActiveLearnerId}
                  onCreateLearner={handleCreateLearner}
                  onUpdateLearnerProfile={handleUpdateLearnerProfile}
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

      {/* Thumb-friendly Mobile Bottom Navigation (Authenticated Workspace Only) */}
      {hasAuthenticatedWorkspace && !isFocusStage && (
        <nav
          aria-label={isVi ? 'Điều hướng di động' : 'Mobile navigation'}
          className="glass-nav md:hidden fixed bottom-0 inset-x-0 z-30 min-h-[60px] pt-1 pb-[max(0.35rem,env(safe-area-inset-bottom))] px-1.5 grid"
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
                className={`relative flex flex-col items-center justify-center gap-0.5 min-h-[48px] rounded-xl text-[11px] font-semibold transition-colors cursor-pointer ${
                  isActive
                    ? 'text-accent'
                    : 'text-subtle'
                }`}
              >
                {isActive && (
                  <span
                    aria-hidden="true"
                    className="absolute top-0.5 w-6 h-0.5 rounded-full bg-current"
                  />
                )}
                <Icon
                  className={`w-5 h-5 ${isActive ? 'stroke-[2.3]' : ''}`}
                  aria-hidden="true"
                />
                <span className="truncate max-w-full px-1">{label}</span>
              </button>
            );
          })}
        </nav>
      )}

      {/* Settings Slideover — Distinct Admin Console vs Consumer Learner App */}
      {settingsOpen &&
        (activeTab === 'admin' ? (
          <AdminSettingsSlideover
            open={settingsOpen}
            onClose={() => setSettingsOpen(false)}
            interfaceLocale={currentInterfaceLocale}
            appearance={appearance}
            onChangeThemeMode={handleChangeThemeMode}
            onChangeAccentColor={handleChangeAccentColor}
            onChangeReducedMotion={handleChangeReducedMotion}
            onChangeInterfaceLocale={handleChangeInterfaceLocale}
            staffUser={staffUser}
            staffIamMode={iamMode}
            databaseMode={databaseMode}
            storageProvider={storageSummary.provider}
            storageBucket={storageSummary.bucket}
            onNavigateSection={navigateAdminSection}
            onExitAdmin={leaveAdminToHome}
            onStaffSignOut={handleStaffSignOut}
          />
        ) : (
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
        ))}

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
