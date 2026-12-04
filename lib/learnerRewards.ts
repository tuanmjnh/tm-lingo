'use client';

export interface StickerDefinition {
  id: string;
  assetRef: string;
  labelVi: string;
  labelEn: string;
  unlockSource: string;
}

export interface PlacedSticker {
  instanceId: string;
  stickerId: string;
  xPercent: number;
  yPercent: number;
}

export interface DailyActivityLogEntry {
  dateKey: string; // YYYY-MM-DD
  lessonsCompleted: number;
  storiesRead: number;
  wordsPracticed: number;
}

export interface TrickyWordEntry {
  term: string;
  replays: number;
  locale?: string;
  masteredAt?: string | null;
  lastReviewedAt?: string | null;
  srsStage?: number; // 0: new/again, 1: 1-2d, 2: 3-6d, 3: 7-13d, 4: 14-29d, 5: 30d+
  nextReviewAt?: string | null;
  // SM-2 adaptive scheduling fields
  easeFactor?: number; // Default 2.5, clamped [1.3, 3.2]
  intervalDays?: number; // Current interval in days
  repetitions?: number; // Consecutive successful recalls
  lapses?: number; // Times rated "again"
  note?: string; // Personal mnemonic or study tip
  sourceTag?: string; // e.g. 'manual', 'lesson', 'story', or package title
  meaningVi?: string;
  meaningEn?: string;
  phonetic?: string;
  example?: string;
  assetRef?: string;
}

export interface TrickyWordMeta {
  meaningVi?: string;
  meaningEn?: string;
  phonetic?: string;
  example?: string;
  assetRef?: string;
  note?: string;
  sourceTag?: string;
}

export type SrsReviewRating = 'again' | 'hard' | 'good' | 'easy';

export const SRS_INTERVAL_DAYS = [0, 1, 3, 7, 14, 30] as const;
export const DEFAULT_SM2_EASE_FACTOR = 2.5;

export interface PlacementAssessmentResult {
  recommendedAgeBand: string;
  cefrLevel: 'Pre-A1' | 'A1' | 'A2' | 'B1' | 'B2';
  score: number;
  total: number;
  completedAt: string;
}

export interface WeeklyParentMission {
  id: string;
  title: string;
  kind: 'package' | 'stories' | 'words';
  targetPackageId?: string;
  targetCount: number;
  rewardText: string;
  createdAt: string;
  dueDateKey: string;
  rewardDeliveredAt?: string | null;
}

export interface LearnerRewardState {
  unlockedStickerIds: string[];
  placedStickers: PlacedSticker[];
  dailyLog: Record<string, DailyActivityLogEntry>;
  trickyWords: Record<string, TrickyWordEntry>;
  goalMetDates?: string[]; // Sorted YYYY-MM-DD dates when 100% daily goal was achieved
  longestGoalStreak?: number;
  streakFreezes?: number; // Available shields (0..3), default 1
  streakFrozenDates?: string[]; // Sorted YYYY-MM-DD dates protected by a streak freeze
  claimedQuestDates?: Record<string, string[]>; // dateKey -> claimed quest IDs
  expressSessionsCompleted?: number;
  placementResult?: PlacementAssessmentResult | null;
  weeklyMissions?: WeeklyParentMission[];
}

export const STICKER_CATALOG: StickerDefinition[] = [
  {
    id: 'sticker-apple',
    assetRef: 'img-apple',
    labelVi: 'Táo Đỏ Chăm Chỉ',
    labelEn: 'Crisp Red Apple',
    unlockSource: 'lp-fruits-a1',
  },
  {
    id: 'sticker-banana',
    assetRef: 'img-banana',
    labelVi: 'Chuối Vàng Vui Vẻ',
    labelEn: 'Sunny Banana',
    unlockSource: 'lp-fruits-a1',
  },
  {
    id: 'sticker-orange',
    assetRef: 'img-orange',
    labelVi: 'Cam Mọng Năng Lượng',
    labelEn: 'Juicy Orange',
    unlockSource: 'story-fruit-market',
  },
  {
    id: 'sticker-grape',
    assetRef: 'img-grape',
    labelVi: 'Nho Tím Ngọt Lành',
    labelEn: 'Sweet Grapes',
    unlockSource: 'lp-fruits-a1',
  },
  {
    id: 'sticker-cat',
    assetRef: 'img-cat',
    labelVi: 'Bạn Mèo Ngoan',
    labelEn: 'Cozy Kitten',
    unlockSource: 'lp-farm-a1',
  },
  {
    id: 'sticker-dog',
    assetRef: 'img-dog',
    labelVi: 'Cún Con Nhanh Nhẹn',
    labelEn: 'Playful Puppy',
    unlockSource: 'lp-farm-a1',
  },
  {
    id: 'sticker-duck',
    assetRef: 'img-duck',
    labelVi: 'Vịt Vàng Khám Phá',
    labelEn: 'Curious Duckling',
    unlockSource: 'story-sunny-farm',
  },
  {
    id: 'sticker-cow',
    assetRef: 'img-cow',
    labelVi: 'Bò Sữa Hiền Lành',
    labelEn: 'Gentle Cow',
    unlockSource: 'lp-farm-a1',
  },
  {
    id: 'sticker-rainbow-painter',
    assetRef: 'img-color-red',
    labelVi: 'Họa Sĩ Cầu Vồng',
    labelEn: 'Rainbow Painter',
    unlockSource: 'lp-colors-3-5',
  },
  {
    id: 'sticker-counting-star',
    assetRef: 'img-number-five',
    labelVi: 'Ngôi Sao Đếm Số',
    labelEn: 'Counting Star',
    unlockSource: 'lp-numbers-3-5',
  },
  {
    id: 'sticker-loving-family',
    assetRef: 'img-family-mom',
    labelVi: 'Trái Tim Gia Đình',
    labelEn: 'Loving Heart',
    unlockSource: 'lp-family-3-5',
  },
  {
    id: 'sticker-happy-mover',
    assetRef: 'img-body-hands',
    labelVi: 'Bàn Tay Vui Nhộn',
    labelEn: 'Happy Mover',
    unlockSource: 'lp-body-3-5',
  },
  {
    id: 'sticker-sky-dreamer',
    assetRef: 'img-weather-sun',
    labelVi: 'Bạn Của Mặt Trời',
    labelEn: 'Sky Dreamer',
    unlockSource: 'lp-weather-3-5',
  },
  {
    id: 'sticker-little-driver',
    assetRef: 'img-vehicle-train',
    labelVi: 'Bác Tài Nhí',
    labelEn: 'Little Driver',
    unlockSource: 'lp-vehicles-3-5',
  },
  {
    id: 'sticker-primary-star',
    assetRef: 'img-k12-primary-cover',
    labelVi: 'Huy Hiệu Tiểu Học',
    labelEn: 'Primary Explorer',
    unlockSource: 'lp-primary-6-8',
  },
  {
    id: 'sticker-science-spark',
    assetRef: 'img-k12-science-cover',
    labelVi: 'Nhà Khoa Học Nhí',
    labelEn: 'Junior Scientist',
    unlockSource: 'lp-science-9-11',
  },
  {
    id: 'sticker-global-voice',
    assetRef: 'img-k12-comm-cover',
    labelVi: 'Công Dân Toàn Cầu',
    labelEn: 'Global Communicator',
    unlockSource: 'lp-communication-12-14',
  },
  {
    id: 'sticker-academic-crest',
    assetRef: 'img-k12-academic-cover',
    labelVi: 'Học Giả THPT',
    labelEn: 'Academic Scholar',
    unlockSource: 'lp-academic-15-18',
  },
  {
    id: 'sticker-picnic-chef',
    assetRef: 'img-food-sandwich',
    labelVi: 'Đầu Bếp Dã Ngoại',
    labelEn: 'Picnic Chef',
    unlockSource: 'lp-food-meals-6-8',
  },
  {
    id: 'sticker-park-rider',
    assetRef: 'img-hobby-bicycle',
    labelVi: 'Tay Đua Công Viên',
    labelEn: 'Park Explorer',
    unlockSource: 'lp-hobbies-sports-6-8',
  },
  {
    id: 'sticker-space-cadet',
    assetRef: 'img-space-astronaut',
    labelVi: 'Phi Hành Gia Nhí',
    labelEn: 'Space Cadet',
    unlockSource: 'lp-space-planets-9-11',
  },
  {
    id: 'sticker-city-navigator',
    assetRef: 'img-travel-compass',
    labelVi: 'La Bàn Khám Phá',
    labelEn: 'City Navigator',
    unlockSource: 'lp-travel-city-9-11',
  },
  {
    id: 'sticker-ai-maker',
    assetRef: 'img-tech-prototype',
    labelVi: 'Nhà Sáng Chế Số',
    labelEn: 'Digital Maker',
    unlockSource: 'lp-digital-tech-12-14',
  },
  {
    id: 'sticker-mindful-sprout',
    assetRef: 'img-mind-resilience',
    labelVi: 'Mầm Xanh Kiên Cường',
    labelEn: 'Resilient Sprout',
    unlockSource: 'lp-health-mindset-12-14',
  },
  {
    id: 'sticker-green-pioneer',
    assetRef: 'img-clim-renewable',
    labelVi: 'Tiên Phong Năng Lượng Xanh',
    labelEn: 'Green Pioneer',
    unlockSource: 'lp-climate-economy-15-18',
  },
  {
    id: 'sticker-debate-catalyst',
    assetRef: 'img-career-credibility',
    labelVi: 'Diễn Giả Bản Lĩnh',
    labelEn: 'Debate Catalyst',
    unlockSource: 'lp-career-debate-15-18',
  },
  {
    id: 'sticker-game-champ',
    assetRef: 'img-dog',
    labelVi: 'Cao Thủ Mini-Game',
    labelEn: 'Mini-Game Champion',
    unlockSource: 'games-tricky',
  },
  {
    id: 'sticker-vocab-master',
    assetRef: 'img-duck',
    labelVi: 'Bậc Thầy Từ Vựng',
    labelEn: 'Vocabulary Master',
    unlockSource: 'games-mixed',
  },
];

const REWARDS_KEY_PREFIX = 'tm-lingo-rewards-v1:';
const PARENTAL_GATE_KEY = 'tm-lingo-parental-gate-enabled';
export const LEARNER_REWARDS_UPDATED_EVENT = 'tm-lingo-rewards-updated';
export const PARENTAL_GATE_CHANGED_EVENT = 'tm-lingo-parental-gate-changed';

type RewardsLocalMutationListener = (
  learnerId: string,
  state: LearnerRewardState
) => void;
type ParentalGateLocalMutationListener = (enabled: boolean) => void;

const localMutationListeners = new Set<RewardsLocalMutationListener>();
const parentalGateListeners = new Set<ParentalGateLocalMutationListener>();

export function subscribeLocalRewardMutations(
  listener: RewardsLocalMutationListener
): () => void {
  localMutationListeners.add(listener);
  return () => {
    localMutationListeners.delete(listener);
  };
}

