import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import type {
  AgeGroupConfig,
  LearnerProfile,
  LearningPackageSummary,
  LocaleConfig,
} from '@/packages/contracts/types';
import {
  DEFAULT_UI_PROFILE,
  LEARNING_GOAL_IDS,
  computeGoalCatalogWithAvailability,
  normalizeLearnerGoalPreferences,
  normalizeLearnerStudyPlan,
  recommendPackagesForLearner,
  resolveLearnerExperience,
} from '@/lib/experienceProfile';
import {
  NEUTRAL_PLATFORM_INFO,
  detectPlatformFromSignals,
  getPlatformInfo,
  sanitizeSameOriginReturnPath,
} from '@/lib/platform';

const MOCK_AGE_GROUPS: AgeGroupConfig[] = [
  {
    id: '3-5',
    stage: 'preschool',
    minAge: 3,
    maxAge: 5,
    grades: [0],
    gradeRange: { vi: 'Mầm non', en: 'Pre-K' },
    displayNames: { vi: 'Mầm non', en: 'Preschool' },
    shortLabels: { vi: '3–5t', en: '3–5y' },
    descriptions: { vi: '', en: '' },
    cefrRange: 'Pre-A1',
    defaultLearningLevel: 'starter',
    contentStatus: 'ready',
    uiProfile: DEFAULT_UI_PROFILE,
    enabled: true,
    sortOrder: 1,
    archivedAt: null,
  },
  {
    id: '12-14',
    stage: 'middle_school',
    minAge: 12,
    maxAge: 14,
    grades: [6, 7, 8, 9],
    gradeRange: { vi: 'Lớp 6–9', en: 'Grades 6–9' },
    displayNames: { vi: 'THCS', en: 'Middle School' },
    shortLabels: { vi: 'Cấp 2', en: 'Middle' },
    descriptions: { vi: '', en: '' },
    cefrRange: 'A2–B1',
    defaultLearningLevel: 'intermediate',
    contentStatus: 'ready',
    uiProfile: DEFAULT_UI_PROFILE,
    enabled: true,
    sortOrder: 4,
    archivedAt: null,
  },
  {
    id: '15-18',
    stage: 'high_school',
    minAge: 15,
    maxAge: 18,
    grades: [10, 11, 12],
    gradeRange: { vi: 'Lớp 10–12', en: 'Grades 10–12' },
    displayNames: { vi: 'THPT', en: 'High School' },
    shortLabels: { vi: 'Cấp 3', en: 'High' },
    descriptions: { vi: '', en: '' },
    cefrRange: 'B1–C1',
    defaultLearningLevel: 'upper_intermediate',
    contentStatus: 'ready',
    uiProfile: DEFAULT_UI_PROFILE,
    enabled: true,
    sortOrder: 5,
    archivedAt: null,
  },
];

function makeLearner(partial: Partial<LearnerProfile>): LearnerProfile {
  const now = new Date().toISOString();
  return {
    id: 'learner-1',
    schemaVersion: 1,
    parentAccountId: 'parent-1',
    nickname: 'Minh',
    ageYears: 13,
    ageBand: '12-14',
    gradeLevel: 7,
    avatarTone: 'sky',
    preferences: {
      interfaceLocale: 'vi',
      learningLocale: 'en',
      explanationLocale: 'vi',
      narrationLocale: 'en',
      audioSpeed: 1,
      dailyMinutesLimit: 25,
      storyDailyMinutesLimit: 20,
      reducedMotion: false,
    },
    createdAt: now,
    updatedAt: now,
    ...partial,
  };
}