export function subscribeLocalParentalGateMutations(
  listener: ParentalGateLocalMutationListener
): () => void {
  parentalGateListeners.add(listener);
  return () => {
    parentalGateListeners.delete(listener);
  };
}

export function formatLocalDateKey(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function getTodayDateKey(): string {
  return formatLocalDateKey(new Date());
}

export function isParentalGateEnabled(): boolean {
  if (typeof window === 'undefined') return false;
  return window.localStorage.getItem(PARENTAL_GATE_KEY) === '1';
}

export function setParentalGateEnabled(enabled: boolean): void {
  if (typeof window === 'undefined') return;
  window.localStorage.setItem(PARENTAL_GATE_KEY, enabled ? '1' : '0');
  window.dispatchEvent(
    new CustomEvent(PARENTAL_GATE_CHANGED_EVENT, { detail: { enabled } })
  );
  parentalGateListeners.forEach((fn) => {
    try {
      fn(enabled);
    } catch {
      // ignore listener errors
    }
  });
}

/** Applies a cloud-synced Parental Gate value locally without re-triggering an upload. */
export function applySyncedParentalGate(enabled: boolean): void {
  if (typeof window === 'undefined') return;
  const current = window.localStorage.getItem(PARENTAL_GATE_KEY) === '1';
  if (current === enabled) return;
  window.localStorage.setItem(PARENTAL_GATE_KEY, enabled ? '1' : '0');
  window.dispatchEvent(
    new CustomEvent(PARENTAL_GATE_CHANGED_EVENT, { detail: { enabled } })
  );
}

function emptyState(): LearnerRewardState {
  return {
    unlockedStickerIds: ['sticker-apple'],
    placedStickers: [],
    dailyLog: {},
    trickyWords: {},
    goalMetDates: [],
    longestGoalStreak: 0,
    streakFreezes: 1,
    streakFrozenDates: [],
    claimedQuestDates: {},
    expressSessionsCompleted: 0,
    placementResult: null,
    weeklyMissions: [],
  };
}

export function normalizeLearnerRewards(
  raw: Partial<LearnerRewardState> | null | undefined
): LearnerRewardState {
  const parsed = raw ?? {};
  const unlockedStickerIds = Array.from(
    new Set(
      ['sticker-apple', ...(parsed.unlockedStickerIds ?? [])].filter(
        (id): id is string => typeof id === 'string' && id.trim().length > 0
      )
    )
  ).slice(0, 60);

  const placedStickers: PlacedSticker[] = Array.isArray(parsed.placedStickers)
    ? parsed.placedStickers
        .filter(
          (item): item is PlacedSticker =>
            Boolean(item) &&
            typeof item.instanceId === 'string' &&
            typeof item.stickerId === 'string' &&
            Number.isFinite(item.xPercent) &&
            Number.isFinite(item.yPercent)
        )
        .slice(0, 40)
        .map((item) => ({
          instanceId: item.instanceId.slice(0, 64),
          stickerId: item.stickerId.slice(0, 64),
          xPercent: Math.min(100, Math.max(0, Math.round(item.xPercent * 10) / 10)),
          yPercent: Math.min(100, Math.max(0, Math.round(item.yPercent * 10) / 10)),
        }))
    : [];

  const dailyEntries = Object.entries(parsed.dailyLog ?? {})
    .filter(([k, v]) => /^\d{4}-\d{2}-\d{2}$/.test(k) && Boolean(v))
    .sort(([a], [b]) => b.localeCompare(a))
    .slice(0, 180);
  const dailyLog: Record<string, DailyActivityLogEntry> = {};
  for (const [dateKey, entry] of dailyEntries) {
    dailyLog[dateKey] = {
      dateKey,
      lessonsCompleted: Math.max(0, Math.floor(Number(entry.lessonsCompleted ?? 0))),
      storiesRead: Math.max(0, Math.floor(Number(entry.storiesRead ?? 0))),
      wordsPracticed: Math.max(0, Math.floor(Number(entry.wordsPracticed ?? 0))),
    };
  }

  const trickyEntries = Object.entries(parsed.trickyWords ?? {})
    .filter(([, v]) => Boolean(v && typeof v.term === 'string' && v.term.trim()))
    .sort(([, a], [, b]) => {
      const aUnmastered = a.masteredAt ? 0 : 1;
      const bUnmastered = b.masteredAt ? 0 : 1;
      if (aUnmastered !== bUnmastered) return bUnmastered - aUnmastered;
      return (b.replays ?? 0) - (a.replays ?? 0);
    })
    .slice(0, 200);
  const trickyWords: Record<string, TrickyWordEntry> = {};
  for (const [key, entry] of trickyEntries) {
    const safeKey = key.slice(0, 80);
    const rawStage =
      typeof entry.srsStage === 'number' && Number.isFinite(entry.srsStage)
        ? Math.min(5, Math.max(0, Math.floor(entry.srsStage)))
        : entry.masteredAt
          ? 4
          : 0;
    const rawEase =
      typeof entry.easeFactor === 'number' && Number.isFinite(entry.easeFactor)
        ? Math.round(Math.min(3.2, Math.max(1.3, entry.easeFactor)) * 100) / 100
        : DEFAULT_SM2_EASE_FACTOR;
    const rawInterval =
      typeof entry.intervalDays === 'number' && Number.isFinite(entry.intervalDays)
        ? Math.min(365, Math.max(0, Math.round(entry.intervalDays)))
        : (SRS_INTERVAL_DAYS[rawStage] ?? 0);
    const rawReps =
      typeof entry.repetitions === 'number' && Number.isFinite(entry.repetitions)
        ? Math.min(999, Math.max(0, Math.floor(entry.repetitions)))
        : rawStage;
    const rawLapses =
      typeof entry.lapses === 'number' && Number.isFinite(entry.lapses)
        ? Math.min(999, Math.max(0, Math.floor(entry.lapses)))
        : 0;
    trickyWords[safeKey] = {
      term: entry.term.trim().slice(0, 80),
      replays: Math.max(1, Math.floor(Number(entry.replays ?? 1))),
      locale:
        typeof entry.locale === 'string' && entry.locale.trim()
          ? entry.locale.trim().slice(0, 10)
          : undefined,
      masteredAt:
        typeof entry.masteredAt === 'string' && entry.masteredAt
          ? entry.masteredAt.slice(0, 40)
          : null,
      lastReviewedAt:
        typeof entry.lastReviewedAt === 'string' && entry.lastReviewedAt
          ? entry.lastReviewedAt.slice(0, 40)
          : null,
      srsStage: rawStage,
      nextReviewAt:
        typeof entry.nextReviewAt === 'string' && entry.nextReviewAt
          ? entry.nextReviewAt.slice(0, 40)
          : null,
      easeFactor: rawEase,
      intervalDays: rawInterval,
      repetitions: rawReps,
      lapses: rawLapses,
      note:
        typeof entry.note === 'string' && entry.note.trim()
          ? entry.note.trim().slice(0, 220)
          : undefined,
      sourceTag:
        typeof entry.sourceTag === 'string' && entry.sourceTag.trim()
          ? entry.sourceTag.trim().slice(0, 64)
          : undefined,
      meaningVi:
        typeof entry.meaningVi === 'string' && entry.meaningVi.trim()
          ? entry.meaningVi.trim().slice(0, 180)
          : undefined,
      meaningEn:
        typeof entry.meaningEn === 'string' && entry.meaningEn.trim()
          ? entry.meaningEn.trim().slice(0, 180)
          : undefined,
      phonetic:
        typeof entry.phonetic === 'string' && entry.phonetic.trim()
          ? entry.phonetic.trim().slice(0, 60)
          : undefined,
      example:
        typeof entry.example === 'string' && entry.example.trim()
          ? entry.example.trim().slice(0, 180)
          : undefined,
      assetRef:
        typeof entry.assetRef === 'string' && entry.assetRef.trim()
          ? entry.assetRef.trim().slice(0, 120)
          : undefined,
    };
  }

  const goalMetDates = Array.isArray(parsed.goalMetDates)
    ? Array.from(
        new Set(
          parsed.goalMetDates.filter(
            (d): d is string =>
              typeof d === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(d)
          )
        )
      )
        .sort()
        .slice(-400)
    : [];

  const longestGoalStreak =
    typeof parsed.longestGoalStreak === 'number' &&
    Number.isFinite(parsed.longestGoalStreak)
      ? Math.min(3650, Math.max(0, Math.floor(parsed.longestGoalStreak)))
      : 0;

  const streakFreezes =
    typeof parsed.streakFreezes === 'number' &&
    Number.isFinite(parsed.streakFreezes)
      ? Math.min(3, Math.max(0, Math.floor(parsed.streakFreezes)))
      : 1;

  const streakFrozenDates = Array.isArray(parsed.streakFrozenDates)
    ? Array.from(
        new Set(
          parsed.streakFrozenDates.filter(
            (d): d is string =>
              typeof d === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(d)
          )
        )
      )
        .sort()
        .slice(-90)
    : [];

  const claimedQuestDates: Record<string, string[]> = {};
  if (parsed.claimedQuestDates && typeof parsed.claimedQuestDates === 'object') {
    const entries = Object.entries(parsed.claimedQuestDates)
      .filter(([k, v]) => /^\d{4}-\d{2}-\d{2}$/.test(k) && Array.isArray(v))
      .sort(([a], [b]) => b.localeCompare(a))
      .slice(0, 30);
    for (const [dateKey, ids] of entries) {
      claimedQuestDates[dateKey] = Array.from(
        new Set(
          ids
            .filter((id): id is string => typeof id === 'string' && id.trim().length > 0)
            .map((id) => id.trim().slice(0, 48))
        )
      ).slice(0, 10);
    }
  }

  const expressSessionsCompleted =
    typeof parsed.expressSessionsCompleted === 'number' &&
    Number.isFinite(parsed.expressSessionsCompleted)
      ? Math.min(10000, Math.max(0, Math.floor(parsed.expressSessionsCompleted)))
      : 0;

  const rawPlacement = parsed.placementResult;
  const validCefr = new Set(['Pre-A1', 'A1', 'A2', 'B1', 'B2']);
  const placementResult: PlacementAssessmentResult | null =
    rawPlacement &&
    typeof rawPlacement.recommendedAgeBand === 'string' &&
    typeof rawPlacement.cefrLevel === 'string' &&
    validCefr.has(rawPlacement.cefrLevel) &&
    typeof rawPlacement.score === 'number' &&
    typeof rawPlacement.total === 'number' &&
    typeof rawPlacement.completedAt === 'string'
      ? {
          recommendedAgeBand: rawPlacement.recommendedAgeBand.slice(0, 16),
          cefrLevel: rawPlacement.cefrLevel as PlacementAssessmentResult['cefrLevel'],
          score: Math.max(0, Math.floor(rawPlacement.score)),
          total: Math.max(1, Math.floor(rawPlacement.total)),
          completedAt: rawPlacement.completedAt.slice(0, 40),
        }
      : null;

  const validKinds = new Set(['package', 'stories', 'words']);
  const weeklyMissions: WeeklyParentMission[] = Array.isArray(parsed.weeklyMissions)
    ? parsed.weeklyMissions
        .filter(
          (m): m is WeeklyParentMission =>
            Boolean(m) &&
            typeof m.id === 'string' &&
            typeof m.title === 'string' &&
            typeof m.kind === 'string' &&
            validKinds.has(m.kind) &&
            typeof m.rewardText === 'string' &&
            typeof m.createdAt === 'string' &&
            typeof m.dueDateKey === 'string'
        )
        .slice(0, 12)
        .map((m) => ({
          id: m.id.slice(0, 48),
          title: m.title.trim().slice(0, 120),
          kind: m.kind,
          targetPackageId:
            typeof m.targetPackageId === 'string' && m.targetPackageId.trim()
              ? m.targetPackageId.trim().slice(0, 80)
              : undefined,
          targetCount: Math.min(200, Math.max(1, Math.floor(Number(m.targetCount ?? 1)))),
          rewardText: m.rewardText.trim().slice(0, 100),
          createdAt: m.createdAt.slice(0, 40),
          dueDateKey: m.dueDateKey.slice(0, 16),
          rewardDeliveredAt:
            typeof m.rewardDeliveredAt === 'string' && m.rewardDeliveredAt
              ? m.rewardDeliveredAt.slice(0, 40)
              : null,
        }))
    : [];

  return {
    unlockedStickerIds,
    placedStickers,
    dailyLog,
    trickyWords,
    goalMetDates,
    longestGoalStreak,
    streakFreezes,
    streakFrozenDates,
    claimedQuestDates,
    expressSessionsCompleted,
    placementResult,
    weeklyMissions,
  };
}

export function mergeLearnerRewards(
  localRaw: Partial<LearnerRewardState> | null | undefined,
  remoteRaw: Partial<LearnerRewardState> | null | undefined
): LearnerRewardState {
  const local = normalizeLearnerRewards(localRaw);
  const remote = normalizeLearnerRewards(remoteRaw);

  const unlockedStickerIds = Array.from(
    new Set([...remote.unlockedStickerIds, ...local.unlockedStickerIds])
  ).slice(0, 60);

  // Merge placed stickers by instanceId, keeping newest/combined canvas up to 40
  const placedMap = new Map<string, PlacedSticker>();
  for (const s of remote.placedStickers) placedMap.set(s.instanceId, s);
  for (const s of local.placedStickers) placedMap.set(s.instanceId, s);
  const placedStickers = Array.from(placedMap.values()).slice(0, 40);

  // Union dailyLog with Math.max per metric so multi-device progress is never lost
  const dailyLog: Record<string, DailyActivityLogEntry> = { ...remote.dailyLog };
  for (const [dateKey, entry] of Object.entries(local.dailyLog)) {
    const prev = dailyLog[dateKey];
    if (!prev) {
      dailyLog[dateKey] = entry;
    } else {
      dailyLog[dateKey] = {
        dateKey,
        lessonsCompleted: Math.max(prev.lessonsCompleted, entry.lessonsCompleted),
        storiesRead: Math.max(prev.storiesRead, entry.storiesRead),
        wordsPracticed: Math.max(prev.wordsPracticed, entry.wordsPracticed),
      };
    }
  }

  // Union trickyWords keeping max replays and most recent review/mastery decision
  const trickyWords: Record<string, TrickyWordEntry> = { ...remote.trickyWords };
  for (const [key, entry] of Object.entries(local.trickyWords)) {
    const prev = trickyWords[key];
    if (!prev) {
      trickyWords[key] = entry;
    } else {
      const prevTs = prev.lastReviewedAt ?? prev.masteredAt ?? '';
      const entryTs = entry.lastReviewedAt ?? entry.masteredAt ?? '';
      const newer = entryTs >= prevTs ? entry : prev;
      trickyWords[key] = {
        term: newer.term || prev.term,
        replays: Math.max(prev.replays, entry.replays),
        locale: newer.locale ?? prev.locale ?? entry.locale,
        masteredAt: newer.masteredAt ?? null,
        lastReviewedAt:
          entryTs >= prevTs
            ? (entry.lastReviewedAt ?? prev.lastReviewedAt ?? null)
            : (prev.lastReviewedAt ?? entry.lastReviewedAt ?? null),
        srsStage: newer.srsStage ?? Math.max(prev.srsStage ?? 0, entry.srsStage ?? 0),
        nextReviewAt: newer.nextReviewAt ?? prev.nextReviewAt ?? entry.nextReviewAt ?? null,
        easeFactor: newer.easeFactor ?? prev.easeFactor ?? entry.easeFactor ?? DEFAULT_SM2_EASE_FACTOR,
        intervalDays: newer.intervalDays ?? prev.intervalDays ?? entry.intervalDays ?? 0,
        repetitions: newer.repetitions ?? Math.max(prev.repetitions ?? 0, entry.repetitions ?? 0),
        lapses: Math.max(prev.lapses ?? 0, entry.lapses ?? 0),
        note: newer.note || prev.note || entry.note,
        sourceTag: newer.sourceTag || prev.sourceTag || entry.sourceTag,
        meaningVi: newer.meaningVi || prev.meaningVi || entry.meaningVi,
        meaningEn: newer.meaningEn || prev.meaningEn || entry.meaningEn,
        phonetic: newer.phonetic || prev.phonetic || entry.phonetic,
        example: newer.example || prev.example || entry.example,
        assetRef: newer.assetRef || prev.assetRef || entry.assetRef,
      };
    }
  }

  const goalMetDates = Array.from(
    new Set([...(remote.goalMetDates ?? []), ...(local.goalMetDates ?? [])])
  )
    .sort()
    .slice(-400);

  const longestGoalStreak = Math.max(
    remote.longestGoalStreak ?? 0,
    local.longestGoalStreak ?? 0
  );

  const streakFreezes = Math.min(
    3,
    Math.max(remote.streakFreezes ?? 1, local.streakFreezes ?? 1)
  );

  const streakFrozenDates = Array.from(
    new Set([...(remote.streakFrozenDates ?? []), ...(local.streakFrozenDates ?? [])])
  )
    .sort()
    .slice(-90);

  const claimedQuestDates: Record<string, string[]> = {
    ...(remote.claimedQuestDates ?? {}),
  };
  for (const [dateKey, ids] of Object.entries(local.claimedQuestDates ?? {})) {
    claimedQuestDates[dateKey] = Array.from(
      new Set([...(claimedQuestDates[dateKey] ?? []), ...ids])
    );
  }

  const expressSessionsCompleted = Math.max(
    remote.expressSessionsCompleted ?? 0,
    local.expressSessionsCompleted ?? 0
  );

  const remotePlacement = remote.placementResult ?? null;
  const localPlacement = local.placementResult ?? null;
  const placementResult =
    localPlacement && remotePlacement
      ? localPlacement.completedAt >= remotePlacement.completedAt
        ? localPlacement
        : remotePlacement
      : (localPlacement ?? remotePlacement);

  const missionMap = new Map<string, WeeklyParentMission>();
  for (const m of remote.weeklyMissions ?? []) missionMap.set(m.id, m);
  for (const m of local.weeklyMissions ?? []) {
    const prev = missionMap.get(m.id);
    if (!prev) {
      missionMap.set(m.id, m);
    } else {
      missionMap.set(m.id, {
        ...prev,
        ...m,
        rewardDeliveredAt: m.rewardDeliveredAt ?? prev.rewardDeliveredAt ?? null,
      });
    }
  }
  const weeklyMissions = Array.from(missionMap.values())
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    .slice(0, 12);

  return normalizeLearnerRewards({
    unlockedStickerIds,
    placedStickers,
    dailyLog,
    trickyWords,
    goalMetDates,
    longestGoalStreak,
    streakFreezes,
    streakFrozenDates,
    claimedQuestDates,
    expressSessionsCompleted,
    placementResult,
    weeklyMissions,
  });
}

export function areLearnerRewardsEqual(
  a: LearnerRewardState,
  b: LearnerRewardState
): boolean {
  return (
    JSON.stringify(normalizeLearnerRewards(a)) ===
    JSON.stringify(normalizeLearnerRewards(b))
  );
}

export function loadLearnerRewards(learnerId: string): LearnerRewardState {
  if (typeof window === 'undefined') return emptyState();
  try {
    const raw = window.localStorage.getItem(`${REWARDS_KEY_PREFIX}${learnerId}`);
    if (!raw) return emptyState();
    const parsed = JSON.parse(raw) as Partial<LearnerRewardState>;
    return normalizeLearnerRewards(parsed);
  } catch {
    return emptyState();
  }
}

export function saveLearnerRewards(
  learnerId: string,
  state: LearnerRewardState
): void {
  if (typeof window === 'undefined') return;
  const normalized = normalizeLearnerRewards(state);
  window.localStorage.setItem(
    `${REWARDS_KEY_PREFIX}${learnerId}`,
    JSON.stringify(normalized)
  );
  window.dispatchEvent(
    new CustomEvent(LEARNER_REWARDS_UPDATED_EVENT, {
      detail: { learnerId, source: 'local' },
    })
  );
  localMutationListeners.forEach((fn) => {
    try {
      fn(learnerId, normalized);
    } catch {
      // ignore listener errors
    }
  });
}

/** Applies a cloud-synced reward state locally without re-triggering an upload. */
export function applySyncedLearnerRewards(
  learnerId: string,
  state: LearnerRewardState
): void {
  if (typeof window === 'undefined') return;
  const normalized = normalizeLearnerRewards(state);
  window.localStorage.setItem(
    `${REWARDS_KEY_PREFIX}${learnerId}`,
    JSON.stringify(normalized)
  );
  window.dispatchEvent(
    new CustomEvent(LEARNER_REWARDS_UPDATED_EVENT, {
      detail: { learnerId, source: 'remote' },
    })
  );
}

export function recordLearnerActivity(
  learnerId: string,
  event: {
    kind: 'lesson' | 'story' | 'memory' | 'practice';
    sourceId: string;
    wordsCount?: number;
  }
): { state: LearnerRewardState; newlyUnlocked: StickerDefinition | null } {
  const current = loadLearnerRewards(learnerId);
  const today = getTodayDateKey();
  const existingDay = current.dailyLog[today] ?? {
    dateKey: today,
    lessonsCompleted: 0,
    storiesRead: 0,
    wordsPracticed: 0,
  };

  const updatedDay: DailyActivityLogEntry = {
    dateKey: today,
    lessonsCompleted:
      existingDay.lessonsCompleted +
      (event.kind === 'lesson' || event.kind === 'memory' ? 1 : 0),
    storiesRead: existingDay.storiesRead + (event.kind === 'story' ? 1 : 0),
    wordsPracticed: existingDay.wordsPracticed + (event.wordsCount ?? 3),
  };

  // Unlock matching sticker or next locked sticker in catalog
  const matching = STICKER_CATALOG.find(
    (s) =>
      s.unlockSource === event.sourceId &&
      !current.unlockedStickerIds.includes(s.id)
  );
  const nextLocked =
    matching ??
    STICKER_CATALOG.find((s) => !current.unlockedStickerIds.includes(s.id)) ??
    null;

  const unlockedStickerIds = nextLocked
    ? Array.from(new Set([...current.unlockedStickerIds, nextLocked.id]))
    : current.unlockedStickerIds;

  const nextState: LearnerRewardState = {
    ...current,
    unlockedStickerIds,
    dailyLog: {
      ...current.dailyLog,
      [today]: updatedDay,
    },
  };
  saveLearnerRewards(learnerId, nextState);
  return { state: nextState, newlyUnlocked: nextLocked };
}

export function recordWordReplay(
  learnerId: string,
  wordKey: string,
  term: string,
  locale?: string,
  meta?: TrickyWordMeta
): void {
  if (!wordKey || !term) return;
  const current = loadLearnerRewards(learnerId);
  const prev = current.trickyWords[wordKey];
  const nowIso = new Date().toISOString();
  const nextState: LearnerRewardState = {
    ...current,
    trickyWords: {
      ...current.trickyWords,
      [wordKey]: {
        term,
        replays: (prev?.replays ?? 0) + 1,
        locale: locale ?? prev?.locale,
        masteredAt: null,
        lastReviewedAt: prev?.lastReviewedAt ?? null,
        srsStage: prev?.masteredAt ? 1 : (prev?.srsStage ?? 0),
        nextReviewAt: nowIso,
        easeFactor: prev?.easeFactor ?? DEFAULT_SM2_EASE_FACTOR,
        intervalDays: prev?.masteredAt ? 1 : (prev?.intervalDays ?? 0),
        repetitions: prev?.masteredAt ? 0 : (prev?.repetitions ?? 0),
        lapses: prev?.lapses ?? 0,
        note: meta?.note || prev?.note,
        sourceTag: meta?.sourceTag || prev?.sourceTag,
        meaningVi: meta?.meaningVi || prev?.meaningVi,
        meaningEn: meta?.meaningEn || prev?.meaningEn,
        phonetic: meta?.phonetic || prev?.phonetic,
        example: meta?.example || prev?.example,
        assetRef: meta?.assetRef || prev?.assetRef,
      },
    },
  };
  saveLearnerRewards(learnerId, nextState);
}

export interface TrickyWordItem extends TrickyWordEntry {
  key: string;
}

export function isWordDueForReview(
  entry: TrickyWordEntry,
  nowMs: number = Date.now()
): boolean {
  if (entry.masteredAt) return false;
  if (!entry.nextReviewAt) return true;
  const dueMs = Date.parse(entry.nextReviewAt);
  if (!Number.isFinite(dueMs)) return true;
  return dueMs <= nowMs;
}

export function getDueWordsForReview(learnerId: string): TrickyWordItem[] {
  const state = loadLearnerRewards(learnerId);
  const nowMs = Date.now();
  return Object.entries(state.trickyWords)
    .filter(([, entry]) => Boolean(entry.term?.trim()) && isWordDueForReview(entry, nowMs))
    .map(([key, entry]) => ({ key, ...entry }))
    .sort((a, b) => {
      const aDue = a.nextReviewAt ? Date.parse(a.nextReviewAt) : 0;
      const bDue = b.nextReviewAt ? Date.parse(b.nextReviewAt) : 0;
      if (aDue !== bDue) return aDue - bDue;
      return b.replays - a.replays;
    });
}

export function getTrickyWordsForReview(learnerId: string): TrickyWordItem[] {
  const state = loadLearnerRewards(learnerId);
  const nowMs = Date.now();
  return Object.entries(state.trickyWords)
    .filter(([, entry]) => !entry.masteredAt && Boolean(entry.term?.trim()))
    .map(([key, entry]) => ({ key, ...entry }))
    .sort((a, b) => {
      const aDue = isWordDueForReview(a, nowMs) ? 1 : 0;
      const bDue = isWordDueForReview(b, nowMs) ? 1 : 0;
      if (aDue !== bDue) return bDue - aDue;
      return b.replays - a.replays;
    });
}

export function getAllNotebookWords(learnerId: string): TrickyWordItem[] {
  const state = loadLearnerRewards(learnerId);
  const nowMs = Date.now();
  return Object.entries(state.trickyWords)
    .filter(([, entry]) => Boolean(entry.term?.trim()))
    .map(([key, entry]) => ({ key, ...entry }))
    .sort((a, b) => {
      const aScore = a.masteredAt ? 0 : isWordDueForReview(a, nowMs) ? 2 : 1;
      const bScore = b.masteredAt ? 0 : isWordDueForReview(b, nowMs) ? 2 : 1;
      if (aScore !== bScore) return bScore - aScore;
      return b.replays - a.replays;
    });
}

export function getMasteredWordsList(learnerId: string): TrickyWordItem[] {
  const state = loadLearnerRewards(learnerId);
  return Object.entries(state.trickyWords)
    .filter(([, entry]) => Boolean(entry.masteredAt) && Boolean(entry.term?.trim()))
    .map(([key, entry]) => ({ key, ...entry }))
    .sort((a, b) =>
      String(b.masteredAt ?? '').localeCompare(String(a.masteredAt ?? ''))
    );
}

export function getVocabularyNotebookSummary(learnerId: string): {
  dueCount: number;
  learningCount: number;
  masteredCount: number;
  totalCount: number;
} {
  const state = loadLearnerRewards(learnerId);
  const nowMs = Date.now();
  let dueCount = 0;
  let learningCount = 0;
  let masteredCount = 0;
  for (const entry of Object.values(state.trickyWords)) {
    if (!entry.term?.trim()) continue;
    if (entry.masteredAt) {
      masteredCount += 1;
    } else {
      learningCount += 1;
      if (isWordDueForReview(entry, nowMs)) {
        dueCount += 1;
      }
    }
  }
  return {
    dueCount,
    learningCount,
    masteredCount,
    totalCount: learningCount + masteredCount,
  };
}

export interface SrsScheduleInput {
  srsStage?: number;
  easeFactor?: number;
  intervalDays?: number;
  repetitions?: number;
  lapses?: number;
}

export interface SrsScheduleResult {
  nextStage: number;
  intervalDays: number;
  easeFactor: number;
  repetitions: number;
  lapses: number;
  mastered: boolean;
}

function intervalToVisualStage(intervalDays: number): number {
  if (intervalDays <= 0) return 0;
  if (intervalDays <= 2) return 1;
  if (intervalDays <= 6) return 2;
  if (intervalDays <= 13) return 3;
  if (intervalDays <= 29) return 4;
  return 5;
}

/**
 * True SuperMemo-2 (SM-2) adaptive interval scheduler.
 * Accepts either a legacy numeric stage or a full card's SM-2 state.
 */
export function computeNextSrsSchedule(
  current: number | SrsScheduleInput,
  rating: SrsReviewRating
): SrsScheduleResult {
  const input: SrsScheduleInput =
    typeof current === 'number'
      ? {
          srsStage: current,
          easeFactor: DEFAULT_SM2_EASE_FACTOR,
          intervalDays: SRS_INTERVAL_DAYS[Math.min(5, Math.max(0, Math.floor(current || 0)))] ?? 0,
          repetitions: Math.min(5, Math.max(0, Math.floor(current || 0))),
          lapses: 0,
        }
      : current;

  const safeStage = Math.min(5, Math.max(0, Math.floor(input.srsStage ?? 0)));
  const prevEf = Math.min(
    3.2,
    Math.max(1.3, Number.isFinite(input.easeFactor) ? Number(input.easeFactor) : DEFAULT_SM2_EASE_FACTOR)
  );
  const prevInterval =
    typeof input.intervalDays === 'number' && Number.isFinite(input.intervalDays)
      ? Math.max(0, Math.round(input.intervalDays))
      : (SRS_INTERVAL_DAYS[safeStage] ?? 0);
  const prevReps =
    typeof input.repetitions === 'number' && Number.isFinite(input.repetitions)
      ? Math.max(0, Math.floor(input.repetitions))
      : safeStage;
  const prevLapses =
    typeof input.lapses === 'number' && Number.isFinite(input.lapses)
      ? Math.max(0, Math.floor(input.lapses))
      : 0;

  const quality =
    rating === 'again' ? 1 : rating === 'hard' ? 3 : rating === 'good' ? 4 : 5;

  const nextEf =
    Math.round(
      Math.min(
        3.2,
        Math.max(1.3, prevEf + (0.1 - (5 - quality) * (0.08 + (5 - quality) * 0.02)))
      ) * 100
    ) / 100;

  if (rating === 'again') {
    return {
      nextStage: 0,
      intervalDays: 0,
      easeFactor: nextEf,
      repetitions: 0,
      lapses: prevLapses + 1,
      mastered: false,
    };
  }

  let intervalDays = 1;
  const repetitions = prevReps + 1;

  if (rating === 'hard') {
    intervalDays =
      prevReps === 0
        ? 1
        : Math.min(365, Math.max(1, Math.round(Math.max(1, prevInterval) * 1.2)));
  } else if (rating === 'good') {
    if (prevReps === 0) {
      intervalDays = 1;
    } else if (prevReps === 1) {
      intervalDays = 6;
    } else {
      intervalDays = Math.min(
        365,
        Math.max(prevInterval + 1, Math.round(Math.max(1, prevInterval) * nextEf))
      );
    }
  } else {
    // easy
    if (prevReps === 0) {
      intervalDays = 4;
    } else if (prevReps === 1) {
      intervalDays = 10;
    } else {
      intervalDays = Math.min(
        365,
        Math.max(prevInterval + 2, Math.round(Math.max(1, prevInterval) * nextEf * 1.3))
      );
    }
  }

  const nextStage = intervalToVisualStage(intervalDays);
  const mastered =
    (intervalDays >= 21 && repetitions >= 3) ||
    (rating === 'easy' && intervalDays >= 14);

  return {
    nextStage,
    intervalDays,
    easeFactor: nextEf,
    repetitions,
    lapses: prevLapses,
    mastered,
  };
}

export function reviewTrickyWord(
  learnerId: string,
  wordKey: string,
  rating: SrsReviewRating
): SrsScheduleResult & { state: LearnerRewardState } {
  const current = loadLearnerRewards(learnerId);
  const prev = current.trickyWords[wordKey];
  if (!prev) {
    return {
      state: current,
      nextStage: 0,
      intervalDays: 0,
      easeFactor: DEFAULT_SM2_EASE_FACTOR,
      repetitions: 0,
      lapses: 0,
      mastered: false,
    };
  }
  const schedule = computeNextSrsSchedule(prev, rating);
  const now = new Date();
  const nowIso = now.toISOString();
  const nextReviewIso =
    schedule.intervalDays > 0
      ? new Date(now.getTime() + schedule.intervalDays * 86_400_000).toISOString()
      : nowIso;
  const today = getTodayDateKey();
  const existingDay = current.dailyLog[today] ?? {
    dateKey: today,
    lessonsCompleted: 0,
    storiesRead: 0,
    wordsPracticed: 0,
  };

  const nextState: LearnerRewardState = {
    ...current,
    trickyWords: {
      ...current.trickyWords,
      [wordKey]: {
        ...prev,
        srsStage: schedule.nextStage,
        intervalDays: schedule.intervalDays,
        easeFactor: schedule.easeFactor,
        repetitions: schedule.repetitions,
        lapses: schedule.lapses,
        nextReviewAt: nextReviewIso,
        masteredAt: schedule.mastered ? nowIso : null,
        lastReviewedAt: nowIso,
      },
    },
    dailyLog: {
      ...current.dailyLog,
      [today]: {
        ...existingDay,
        wordsPracticed: existingDay.wordsPracticed + 1,
      },
    },
  };
  saveLearnerRewards(learnerId, nextState);
  return { state: nextState, ...schedule };
}

export function upsertNotebookWord(
  learnerId: string,
  input: {
    key?: string;
    term: string;
    locale?: string;
    meaningVi?: string;
    meaningEn?: string;
    phonetic?: string;
    example?: string;
    note?: string;
    assetRef?: string;
    sourceTag?: string;
  }
): { state: LearnerRewardState; key: string; created: boolean } {
  const current = loadLearnerRewards(learnerId);
  const cleanTerm = input.term.trim().slice(0, 80);
  if (!cleanTerm) {
    return { state: current, key: '', created: false };
  }
  const cleanLocale = (input.locale || 'en').trim().toLowerCase().slice(0, 10) || 'en';
  const slug = cleanTerm
    .toLowerCase()
    .replace(/[^a-z0-9\u00c0-\u024f\u1e00-\u1eff]+/gi, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 48);

  const key = input.key?.trim() || `nb:${cleanLocale}:${slug || Date.now().toString(36)}`;
  const prev = current.trickyWords[key];
  const nowIso = new Date().toISOString();

  const nextEntry: TrickyWordEntry = {
    term: cleanTerm,
    replays: prev?.replays ?? 1,
    locale: cleanLocale,
    masteredAt: prev?.masteredAt ?? null,
    lastReviewedAt: prev?.lastReviewedAt ?? null,
    srsStage: prev?.srsStage ?? 0,
    nextReviewAt: prev?.nextReviewAt ?? nowIso,
    easeFactor: prev?.easeFactor ?? DEFAULT_SM2_EASE_FACTOR,
    intervalDays: prev?.intervalDays ?? 0,
    repetitions: prev?.repetitions ?? 0,
    lapses: prev?.lapses ?? 0,
    meaningVi: input.meaningVi?.trim().slice(0, 180) || undefined,
    meaningEn: input.meaningEn?.trim().slice(0, 180) || undefined,
    phonetic: input.phonetic?.trim().slice(0, 60) || undefined,
    example: input.example?.trim().slice(0, 180) || undefined,
    note: input.note?.trim().slice(0, 220) || undefined,
    assetRef: input.assetRef?.trim().slice(0, 120) || prev?.assetRef,
    sourceTag: input.sourceTag?.trim().slice(0, 64) || prev?.sourceTag || 'manual',
  };

  const nextState: LearnerRewardState = {
    ...current,
    trickyWords: {
      ...current.trickyWords,
      [key]: nextEntry,
    },
  };
  saveLearnerRewards(learnerId, nextState);
  return { state: nextState, key, created: !prev };
}

export function deleteNotebookWord(
  learnerId: string,
  wordKey: string
): LearnerRewardState {
  const current = loadLearnerRewards(learnerId);
  if (!current.trickyWords[wordKey]) return current;
  const nextTricky = { ...current.trickyWords };
  delete nextTricky[wordKey];
  const nextState: LearnerRewardState = {
    ...current,
    trickyWords: nextTricky,
  };
  saveLearnerRewards(learnerId, nextState);
  return nextState;
}

export function importWordsToNotebook(
  learnerId: string,
  items: Array<{
    key: string;
    term: string;
    locale?: string;
    meaningVi?: string;
    meaningEn?: string;
    phonetic?: string;
    example?: string;
    assetRef?: string;
    sourceTag?: string;
  }>
): { state: LearnerRewardState; added: number; skipped: number } {
  const current = loadLearnerRewards(learnerId);
  const nextTricky = { ...current.trickyWords };
  const nowIso = new Date().toISOString();
  let added = 0;
  let skipped = 0;

  for (const item of items) {
    const cleanTerm = item.term.trim().slice(0, 80);
    if (!cleanTerm) continue;
    const key = item.key.trim().slice(0, 80);
    if (!key) continue;
    const existing = nextTricky[key];
    if (existing) {
      skipped += 1;
      // Backfill any missing metadata without disturbing SM-2 schedule
      nextTricky[key] = {
        ...existing,
        meaningVi: existing.meaningVi || item.meaningVi?.trim().slice(0, 180) || undefined,
        meaningEn: existing.meaningEn || item.meaningEn?.trim().slice(0, 180) || undefined,
        phonetic: existing.phonetic || item.phonetic?.trim().slice(0, 60) || undefined,
        example: existing.example || item.example?.trim().slice(0, 180) || undefined,
        assetRef: existing.assetRef || item.assetRef?.trim().slice(0, 120) || undefined,
        sourceTag: existing.sourceTag || item.sourceTag?.trim().slice(0, 64) || undefined,
      };
      continue;
    }
    added += 1;
    nextTricky[key] = {
      term: cleanTerm,
      replays: 1,
      locale: item.locale?.trim().slice(0, 10) || 'en',
      masteredAt: null,
      lastReviewedAt: null,
      srsStage: 0,
      nextReviewAt: nowIso,
      easeFactor: DEFAULT_SM2_EASE_FACTOR,
      intervalDays: 0,
      repetitions: 0,
      lapses: 0,
      meaningVi: item.meaningVi?.trim().slice(0, 180) || undefined,
      meaningEn: item.meaningEn?.trim().slice(0, 180) || undefined,
      phonetic: item.phonetic?.trim().slice(0, 60) || undefined,
      example: item.example?.trim().slice(0, 180) || undefined,
      assetRef: item.assetRef?.trim().slice(0, 120) || undefined,
      sourceTag: item.sourceTag?.trim().slice(0, 64) || 'lesson',
    };
  }

  const nextState: LearnerRewardState = {
    ...current,
    trickyWords: nextTricky,
  };
  if (added > 0 || skipped > 0) {
    saveLearnerRewards(learnerId, nextState);
  }
  return { state: nextState, added, skipped };
}

export interface SrsForecastDay {
  dateKey: string;
  labelVi: string;
  labelEn: string;
  dueCount: number;
  isToday: boolean;
}

export function getSrsForecast7Days(learnerId: string): {
  days: SrsForecastDay[];
  dueTodayCount: number;
  avgEaseFactor: number;
  retentionRate: number;
  totalReviews: number;
} {
  const state = loadLearnerRewards(learnerId);
  const now = new Date();
  const startOfToday = new Date(
    now.getFullYear(),
    now.getMonth(),
    now.getDate()
  ).getTime();

  const days: SrsForecastDay[] = [];
  for (let offset = 0; offset < 7; offset += 1) {
    const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() + offset);
    const weekday = d.getDay();
    days.push({
      dateKey: formatLocalDateKey(d),
      labelVi: offset === 0 ? 'Hôm nay' : offset === 1 ? 'Mai' : (SHORT_DAY_VI[weekday] ?? `+${offset}d`),
      labelEn: offset === 0 ? 'Today' : offset === 1 ? 'Tmrw' : (SHORT_DAY_EN[weekday] ?? `+${offset}d`),
      dueCount: 0,
      isToday: offset === 0,
    });
  }

  let efSum = 0;
  let efCount = 0;
  let totalReps = 0;
  let totalLapses = 0;

  for (const entry of Object.values(state.trickyWords)) {
    if (!entry.term?.trim()) continue;
    efSum += entry.easeFactor ?? DEFAULT_SM2_EASE_FACTOR;
    efCount += 1;
    totalReps += entry.repetitions ?? 0;
    totalLapses += entry.lapses ?? 0;

    if (entry.masteredAt) continue;
    const dueMs = entry.nextReviewAt ? Date.parse(entry.nextReviewAt) : startOfToday;
    if (!Number.isFinite(dueMs) || dueMs <= startOfToday + 86_400_000 - 1) {
      days[0].dueCount += 1;
    } else {
      const diffDays = Math.floor((dueMs - startOfToday) / 86_400_000);
      if (diffDays >= 1 && diffDays < 7) {
        days[diffDays].dueCount += 1;
      }
    }
  }

  const totalReviews = totalReps + totalLapses;
  const retentionRate =
    totalReviews > 0 ? Math.round((totalReps / totalReviews) * 100) : 100;
  const avgEaseFactor =
    efCount > 0 ? Math.round((efSum / efCount) * 100) / 100 : DEFAULT_SM2_EASE_FACTOR;

  return {
    days,
    dueTodayCount: days[0]?.dueCount ?? 0,
    avgEaseFactor,
    retentionRate,
    totalReviews,
  };
}

export function formatNextReviewLabel(
  entry: TrickyWordEntry,
  isVi: boolean
): string {
  if (entry.masteredAt) {
    return isVi ? 'Đã thuộc' : 'Mastered';
  }
  if (!entry.nextReviewAt) {
    return isVi ? 'Ôn ngay hôm nay' : 'Due today';
  }
  const diffMs = Date.parse(entry.nextReviewAt) - Date.now();
  if (!Number.isFinite(diffMs) || diffMs <= 0) {
    return isVi ? 'Đến hạn ôn' : 'Due now';
  }
  const days = Math.ceil(diffMs / 86_400_000);
  if (days <= 1) return isVi ? 'Ôn vào ngày mai' : 'Due tomorrow';
  return isVi ? `Ôn lại sau ${days} ngày` : `Due in ${days}d`;
}

export function markTrickyWordMastered(
  learnerId: string,
  wordKey: string
): LearnerRewardState {
  const current = loadLearnerRewards(learnerId);
  const prev = current.trickyWords[wordKey];
  if (!prev) return current;
  const nowIso = new Date().toISOString();
  const nextReviewIso = new Date(Date.now() + 30 * 86_400_000).toISOString();
  const today = getTodayDateKey();
  const existingDay = current.dailyLog[today] ?? {
    dateKey: today,
    lessonsCompleted: 0,
    storiesRead: 0,
    wordsPracticed: 0,
  };
  const nextState: LearnerRewardState = {
    ...current,
    trickyWords: {
      ...current.trickyWords,
      [wordKey]: {
        ...prev,
        srsStage: 5,
        intervalDays: 30,
        repetitions: Math.max(3, (prev.repetitions ?? 0) + 1),
        nextReviewAt: nextReviewIso,
        masteredAt: nowIso,
        lastReviewedAt: nowIso,
      },
    },
    dailyLog: {
      ...current.dailyLog,
      [today]: {
        ...existingDay,
        wordsPracticed: existingDay.wordsPracticed + 1,
      },
    },
  };
  saveLearnerRewards(learnerId, nextState);
  return nextState;
}