const MOCK_LANGUAGES: LocaleConfig[] = [
  {
    locale: 'en',
    languageCode: 'en',
    displayName: 'English',
    nativeName: 'English',
    direction: 'ltr',
    uiEnabled: true,
    learningEnabled: true,
    explanationEnabled: true,
    ttsEnabled: true,
    speechRecognitionEnabled: true,
    contentStatus: 'ready',
    fallbackLocale: 'en',
    enabled: true,
    archivedAt: null,
  },
  {
    locale: 'ja',
    languageCode: 'ja',
    displayName: 'Japanese',
    nativeName: '日本語',
    direction: 'ltr',
    uiEnabled: false,
    learningEnabled: true,
    explanationEnabled: false,
    ttsEnabled: true,
    speechRecognitionEnabled: false,
    contentStatus: 'partial',
    fallbackLocale: 'en',
    enabled: true,
    archivedAt: null,
  },
  {
    locale: 'fr',
    languageCode: 'fr',
    displayName: 'French',
    nativeName: 'Français',
    direction: 'ltr',
    uiEnabled: false,
    learningEnabled: true,
    explanationEnabled: false,
    ttsEnabled: false,
    speechRecognitionEnabled: false,
    contentStatus: 'planned',
    fallbackLocale: 'en',
    enabled: false,
    archivedAt: null,
  },
];

const MOCK_PACKAGES: LearningPackageSummary[] = [
  {
    id: 'pkg-school-1',
    schemaVersion: 1,
    topicId: 'school-grammar',
    ageBand: ['12-14', '15-18'],
    learningLevel: 'intermediate',
    learningLocales: ['en'],
    explanationLocales: ['vi'],
    availableExperienceModes: ['guided', 'listening', 'explore'],
    titles: { vi: 'Ngữ pháp học đường', en: 'School Grammar' },
    summaries: { vi: 'Bài học trên lớp', en: 'Classroom grammar' },
    conceptCount: 10,
    status: 'published',
    archivedAt: null,
  },
  {
    id: 'pkg-ja-1',
    schemaVersion: 1,
    topicId: 'daily-japanese',
    ageBand: ['12-14', '15-18'],
    learningLevel: 'foundation',
    learningLocales: ['ja'],
    explanationLocales: ['vi'],
    availableExperienceModes: ['guided', 'listening'],
    titles: { vi: 'Tiếng Nhật giao tiếp', en: 'Daily Japanese' },
    summaries: { vi: 'Chào hỏi cơ bản', en: 'Basic greetings' },
    conceptCount: 8,
    status: 'published',
    archivedAt: null,
  },
  {
    id: 'pkg-draft-ielts',
    schemaVersion: 1,
    topicId: 'ielts-writing',
    ageBand: ['15-18'],
    learningLevel: 'upper_intermediate',
    learningLocales: ['en'],
    explanationLocales: ['vi'],
    availableExperienceModes: ['guided'],
    titles: { vi: 'IELTS Draft', en: 'IELTS Draft' },
    summaries: { vi: 'Draft', en: 'Draft' },
    conceptCount: 12,
    status: 'draft',
    archivedAt: null,
  },
];

// 1. Experience Profile Resolver checks
{
  const middle = resolveLearnerExperience(
    makeLearner({ ageBand: '12-14', ageYears: 13, gradeLevel: 7 }),
    MOCK_AGE_GROUPS
  );
  assert.equal(middle.profileId, 'middle_school');
  assert.equal(middle.isSecondaryProfile, true);
  assert.equal(middle.gradeLevel, 7);

  const high = resolveLearnerExperience(
    makeLearner({ ageBand: '15-18', ageYears: 16, gradeLevel: 11 }),
    MOCK_AGE_GROUPS,
    {
      goalPrefs: {
        learnerId: 'learner-1',
        primaryGoalId: 'ielts',
        proficiencyLevel: 'elementary',
        goals: [],
        updatedAt: new Date().toISOString(),
      },
    }
  );
  assert.equal(high.profileId, 'high_school');
  assert.equal(high.gradeLevel, 11);
  // Proficiency level is strictly independent from school grade
  assert.equal(high.learningLevel, 'elementary');

  const preschool = resolveLearnerExperience(
    makeLearner({ ageBand: '3-5', ageYears: 4, gradeLevel: 0 }),
    MOCK_AGE_GROUPS
  );
  assert.equal(preschool.profileId, 'preschool');
  assert.equal(preschool.isSecondaryProfile, false);

  // Kill-switch fallback check
  const disabledHigh = resolveLearnerExperience(
    makeLearner({ ageBand: '15-18', ageYears: 16, gradeLevel: 11 }),
    MOCK_AGE_GROUPS,
    { flags: { highSchoolEnabled: false } }
  );
  assert.equal(disabledHigh.profileId, 'primary_upper');
  assert.equal(disabledHigh.isSecondaryProfile, false);
}