export function restoreTrickyWordForReview(
  learnerId: string,
  wordKey: string
): LearnerRewardState {
  const current = loadLearnerRewards(learnerId);
  const prev = current.trickyWords[wordKey];
  if (!prev) return current;
  const nextState: LearnerRewardState = {
    ...current,
    trickyWords: {
      ...current.trickyWords,
      [wordKey]: {
        ...prev,
        srsStage: 0,
        intervalDays: 0,
        repetitions: 0,
        nextReviewAt: new Date().toISOString(),
        masteredAt: null,
      },
    },
  };
  saveLearnerRewards(learnerId, nextState);
  return nextState;
}

export function recordTrickyWordPractice(
  learnerId: string,
  wordKey: string
): LearnerRewardState {
  return reviewTrickyWord(learnerId, wordKey, 'again').state;
}

const GAME_SCORES_KEY_PREFIX = 'tm-lingo-game-scores-v1:';

export function loadGameBestScores(learnerId: string): Record<string, number> {
  if (typeof window === 'undefined' || !learnerId) return {};
  try {
    const raw = window.localStorage.getItem(
      `${GAME_SCORES_KEY_PREFIX}${learnerId}`
    );
    if (!raw) return {};
    const parsed = JSON.parse(raw) as Record<string, unknown>;
    const out: Record<string, number> = {};
    for (const [k, v] of Object.entries(parsed)) {
      if (typeof v === 'number' && Number.isFinite(v) && v > 0) {
        out[k] = Math.floor(v);
      }
    }
    return out;
  } catch {
    return {};
  }
}

export function recordGameBestScore(
  learnerId: string,
  gameId: string,
  score: number
): { best: number; isNewRecord: boolean; all: Record<string, number> } {
  const safeScore = Math.max(1, Math.floor(score));
  const current = loadGameBestScores(learnerId);
  const prev = current[gameId] ?? 0;
  const isNewRecord = safeScore > prev;
  const best = Math.max(prev, safeScore);
  const next = { ...current, [gameId]: best };
  if (typeof window !== 'undefined' && learnerId) {
    try {
      window.localStorage.setItem(
        `${GAME_SCORES_KEY_PREFIX}${learnerId}`,
        JSON.stringify(next)
      );
    } catch {
      // ignore quota errors
    }
  }
  return { best, isNewRecord, all: next };
}

export function computeLast7Days(
  learnerId: string,
  progressDates: string[] = []
): {
  days: Array<{
    dateKey: string;
    shortDay: string;
    active: boolean;
    lessons: number;
    stories: number;
    words: number;
  }>;
  streakDays: number;
  totalWords7d: number;
  activeDaysCount: number;
} {
  const rewards = loadLearnerRewards(learnerId);
  const progressDateSet = new Set(
    progressDates.map((iso) => iso.slice(0, 10)).filter(Boolean)
  );

  const days: Array<{
    dateKey: string;
    shortDay: string;
    active: boolean;
    lessons: number;
    stories: number;
    words: number;
  }> = [];

  for (let offset = 6; offset >= 0; offset -= 1) {
    const d = new Date();
    d.setDate(d.getDate() - offset);
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    const dateKey = `${y}-${m}-${day}`;
    const log = rewards.dailyLog[dateKey];
    const hasProgress = progressDateSet.has(dateKey);
    const lessons = log?.lessonsCompleted ?? (hasProgress ? 1 : 0);
    const stories = log?.storiesRead ?? 0;
    const words = log?.wordsPracticed ?? (hasProgress ? 3 : 0);
    const active = lessons > 0 || stories > 0;
    const weekdayIdx = d.getDay();
    const shortLabels = ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7'];
    days.push({
      dateKey,
      shortDay: shortLabels[weekdayIdx] ?? '',
      active,
      lessons,
      stories,
      words,
    });
  }

  let streakDays = 0;
  for (let i = days.length - 1; i >= 0; i -= 1) {
    if (days[i].active) {
      streakDays += 1;
    } else if (i === days.length - 1) {
      // Today hasn't finished yet; keep checking yesterday
      continue;
    } else {
      break;
    }
  }

  return {
    days,
    streakDays,
    totalWords7d: days.reduce((sum, d) => sum + d.words, 0),
    activeDaysCount: days.filter((d) => d.active).length,
  };
}