// 2. 6-Goal Normalization & Catalog Availability checks
{
  const legacyPrefs = normalizeLearnerGoalPreferences(
    null,
    'learner-1',
    'high_school',
    'intermediate'
  );
  assert.equal(legacyPrefs.learnerId, 'learner-1');
  assert.equal(legacyPrefs.proficiencyLevel, 'intermediate');
  assert.ok(legacyPrefs.primaryGoalId !== null);

  const catalog = computeGoalCatalogWithAvailability(
    MOCK_PACKAGES,
    MOCK_LANGUAGES,
    'high_school'
  );
  assert.equal(catalog.length, LEARNING_GOAL_IDS.length);

  // Draft IELTS package must NOT count as published
  const ieltsItem = catalog.find((g) => g.goalId === 'ielts');
  assert.equal(ieltsItem?.availability, 'coming_soon');
  assert.equal(ieltsItem?.matchingPackageCount, 0);

  const otherLangs = catalog.find((g) => g.goalId === 'other_languages');
  assert.equal(otherLangs?.availability, 'active');
  assert.equal(otherLangs?.matchingPackageCount, 1);

  const exp = resolveLearnerExperience(
    makeLearner({ ageBand: '15-18', ageYears: 16, gradeLevel: 11 }),
    MOCK_AGE_GROUPS
  );
  const recsOther = recommendPackagesForLearner({
    packages: MOCK_PACKAGES,
    experience: exp,
    goalPrefs: legacyPrefs,
    languages: MOCK_LANGUAGES,
    learningLocale: 'en',
    progressRecords: [],
    filterGoalId: 'other_languages',
  });
  assert.deepEqual(
    recsOther.map((p) => p.id),
    ['pkg-ja-1']
  );

  const plan = normalizeLearnerStudyPlan(null, 'learner-1', 180);
  assert.equal(plan.weeklyMinutesTarget, 180);
  assert.deepEqual(plan.tasks, []);
}

// 3. Adaptive Google OAuth Platform Matrix checks
{
  // SSR neutral safety
  assert.deepEqual(getPlatformInfo(), NEUTRAL_PLATFORM_INFO);

  // Desktop Windows Chrome (top-level) -> Popup
  const desktopWin = detectPlatformFromSignals({
    userAgent:
      'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/131.0.0.0 Safari/537.36',
    platform: 'Win32',
    maxTouchPoints: 0,
    matchMediaStandalone: false,
    navigatorStandalone: false,
    isEmbedded: false,
  });
  assert.equal(desktopWin.shouldUseRedirectAuth, false);
  assert.equal(desktopWin.isIOS, false);

  // iPhone Safari -> Redirect
  const iphoneSafari = detectPlatformFromSignals({
    userAgent:
      'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 Version/18.0 Mobile/15E148 Safari/604.1',
    platform: 'iPhone',
    maxTouchPoints: 5,
    matchMediaStandalone: false,
    navigatorStandalone: false,
    isEmbedded: false,
  });
  assert.equal(iphoneSafari.isIOS, true);
  assert.equal(iphoneSafari.shouldUseRedirectAuth, true);

  // iPadOS desktop-class Safari (MacIntel + touch) -> Redirect
  const ipadOS = detectPlatformFromSignals({
    userAgent:
      'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 Version/18.0 Safari/605.1.15',
    platform: 'MacIntel',
    maxTouchPoints: 5,
    matchMediaStandalone: false,
    navigatorStandalone: false,
    isEmbedded: false,
  });
  assert.equal(ipadOS.isIOS, true);
  assert.equal(ipadOS.isIPadOS, true);
  assert.equal(ipadOS.shouldUseRedirectAuth, true);

  // Standalone PWA (even on desktop) -> Redirect
  const standalonePwa = detectPlatformFromSignals({
    userAgent:
      'Mozilla/5.0 (Macintosh; Intel Mac OS X 14_0) AppleWebKit/537.36 Chrome/131.0.0.0 Safari/537.36',
    platform: 'MacIntel',
    maxTouchPoints: 0,
    matchMediaStandalone: true,
    navigatorStandalone: false,
    isEmbedded: false,
  });
  assert.equal(standalonePwa.isStandalone, true);
  assert.equal(standalonePwa.shouldUseRedirectAuth, true);

  // Standalone PWA via android-app:// referrer -> Redirect
  const androidTwa = detectPlatformFromSignals({
    userAgent:
      'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 Chrome/131.0.0.0 Mobile Safari/537.36',
    platform: 'Linux armv8l',
    maxTouchPoints: 5,
    matchMediaStandalone: false,
    navigatorStandalone: false,
    androidAppReferrer: true,
    isEmbedded: false,
  });
  assert.equal(androidTwa.isStandalone, true);
  assert.equal(androidTwa.shouldUseRedirectAuth, true);

  // Embedded iframe -> flagged
  const iframeCtx = detectPlatformFromSignals({
    userAgent:
      'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/131.0.0.0 Safari/537.36',
    platform: 'Win32',
    maxTouchPoints: 0,
    matchMediaStandalone: false,
    navigatorStandalone: false,
    isEmbedded: true,
  });
  assert.equal(iframeCtx.isEmbedded, true);

  // Return path sanitization (anti-open-redirect)
  assert.equal(sanitizeSameOriginReturnPath('/learn?pkg=1'), '/learn?pkg=1');
  assert.equal(sanitizeSameOriginReturnPath('https://evil.example/steal'), '/');
  assert.equal(sanitizeSameOriginReturnPath('//evil.example/steal'), '/');
  assert.equal(sanitizeSameOriginReturnPath('/\\evil.example'), '/');
}