export interface ActivityDayPoint {
  dateKey: string;
  shortLabelVi: string;
  shortLabelEn: string;
  dayOfMonth: number;
  monthNumber: number;
  active: boolean;
  goalMet: boolean;
  isToday: boolean;
  lessons: number;
  stories: number;
  words: number;
  score: number;
}

export interface ActivityPeriodComparison {
  activeDaysCount: number;
  lessonsCount: number;
  storiesCount: number;
  wordsCount: number;
  totalScore: number;
}

export interface ActivityPeriodSummary {
  rangeDays: 7 | 30;
  startDateKey: string;
  endDateKey: string;
  days: ActivityDayPoint[];
  activeDaysCount: number;
  lessonsCount: number;
  storiesCount: number;
  wordsCount: number;
  totalScore: number;
  maxDayScore: number;
  avgDailyWords: number;
  consistencyPct: number;
  streakDays: number;
  bestDay: ActivityDayPoint | null;
  breakdown: {
    lessonsPct: number;
    storiesPct: number;
    wordsPct: number;
  };
  prevPeriod: ActivityPeriodComparison;
}

export function computeActivityRange(
  learnerId: string,
  rangeDays: 7 | 30,
  progressDates: string[] = []
): ActivityPeriodSummary {
  const rewards = loadLearnerRewards(learnerId);
  const progressDateSet = new Set(
    progressDates.map((iso) => iso.slice(0, 10)).filter(Boolean)
  );
  const goalMetSet = buildEffectiveGoalMetDateSet(rewards, false);
  const now = new Date();
  const baseDate = new Date(now.getFullYear(), now.getMonth(), now.getDate());

  const buildDayPoint = (offsetFromToday: number): ActivityDayPoint => {
    const d = new Date(baseDate);
    d.setDate(d.getDate() - offsetFromToday);
    const dateKey = formatLocalDateKey(d);
    const log = rewards.dailyLog[dateKey];
    const hasProgress = progressDateSet.has(dateKey);
    const lessons = log?.lessonsCompleted ?? (hasProgress ? 1 : 0);
    const stories = log?.storiesRead ?? 0;
    const words = log?.wordsPracticed ?? (hasProgress ? 3 : 0);
    const score = lessons * 3 + stories * 3 + words;
    const active = lessons > 0 || stories > 0 || words > 0;
    const weekday = d.getDay();

    return {
      dateKey,
      shortLabelVi: SHORT_DAY_VI[weekday] ?? '',
      shortLabelEn: SHORT_DAY_EN[weekday] ?? '',
      dayOfMonth: d.getDate(),
      monthNumber: d.getMonth() + 1,
      active,
      goalMet: goalMetSet.has(dateKey),
      isToday: offsetFromToday === 0,
      lessons,
      stories,
      words,
      score,
    };
  };

  const days: ActivityDayPoint[] = [];
  for (let offset = rangeDays - 1; offset >= 0; offset -= 1) {
    days.push(buildDayPoint(offset));
  }

  let prevActiveDays = 0;
  let prevLessons = 0;
  let prevStories = 0;
  let prevWords = 0;
  let prevScore = 0;
  for (let offset = rangeDays * 2 - 1; offset >= rangeDays; offset -= 1) {
    const pt = buildDayPoint(offset);
    if (pt.active) prevActiveDays += 1;
    prevLessons += pt.lessons;
    prevStories += pt.stories;
    prevWords += pt.words;
    prevScore += pt.score;
  }

  let streakDays = 0;
  for (let i = days.length - 1; i >= 0; i -= 1) {
    if (days[i].active) {
      streakDays += 1;
    } else if (i === days.length - 1) {
      continue;
    } else {
      break;
    }
  }

  const activeDaysCount = days.filter((d) => d.active).length;
  const lessonsCount = days.reduce((s, d) => s + d.lessons, 0);
  const storiesCount = days.reduce((s, d) => s + d.stories, 0);
  const wordsCount = days.reduce((s, d) => s + d.words, 0);
  const totalScore = days.reduce((s, d) => s + d.score, 0);
  const maxDayScore = Math.max(1, ...days.map((d) => d.score));
  const avgDailyWords =
    activeDaysCount > 0 ? Math.round((wordsCount / activeDaysCount) * 10) / 10 : 0;
  const consistencyPct = Math.round((activeDaysCount / rangeDays) * 100);

  let bestDay: ActivityDayPoint | null = null;
  for (const d of days) {
    if (d.score > 0 && (!bestDay || d.score >= bestDay.score)) {
      bestDay = d;
    }
  }

  const weightedLessons = lessonsCount * 3;
  const weightedStories = storiesCount * 3;
  const weightedWords = wordsCount;
  const weightedTotal = weightedLessons + weightedStories + weightedWords;
  const breakdown =
    weightedTotal > 0
      ? {
          lessonsPct: Math.round((weightedLessons / weightedTotal) * 100),
          storiesPct: Math.round((weightedStories / weightedTotal) * 100),
          wordsPct: Math.max(
            0,
            100 -
              Math.round((weightedLessons / weightedTotal) * 100) -
              Math.round((weightedStories / weightedTotal) * 100)
          ),
        }
      : { lessonsPct: 0, storiesPct: 0, wordsPct: 0 };

  return {
    rangeDays,
    startDateKey: days[0]?.dateKey ?? getTodayDateKey(),
    endDateKey: days[days.length - 1]?.dateKey ?? getTodayDateKey(),
    days,
    activeDaysCount,
    lessonsCount,
    storiesCount,
    wordsCount,
    totalScore,
    maxDayScore,
    avgDailyWords,
    consistencyPct,
    streakDays,
    bestDay,
    breakdown,
    prevPeriod: {
      activeDaysCount: prevActiveDays,
      lessonsCount: prevLessons,
      storiesCount: prevStories,
      wordsCount: prevWords,
      totalScore: prevScore,
    },
  };
}

export interface GoalStreakDay {
  dateKey: string;
  shortLabelVi: string;
  shortLabelEn: string;
  met: boolean;
  isToday: boolean;
}

export interface GoalStreakSummary {
  currentStreak: number;
  longestStreak: number;
  last7Days: GoalStreakDay[];
  nextMilestone: number;
  daysToMilestone: number;
}

const STREAK_MILESTONES = [3, 7, 14, 30, 60, 100];
const SHORT_DAY_VI = ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7'];
const SHORT_DAY_EN = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

function parseDateKeyToUtcDays(dateKey: string): number {
  const [y, m, d] = dateKey.split('-').map(Number);
  if (!y || !m || !d) return NaN;
  return Math.floor(Date.UTC(y, m - 1, d) / 86_400_000);
}

function computeLongestConsecutiveRun(dateKeys: string[]): number {
  if (dateKeys.length === 0) return 0;
  const uniqueDays = Array.from(
    new Set(dateKeys.map(parseDateKeyToUtcDays).filter((n) => Number.isFinite(n)))
  ).sort((a, b) => a - b);

  let best = 0;
  let run = 0;
  let prev = -Infinity;
  for (const dayNum of uniqueDays) {
    if (dayNum === prev + 1) {
      run += 1;
    } else {
      run = 1;
    }
    if (run > best) best = run;
    prev = dayNum;
  }
  return best;
}

function buildEffectiveGoalMetDateSet(
  state: LearnerRewardState,
  includeToday: boolean
): Set<string> {
  const set = new Set<string>([
    ...(state.goalMetDates ?? []),
    ...(state.streakFrozenDates ?? []),
  ]);
  // Backfill historical active days from dailyLog so existing learners retain continuity
  for (const [dateKey, entry] of Object.entries(state.dailyLog ?? {})) {
    if (
      /^\d{4}-\d{2}-\d{2}$/.test(dateKey) &&
      (entry.lessonsCompleted > 0 || entry.storiesRead > 0)
    ) {
      set.add(dateKey);
    }
  }
  if (includeToday) {
    set.add(getTodayDateKey());
  }
  return set;
}

export function recordDailyGoalMet(
  learnerId: string,
  dateKey: string = getTodayDateKey()
): LearnerRewardState {
  const current = loadLearnerRewards(learnerId);
  const updatedDates = Array.from(
    new Set([...(current.goalMetDates ?? []), dateKey])
  ).sort();

  const mergedSet = buildEffectiveGoalMetDateSet(
    { ...current, goalMetDates: updatedDates },
    false
  );
  const longest = Math.max(
    current.longestGoalStreak ?? 0,
    computeLongestConsecutiveRun(Array.from(mergedSet))
  );

  const nextState: LearnerRewardState = {
    ...current,
    goalMetDates: updatedDates,
    longestGoalStreak: longest,
  };
  saveLearnerRewards(learnerId, nextState);
  return nextState;
}

export function computeGoalStreak(
  learnerId: string,
  options: { includeToday?: boolean } = {}
): GoalStreakSummary {
  const state = loadLearnerRewards(learnerId);
  const includeToday = Boolean(options.includeToday);
  const metSet = buildEffectiveGoalMetDateSet(state, includeToday);

  const now = new Date();
  const todayKey = formatLocalDateKey(now);

  // Count consecutive days ending today (or ending yesterday if today isn't met yet)
  let currentStreak = 0;
  const cursor = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  if (metSet.has(todayKey)) {
    while (metSet.has(formatLocalDateKey(cursor))) {
      currentStreak += 1;
      cursor.setDate(cursor.getDate() - 1);
    }
  } else {
    cursor.setDate(cursor.getDate() - 1);
    while (metSet.has(formatLocalDateKey(cursor))) {
      currentStreak += 1;
      cursor.setDate(cursor.getDate() - 1);
    }
  }

  const longestStreak = Math.max(
    state.longestGoalStreak ?? 0,
    currentStreak,
    computeLongestConsecutiveRun(Array.from(metSet))
  );

  const last7Days: GoalStreakDay[] = [];
  for (let offset = 6; offset >= 0; offset -= 1) {
    const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() - offset);
    const key = formatLocalDateKey(d);
    const weekday = d.getDay();
    last7Days.push({
      dateKey: key,
      shortLabelVi: SHORT_DAY_VI[weekday] ?? '',
      shortLabelEn: SHORT_DAY_EN[weekday] ?? '',
      met: metSet.has(key),
      isToday: offset === 0,
    });
  }

  const nextMilestone =
    STREAK_MILESTONES.find((m) => m > currentStreak) ??
    Math.ceil((currentStreak + 1) / 50) * 50;
  const daysToMilestone = Math.max(0, nextMilestone - currentStreak);

  return {
    currentStreak,
    longestStreak,
    last7Days,
    nextMilestone,
    daysToMilestone,
  };
}

export type AchievementIconKey =
  | 'starter'
  | 'streak3'
  | 'streak7'
  | 'bookworm'
  | 'wordMaster'
  | 'vocab30'
  | 'collector'
  | 'lessons5';

export interface AchievementBadge {
  id: string;
  icon: AchievementIconKey;
  tone: 'sky' | 'orange' | 'amber' | 'emerald' | 'violet' | 'rose';
  titleVi: string;
  titleEn: string;
  descriptionVi: string;
  descriptionEn: string;
  current: number;
  target: number;
  unlocked: boolean;
}

export interface LearnerAchievementsSummary {
  achievements: AchievementBadge[];
  unlockedCount: number;
  totalCount: number;
  totalLessons: number;
  totalStories: number;
  totalWords: number;
  masteredWords: number;
  longestStreak: number;
}

export function computeLearnerAchievements(
  learnerId: string
): LearnerAchievementsSummary {
  const state = loadLearnerRewards(learnerId);
  const streakSummary = computeGoalStreak(learnerId);
  const logs = Object.values(state.dailyLog ?? {});

  const totalLessons = logs.reduce(
    (sum, entry) => sum + (entry.lessonsCompleted ?? 0),
    0
  );
  const totalStories = logs.reduce(
    (sum, entry) => sum + (entry.storiesRead ?? 0),
    0
  );
  const totalWords = logs.reduce(
    (sum, entry) => sum + (entry.wordsPracticed ?? 0),
    0
  );
  const masteredWords = Object.values(state.trickyWords ?? {}).filter((w) =>
    Boolean(w.masteredAt)
  ).length;
  const unlockedStickers = state.unlockedStickerIds.length;
  const longestStreak = Math.max(
    streakSummary.longestStreak,
    streakSummary.currentStreak
  );

  const raw: Array<Omit<AchievementBadge, 'unlocked'>> = [
    {
      id: 'badge-first-lesson',
      icon: 'starter',
      tone: 'sky',
      titleVi: 'Khởi đầu rực rỡ',
      titleEn: 'Bright Starter',
      descriptionVi: 'Hoàn thành bài học đầu tiên trên TM-Lingo',
      descriptionEn: 'Complete your very first learning session',
      current: Math.min(1, totalLessons),
      target: 1,
    },
    {
      id: 'badge-streak-3',
      icon: 'streak3',
      tone: 'orange',
      titleVi: 'Chuỗi 3 ngày chăm chỉ',
      titleEn: '3-Day Goal Streak',
      descriptionVi: 'Đạt mục tiêu học tập 3 ngày liên tiếp',
      descriptionEn: 'Meet your daily learning goal 3 days in a row',
      current: Math.min(3, longestStreak),
      target: 3,
    },
    {
      id: 'badge-bookworm',
      icon: 'bookworm',
      tone: 'emerald',
      titleVi: 'Mọt sách nhí',
      titleEn: 'Little Bookworm',
      descriptionVi: 'Đọc trọn vẹn 3 câu chuyện song ngữ',
      descriptionEn: 'Finish reading 3 bilingual storybooks',
      current: Math.min(3, totalStories),
      target: 3,
    },
    {
      id: 'badge-word-master',
      icon: 'wordMaster',
      tone: 'violet',
      titleVi: 'Chiến binh ôn từ',
      titleEn: 'Word Champion',
      descriptionVi: 'Đánh dấu thuộc 5 từ trong Ôn tập từ khó',
      descriptionEn: 'Master 5 tricky words in Smart Word Review',
      current: Math.min(5, masteredWords),
      target: 5,
    },
    {
      id: 'badge-vocab-30',
      icon: 'vocab30',
      tone: 'amber',
      titleVi: 'Kho báu từ vựng',
      titleEn: 'Vocabulary Explorer',
      descriptionVi: 'Luyện tập tích lũy 30 lượt từ vựng',
      descriptionEn: 'Practice 30 vocabulary terms across lessons & stories',
      current: Math.min(30, totalWords),
      target: 30,
    },
    {
      id: 'badge-lessons-5',
      icon: 'lessons5',
      tone: 'sky',
      titleVi: 'Ngôi sao siêng năng',
      titleEn: 'Steady Study Star',
      descriptionVi: 'Hoàn thành 5 bài học từ vựng hoặc trò chơi',
      descriptionEn: 'Complete 5 vocabulary lessons or mini-games',
      current: Math.min(5, totalLessons),
      target: 5,
    },
    {
      id: 'badge-collector',
      icon: 'collector',
      tone: 'rose',
      titleVi: 'Nhà sưu tập Sticker',
      titleEn: 'Sticker Collector',
      descriptionVi: 'Mở khóa 4 nhãn dán khác nhau trong bộ sưu tập',
      descriptionEn: 'Unlock 4 different stickers in your collection',
      current: Math.min(4, unlockedStickers),
      target: 4,
    },
    {
      id: 'badge-streak-7',
      icon: 'streak7',
      tone: 'orange',
      titleVi: 'Ngọn lửa 7 ngày',
      titleEn: '7-Day Unstoppable',
      descriptionVi: 'Duy trì chuỗi học tập 7 ngày liên tiếp',
      descriptionEn: 'Keep your learning streak alive for 7 days straight',
      current: Math.min(7, longestStreak),
      target: 7,
    },
  ];

  const achievements: AchievementBadge[] = raw.map((item) => ({
    ...item,
    unlocked: item.current >= item.target,
  }));

  return {
    achievements,
    unlockedCount: achievements.filter((a) => a.unlocked).length,
    totalCount: achievements.length,
    totalLessons,
    totalStories,
    totalWords,
    masteredWords,
    longestStreak,
  };
}

// ---------- Daily Quests, Streak Freeze, Express Session & Placement ----------

export type DailyQuestId = 'quest-lesson' | 'quest-words' | 'quest-story';

export interface DailyQuestItem {
  id: DailyQuestId;
  titleVi: string;
  titleEn: string;
  subtitleVi: string;
  subtitleEn: string;
  current: number;
  target: number;
  completed: boolean;
  claimed: boolean;
  actionType: 'express' | 'srs' | 'story';
}

export interface DailyQuestsSummary {
  dateKey: string;
  quests: DailyQuestItem[];
  completedCount: number;
  claimedCount: number;
  allClaimedBonusReady: boolean;
  allClaimedBonusClaimed: boolean;
  streakFreezes: number;
  maxStreakFreezes: number;
  canFreezeYesterday: boolean;
  yesterdayDateKey: string;
  yesterdayFrozen: boolean;
  expressSessionsCompleted: number;
  placementResult: PlacementAssessmentResult | null;
}