// 4. PWA Manifest, Icons, Reverse Proxy & Service Worker Safety Checks
{
  const manifestRaw = fs.readFileSync(
    path.join(process.cwd(), 'public/manifest.json'),
    'utf8'
  );
  const manifest = JSON.parse(manifestRaw) as {
    display: string;
    orientation: string;
    start_url: string;
    scope: string;
    icons: Array<{ src: string }>;
  };
  assert.equal(manifest.display, 'standalone');
  assert.equal(manifest.orientation, 'portrait');
  assert.equal(manifest.start_url, '/?source=pwa');
  assert.equal(manifest.scope, '/');
  for (const icon of manifest.icons) {
    const iconFile = path.join(process.cwd(), 'public', icon.src.replace(/^\//, ''));
    assert.ok(fs.existsSync(iconFile), `Missing manifest icon: ${icon.src}`);
  }
  for (const requiredIcon of [
    'public/icons/apple-touch-icon-180x180.png',
    'public/icons/apple-touch-icon-167x167.png',
    'public/icons/apple-touch-icon-152x152.png',
    'public/icons/favicon-32x32.png',
    'public/icons/favicon-16x16.png',
  ]) {
    assert.ok(
      fs.existsSync(path.join(process.cwd(), requiredIcon)),
      `Missing required icon: ${requiredIcon}`
    );
  }

  const nextConfigContent = fs.readFileSync(
    path.join(process.cwd(), 'next.config.mjs'),
    'utf8'
  );
  assert.ok(
    nextConfigContent.includes("'/__/auth/:path*'"),
    'next.config.mjs must rewrite /__/auth/:path*'
  );

  const swContent = fs.readFileSync(
    path.join(process.cwd(), 'public/push-sw.js'),
    'utf8'
  );
  assert.ok(swContent.includes("'/__/auth/'"), 'SW must bypass /__/auth/');
  assert.ok(swContent.includes("'/__/firebase/'"), 'SW must bypass /__/firebase/');
  assert.ok(swContent.includes("'/api/v1/auth/'"), 'SW must bypass /api/v1/auth/');
  assert.ok(
    swContent.includes('accounts.google.com'),
    'SW must bypass accounts.google.com'
  );
  assert.ok(
    swContent.includes('identitytoolkit.googleapis.com'),
    'SW must bypass identitytoolkit.googleapis.com'
  );
  assert.ok(
    swContent.includes('securetoken.googleapis.com'),
    'SW must bypass securetoken.googleapis.com'
  );
}

console.log(
  'All UX Profile, 6-Goal Catalog, OAuth Platform Detection, and PWA/SW verification checks PASSED.'
);