function getOffsetDateKey(daysOffset: number): string {
  const d = new Date();
  d.setDate(d.getDate() + daysOffset);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function computeDailyQuests(learnerId: string): DailyQuestsSummary {
  const state = loadLearnerRewards(learnerId);
  const todayKey = getTodayDateKey();
  const yesterdayKey = getOffsetDateKey(-1);
  const twoDaysAgoKey = getOffsetDateKey(-2);
  const todayLog = state.dailyLog[todayKey] ?? {
    dateKey: todayKey,
    lessonsCompleted: 0,
    storiesRead: 0,
    wordsPracticed: 0,
  };
  const claimedSet = new Set(state.claimedQuestDates?.[todayKey] ?? []);

  const lessonsCount = todayLog.lessonsCompleted;
  const wordsCount = todayLog.wordsPracticed;
  const storyOrExtraCount = Math.min(
    1,
    todayLog.storiesRead + (todayLog.lessonsCompleted >= 2 ? 1 : 0)
  );

  const quests: DailyQuestItem[] = [
    {
      id: 'quest-lesson',
      titleVi: 'Hoàn thành 1 bài học hoặc Học nhanh 5 phút',
      titleEn: 'Finish 1 lesson or 5-min Express session',
      subtitleVi: 'Mở khóa tiến độ chặng mới trên lộ trình',
      subtitleEn: 'Advance along your visual learning path',
      current: Math.min(1, lessonsCount),
      target: 1,
      completed: lessonsCount >= 1,
      claimed: claimedSet.has('quest-lesson'),
      actionType: 'express',
    },
    {
      id: 'quest-words',
      titleVi: 'Luyện tập 5 lượt từ vựng hoặc ôn SRS',
      titleEn: 'Practice 5 words or review SRS cards',
      subtitleVi: 'Củng cố trí nhớ dài hạn qua thẻ & mini-game',
      subtitleEn: 'Strengthen long-term recall via cards & games',
      current: Math.min(5, wordsCount),
      target: 5,
      completed: wordsCount >= 5,
      claimed: claimedSet.has('quest-words'),
      actionType: 'srs',
    },
    {
      id: 'quest-story',
      titleVi: 'Đọc 1 truyện song ngữ hoặc hoàn thành bài thứ 2',
      titleEn: 'Read 1 bilingual story or finish a 2nd lesson',
      subtitleVi: 'Mở rộng ngữ cảnh tự nhiên và luyện nghe',
      subtitleEn: 'Build natural reading & listening context',
      current: storyOrExtraCount,
      target: 1,
      completed: storyOrExtraCount >= 1,
      claimed: claimedSet.has('quest-story'),
      actionType: 'story',
    },
  ];

  const completedCount = quests.filter((q) => q.completed).length;
  const claimedCount = quests.filter((q) => q.claimed).length;
  const allClaimedBonusClaimed = claimedSet.has('quest-daily-chest');
  const allClaimedBonusReady = completedCount === quests.length && !allClaimedBonusClaimed;

  const metSet = buildEffectiveGoalMetDateSet(state, false);
  const streakFreezes = state.streakFreezes ?? 1;
  const yesterdayFrozen = (state.streakFrozenDates ?? []).includes(yesterdayKey);
  const canFreezeYesterday =
    streakFreezes > 0 &&
    !metSet.has(yesterdayKey) &&
    metSet.has(twoDaysAgoKey);

  return {
    dateKey: todayKey,
    quests,
    completedCount,
    claimedCount,
    allClaimedBonusReady,
    allClaimedBonusClaimed,
    streakFreezes,
    maxStreakFreezes: 3,
    canFreezeYesterday,
    yesterdayDateKey: yesterdayKey,
    yesterdayFrozen,
    expressSessionsCompleted: state.expressSessionsCompleted ?? 0,
    placementResult: state.placementResult ?? null,
  };
}

export function claimDailyQuestReward(
  learnerId: string,
  questId: DailyQuestId | 'quest-daily-chest'
): {
  state: LearnerRewardState;
  earnedFreeze: boolean;
  unlockedSticker: StickerDefinition | null;
} {
  const current = loadLearnerRewards(learnerId);
  const todayKey = getTodayDateKey();
  const prevClaimed = current.claimedQuestDates?.[todayKey] ?? [];
  if (prevClaimed.includes(questId)) {
    return { state: current, earnedFreeze: false, unlockedSticker: null };
  }

  const nextClaimed = Array.from(new Set([...prevClaimed, questId]));
  let nextFreezes = current.streakFreezes ?? 1;
  let earnedFreeze = false;
  let unlockedSticker: StickerDefinition | null = null;
  let unlockedStickerIds = current.unlockedStickerIds;

  if (questId === 'quest-daily-chest') {
    if (nextFreezes < 3) {
      nextFreezes += 1;
      earnedFreeze = true;
    }
    const nextLocked = STICKER_CATALOG.find(
      (s) => !current.unlockedStickerIds.includes(s.id)
    );
    if (nextLocked) {
      unlockedSticker = nextLocked;
      unlockedStickerIds = Array.from(
        new Set([...current.unlockedStickerIds, nextLocked.id])
      );
    }
  }

  const nextState: LearnerRewardState = {
    ...current,
    unlockedStickerIds,
    streakFreezes: nextFreezes,
    claimedQuestDates: {
      ...(current.claimedQuestDates ?? {}),
      [todayKey]: nextClaimed,
    },
  };
  saveLearnerRewards(learnerId, nextState);
  return { state: nextState, earnedFreeze, unlockedSticker };
}

export function activateStreakFreezeForYesterday(
  learnerId: string
): { applied: boolean; state: LearnerRewardState } {
  const current = loadLearnerRewards(learnerId);
  const freezes = current.streakFreezes ?? 1;
  const yesterdayKey = getOffsetDateKey(-1);
  if (freezes <= 0) {
    return { applied: false, state: current };
  }
  const existingFrozen = current.streakFrozenDates ?? [];
  if (existingFrozen.includes(yesterdayKey)) {
    return { applied: false, state: current };
  }

  const updatedFrozen = Array.from(new Set([...existingFrozen, yesterdayKey])).sort();
  const nextState: LearnerRewardState = {
    ...current,
    streakFreezes: Math.max(0, freezes - 1),
    streakFrozenDates: updatedFrozen,
  };
  saveLearnerRewards(learnerId, nextState);
  return { applied: true, state: nextState };
}

export function recordExpressSessionComplete(
  learnerId: string,
  wordsPracticed: number
): LearnerRewardState {
  const current = loadLearnerRewards(learnerId);
  const today = getTodayDateKey();
  const existing = current.dailyLog[today] ?? {
    dateKey: today,
    lessonsCompleted: 0,
    storiesRead: 0,
    wordsPracticed: 0,
  };
  const nextState: LearnerRewardState = {
    ...current,
    expressSessionsCompleted: (current.expressSessionsCompleted ?? 0) + 1,
    dailyLog: {
      ...current.dailyLog,
      [today]: {
        dateKey: today,
        lessonsCompleted: existing.lessonsCompleted + 1,
        storiesRead: existing.storiesRead,
        wordsPracticed: existing.wordsPracticed + Math.max(1, wordsPracticed),
      },
    },
  };
  saveLearnerRewards(learnerId, nextState);
  return nextState;
}

export function savePlacementResult(
  learnerId: string,
  result: Omit<PlacementAssessmentResult, 'completedAt'>
): LearnerRewardState {
  const current = loadLearnerRewards(learnerId);
  const nextState: LearnerRewardState = {
    ...current,
    placementResult: {
      ...result,
      completedAt: new Date().toISOString(),
    },
  };
  saveLearnerRewards(learnerId, nextState);
  return nextState;
}

// ---------- Weekly Parent Missions & Family Rewards ----------

export function listWeeklyMissions(learnerId: string): WeeklyParentMission[] {
  return loadLearnerRewards(learnerId).weeklyMissions ?? [];
}

export function createWeeklyMission(
  learnerId: string,
  input: {
    title: string;
    kind: WeeklyParentMission['kind'];
    targetPackageId?: string;
    targetCount: number;
    rewardText: string;
    daysValid?: number;
  }
): LearnerRewardState {
  const current = loadLearnerRewards(learnerId);
  const dueDateKey = getOffsetDateKey(Math.max(1, Math.min(30, input.daysValid ?? 7)));
  const mission: WeeklyParentMission = {
    id: `wm-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
    title: input.title.trim().slice(0, 120),
    kind: input.kind,
    targetPackageId: input.targetPackageId?.trim() || undefined,
    targetCount: Math.max(1, Math.floor(input.targetCount)),
    rewardText: input.rewardText.trim().slice(0, 100),
    createdAt: new Date().toISOString(),
    dueDateKey,
    rewardDeliveredAt: null,
  };
  const nextState: LearnerRewardState = {
    ...current,
    weeklyMissions: [mission, ...(current.weeklyMissions ?? [])].slice(0, 12),
  };
  saveLearnerRewards(learnerId, nextState);
  return nextState;
}

export function deleteWeeklyMission(
  learnerId: string,
  missionId: string
): LearnerRewardState {
  const current = loadLearnerRewards(learnerId);
  const nextState: LearnerRewardState = {
    ...current,
    weeklyMissions: (current.weeklyMissions ?? []).filter((m) => m.id !== missionId),
  };
  saveLearnerRewards(learnerId, nextState);
  return nextState;
}

export function toggleWeeklyMissionDelivered(
  learnerId: string,
  missionId: string
): LearnerRewardState {
  const current = loadLearnerRewards(learnerId);
  const nextState: LearnerRewardState = {
    ...current,
    weeklyMissions: (current.weeklyMissions ?? []).map((m) =>
      m.id === missionId
        ? {
            ...m,
            rewardDeliveredAt: m.rewardDeliveredAt
              ? null
              : new Date().toISOString(),
          }
        : m
    ),
  };
  saveLearnerRewards(learnerId, nextState);
  return nextState;
}

export function computeWeeklyMissionProgress(
  learnerId: string,
  mission: WeeklyParentMission,
  progressRecords: Array<{
    learnerId: string;
    lessonId: string;
    completed: boolean;
    completedActivityIds: string[];
    totalActivities: number;
  }>
): { current: number; target: number; pct: number; completed: boolean } {
  const state = loadLearnerRewards(learnerId);
  const startKey = mission.createdAt.slice(0, 10);

  if (mission.kind === 'package' && mission.targetPackageId) {
    const matched = progressRecords.find(
      (r) =>
        r.learnerId === learnerId &&
        (r.lessonId === mission.targetPackageId ||
          r.lessonId.includes(mission.targetPackageId!)) &&
        (r.completed ||
          (r.totalActivities > 0 &&
            r.completedActivityIds.length >= r.totalActivities))
    );
    const done = Boolean(matched);
    return {
      current: done ? 1 : 0,
      target: 1,
      pct: done ? 100 : 0,
      completed: done,
    };
  }

  let total = 0;
  for (const [dateKey, entry] of Object.entries(state.dailyLog ?? {})) {
    if (dateKey < startKey || dateKey > mission.dueDateKey) continue;
    if (mission.kind === 'stories') {
      total += entry.storiesRead ?? 0;
    } else if (mission.kind === 'words') {
      total += entry.wordsPracticed ?? 0;
    }
  }

  const target = Math.max(1, mission.targetCount);
  const current = Math.min(target, total);
  return {
    current,
    target,
    pct: Math.min(100, Math.round((current / target) * 100)),
    completed: current >= target,
  };
}




