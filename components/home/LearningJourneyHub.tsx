'use client';

import { useMemo, useState } from 'react';
import {
  ArrowRight,
  Award,
  BookOpen,
  Check,
  Compass,
  Gamepad2,
  Gift,
  Play,
  Shield,
  Sparkles,
  Zap,
} from 'lucide-react';
import type {
  LearnerProfile,
  LearningPackageSummary,
  LessonProgressRecord,
} from '@/packages/contracts/types';
import {
  activateStreakFreezeForYesterday,
  claimDailyQuestReward,
  computeDailyQuests,
  computeWeeklyMissionProgress,
  listWeeklyMissions,
  type DailyQuestId,
} from '@/lib/learnerRewards';
import { playCelebrationFanfare, playSuccessChime } from '@/lib/audio/soundEffects';
import { Button } from '@/components/tm-ui/Button';

interface LearningJourneyHubProps {
  learner: LearnerProfile;
  packages: LearningPackageSummary[];
  progressRecords: LessonProgressRecord[];
  interfaceLocale: string;
  rewardsTick: number;
  onStartPackage: (packageId: string) => void;
  onOpenExpressSession: (targetPackage: LearningPackageSummary | null) => void;
  onOpenPlacementTest: () => void;
  onOpenWordReview: () => void;
  onOpenStories: () => void;
  onOpenGames: () => void;
  onOpenStickerBook: () => void;
}

export function LearningJourneyHub({
  learner,
  packages,
  progressRecords,
  interfaceLocale,
  rewardsTick,
  onStartPackage,
  onOpenExpressSession,
  onOpenPlacementTest,
  onOpenWordReview,
  onOpenStories,
  onOpenGames,
  onOpenStickerBook,
}: LearningJourneyHubProps) {
  const isVi = interfaceLocale === 'vi';
  const [toastText, setToastText] = useState<string | null>(null);

  const questsSummary = useMemo(() => {
    void rewardsTick;
    return computeDailyQuests(learner.id);
  }, [learner.id, rewardsTick]);

  const activeParentMissions = useMemo(() => {
    void rewardsTick;
    return listWeeklyMissions(learner.id)
      .filter((m) => !m.rewardDeliveredAt)
      .slice(0, 2)
      .map((mission) => ({
        mission,
        progress: computeWeeklyMissionProgress(
          learner.id,
          mission,
          progressRecords
        ),
      }));
  }, [learner.id, progressRecords, rewardsTick]);

  // Filter curriculum path for the learner's active age band (fallback to all if none)
  const ageBandPackages = useMemo(() => {
    const matched = packages.filter((p) => p.ageBand.includes(learner.ageBand));
    return matched.length > 0 ? matched : packages.slice(0, 5);
  }, [packages, learner.ageBand]);

  // Map completed package IDs from real lesson progress records
  const completedPackageIds = useMemo(() => {
    const set = new Set<string>();
    for (const rec of progressRecords) {
      if (rec.learnerId !== learner.id) continue;
      if (
        rec.completed ||
        (rec.totalActivities > 0 &&
          rec.completedActivityIds.length >= rec.totalActivities)
      ) {
        set.add(rec.lessonId);
        // Also match if lessonId contains package id
        for (const pkg of ageBandPackages) {
          if (rec.lessonId === pkg.id || rec.lessonId.includes(pkg.id)) {
            set.add(pkg.id);
          }
        }
      }
    }
    return set;
  }, [progressRecords, learner.id, ageBandPackages]);

  const pathNodes = useMemo(() => {
    let foundCurrent = false;
    return ageBandPackages.map((pkg, idx) => {
      const done = completedPackageIds.has(pkg.id);
      let status: 'completed' | 'current' | 'upcoming' = 'upcoming';
      if (done) {
        status = 'completed';
      } else if (!foundCurrent) {
        status = 'current';
        foundCurrent = true;
      }
      return {
        pkg,
        index: idx + 1,
        status,
        title:
          pkg.titles[interfaceLocale] ||
          pkg.titles.vi ||
          pkg.titles.en ||
          pkg.id,
        description:
          pkg.summaries[interfaceLocale] ||
          pkg.summaries.vi ||
          pkg.summaries.en ||
          '',
      };
    });
  }, [ageBandPackages, completedPackageIds, interfaceLocale]);

  const nextTargetNode =
    pathNodes.find((n) => n.status === 'current') ?? pathNodes[0] ?? null;

  const completedUnitsCount = pathNodes.filter(
    (n) => n.status === 'completed'
  ).length;

  const pathCompletionPct =
    pathNodes.length > 0
      ? Math.round((completedUnitsCount / pathNodes.length) * 100)
      : 0;

  const handleClaimQuest = (questId: DailyQuestId | 'quest-daily-chest') => {
    const res = claimDailyQuestReward(learner.id, questId);
    if (questId === 'quest-daily-chest') {
      playCelebrationFanfare();
      if (res.earnedFreeze && res.unlockedSticker) {
        setToastText(
          isVi
            ? `Đã nhận +1 Lá chắn chuỗi & mở khóa sticker “${res.unlockedSticker.labelVi}”!`
            : `Claimed +1 Streak Freeze & unlocked “${res.unlockedSticker.labelEn}”!`
        );
      } else if (res.earnedFreeze) {
        setToastText(
          isVi
            ? 'Đã nhận rương thưởng ngày: +1 Lá chắn bảo vệ chuỗi!'
            : 'Daily Chest claimed: +1 Streak Freeze shield!'
        );
      } else if (res.unlockedSticker) {
        setToastText(
          isVi
            ? `Đã mở khóa sticker thưởng: “${res.unlockedSticker.labelVi}”!`
            : `Unlocked bonus sticker: “${res.unlockedSticker.labelEn}”!`
        );
      } else {
        setToastText(
          isVi
            ? 'Đã nhận trọn bộ thưởng Nhiệm vụ hôm nay!'
            : 'All daily quest rewards claimed!'
        );
      }
    } else {
      playSuccessChime();
      setToastText(
        isVi
          ? 'Đã đánh dấu hoàn thành nhiệm vụ!'
          : 'Quest milestone claimed!'
      );
    }
  };

  const handleActivateFreeze = () => {
    const res = activateStreakFreezeForYesterday(learner.id);
    if (res.applied) {
      playSuccessChime();
      setToastText(
        isVi
          ? 'Đã kích hoạt Lá chắn chuỗi bảo vệ ngày hôm qua!'
          : 'Streak Freeze activated to protect yesterday!'
      );
    }
  };

  const handleQuestQuickAction = (actionType: 'express' | 'srs' | 'story') => {
    if (actionType === 'express') {
      onOpenExpressSession(nextTargetNode?.pkg ?? null);
    } else if (actionType === 'srs') {
      onOpenWordReview();
    } else {
      onOpenStories();
    }
  };

  const placement = questsSummary.placementResult;

  return (
    <section
      aria-label={
        isVi
          ? 'Lộ trình học tập & Nhiệm vụ hằng ngày'
          : 'Learning Journey & Daily Quests'
      }
      className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch"
    >
      {/* Left Hero Bento Tile (7 cols): Visual Learning Path + 5-Min Express + Placement */}
      <div className="lg:col-span-7 surface-card rounded-2xl p-5 sm:p-6 flex flex-col justify-between gap-5">
        <div className="space-y-4">
          {/* Header & Primary/Secondary CTAs */}
          <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3 pb-4 border-b border-hairline">
            <div className="space-y-1 min-w-0">
              <div className="flex flex-wrap items-center gap-2 text-xs text-subtle tabular-nums">
                <span>
                  {isVi
                    ? `Lộ trình nhóm ${learner.ageBand} tuổi`
                    : `Ages ${learner.ageBand} learning path`}
                </span>
                <span aria-hidden="true">·</span>
                <span>
                  {completedUnitsCount}/{pathNodes.length}{' '}
                  {isVi ? 'chặng hoàn thành' : 'units completed'} ({pathCompletionPct}%)
                </span>
                {placement && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span className="font-semibold text-accent">
                      CEFR {placement.cefrLevel}
                    </span>
                  </>
                )}
              </div>
              <h2 className="text-lg sm:text-xl font-bold text-strong tracking-tight">
                {isVi
                  ? 'Bản đồ lộ trình học theo chặng'
                  : 'Guided Learning Path'}
              </h2>
            </div>

            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <Button
                variant="primary"
                size="lg"
                icon={<Zap className="w-4 h-4" />}
                onClick={() => onOpenExpressSession(nextTargetNode?.pkg ?? null)}
              >
                {isVi ? 'Học nhanh 5 phút' : '5-Min Express'}
              </Button>
              <Button
                variant="secondary"
                size="lg"
                icon={<Compass className="w-4 h-4" />}
                onClick={onOpenPlacementTest}
              >
                {placement
                  ? isVi
                    ? 'Đo lại trình độ'
                    : 'Retake Level Check'
                  : isVi
                    ? 'Xếp lớp 3 phút'
                    : '3-Min Level Check'}
              </Button>
            </div>
          </div>

          {/* Connected Step-by-Step Journey Rail */}
          <div className="space-y-2.5">
            {pathNodes.slice(0, 6).map((node, idx) => {
              const isCurrent = node.status === 'current';
              const isDone = node.status === 'completed';
              const isLast = idx === Math.min(pathNodes.length, 6) - 1;

              return (
                <div key={node.pkg.id} className="relative flex items-stretch gap-3.5">
                  {/* Vertical milestone track */}
                  <div className="flex flex-col items-center pt-1.5 shrink-0">
                    <div
                      className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold tabular-nums border transition-colors ${
                        isDone
                          ? 'bg-accent-solid border-accent text-white'
                          : isCurrent
                            ? 'bg-accent-soft border-accent text-accent'
                            : 'surface-muted border-hairline text-subtle'
                      }`}
                    >
                      {isDone ? (
                        <Check className="w-3.5 h-3.5" aria-hidden="true" />
                      ) : (
                        node.index
                      )}
                    </div>
                    {!isLast && (
                      <div
                        className={`w-px flex-1 my-1 ${
                          isDone ? 'bg-accent-solid opacity-45' : 'border-l border-hairline'
                        }`}
                      />
                    )}
                  </div>

                  {/* Step content row */}
                  <div
                    className={`flex-1 min-w-0 rounded-xl px-3.5 py-2.5 border transition-colors flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 ${
                      isCurrent
                        ? 'surface-selected'
                        : 'border-hairline surface-muted hover:border-hairline-strong'
                    }`}
                  >
                    <div className="min-w-0 space-y-0.5">
                      <div className="flex items-center gap-2 text-xs text-subtle tabular-nums">
                        <span className="font-semibold text-strong truncate text-sm">
                          {node.title}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span className="whitespace-nowrap">
                          {isDone
                            ? isVi
                              ? 'Đã xong'
                              : 'Completed'
                            : isCurrent
                              ? isVi
                                ? 'Chặng tiếp theo'
                                : 'Up next'
                              : isVi
                                ? `Chặng ${node.index}`
                                : `Stage ${node.index}`}
                        </span>
                      </div>
                      {node.description && (
                        <p className="text-xs text-muted line-clamp-1">
                          {node.description}
                        </p>
                      )}
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      <Button
                        variant={isCurrent ? 'primary' : 'secondary'}
                        size="sm"
                        icon={<Play className="w-3.5 h-3.5" />}
                        onClick={() => onStartPackage(node.pkg.id)}
                      >
                        {isDone
                          ? isVi
                            ? 'Ôn lại'
                            : 'Review'
                          : isVi
                            ? 'Học ngay'
                            : 'Start'}
                      </Button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Footer quick links across the learning loop */}
        <div className="pt-3 border-t border-hairline flex flex-wrap items-center justify-between gap-2 text-xs text-subtle">
          <span className="tabular-nums">
            {isVi
              ? `Chu trình chuẩn: Học từ → Đọc truyện → Chơi Mini-Game → Sưu tập Sticker`
              : `Loop: Learn unit → Bilingual story → Mini-games → Stickers`}
          </span>
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={onOpenStories}
              className="inline-flex items-center gap-1 font-medium text-muted hover:text-strong transition-colors cursor-pointer"
            >
              <BookOpen className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{isVi ? 'Truyện' : 'Stories'}</span>
            </button>
            <button
              type="button"
              onClick={onOpenGames}
              className="inline-flex items-center gap-1 font-medium text-muted hover:text-strong transition-colors cursor-pointer"
            >
              <Gamepad2 className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{isVi ? 'Game' : 'Games'}</span>
            </button>
            <button
              type="button"
              onClick={onOpenStickerBook}
              className="inline-flex items-center gap-1 font-medium text-muted hover:text-strong transition-colors cursor-pointer"
            >
              <Award className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{isVi ? 'Sticker' : 'Stickers'}</span>
            </button>
          </div>
        </div>
      </div>

      {/* Right Bento Tile (5 cols): Daily Quests + Streak Freeze Shield */}
      <div className="lg:col-span-5 surface-card rounded-2xl p-5 sm:p-6 flex flex-col justify-between gap-5">
        <div className="space-y-4">
          <div className="flex items-start justify-between gap-3 pb-4 border-b border-hairline">
            <div className="space-y-1">
              <p className="text-xs text-subtle tabular-nums">
                {questsSummary.completedCount}/{questsSummary.quests.length}{' '}
                {isVi ? 'nhiệm vụ hoàn thành hôm nay' : 'quests done today'} ·{' '}
                {questsSummary.expressSessionsCompleted}{' '}
                {isVi ? 'phiên 5 phút' : 'express runs'}
              </p>
              <h2 className="text-lg sm:text-xl font-bold text-strong tracking-tight">
                {isVi ? 'Nhiệm vụ hằng ngày' : 'Daily Quests'}
              </h2>
            </div>

            <div
              className="text-right tabular-nums shrink-0"
              title={
                isVi
                  ? 'Lá chắn bảo vệ chuỗi ngày học khi bận rộn'
                  : 'Shields protect your streak if you miss a day'
              }
            >
              <p className="text-xs font-semibold text-strong inline-flex items-center gap-1">
                <Shield className="w-3.5 h-3.5 text-accent" aria-hidden="true" />
                <span>
                  {questsSummary.streakFreezes}/{questsSummary.maxStreakFreezes}
                </span>
              </p>
              <p className="text-[11px] text-subtle">
                {isVi ? 'Lá chắn chuỗi' : 'Streak freeze'}
              </p>
            </div>
          </div>

          {/* Active Weekly Parent Mission(s) assigned by Mom/Dad */}
          {activeParentMissions.length > 0 && (
            <div className="space-y-2">
              {activeParentMissions.map(({ mission, progress }) => (
                <div
                  key={mission.id}
                  className="p-3.5 rounded-xl border border-hairline surface-muted space-y-2"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0 space-y-0.5">
                      <p className="text-[11px] font-semibold text-accent">
                        {isVi ? 'Nhiệm vụ tuần từ bố mẹ' : 'Parent Weekly Mission'}
                      </p>
                      <p className="text-xs font-bold text-strong truncate">
                        {mission.title}
                      </p>
                      <p className="text-[11px] text-muted truncate">
                        {isVi ? 'Thưởng:' : 'Reward:'} {mission.rewardText}
                      </p>
                    </div>
                    <Button
                      variant={progress.completed ? 'secondary' : 'primary'}
                      size="sm"
                      onClick={() => {
                        if (mission.kind === 'package' && mission.targetPackageId) {
                          onStartPackage(mission.targetPackageId);
                        } else if (mission.kind === 'stories') {
                          onOpenStories();
                        } else {
                          onOpenWordReview();
                        }
                      }}
                    >
                      {progress.completed
                        ? isVi
                          ? 'Hoàn thành!'
                          : 'Done!'
                        : isVi
                          ? 'Làm ngay'
                          : 'Start'}
                    </Button>
                  </div>
                  <div className="flex items-center gap-2 tabular-nums">
                    <div className="flex-1 h-1.5 rounded-full surface-muted-strong overflow-hidden">
                      <div
                        className="h-full rounded-full bg-accent-solid transition-all"
                        style={{ width: `${progress.pct}%` }}
                      />
                    </div>
                    <span className="text-[11px] font-semibold text-muted">
                      {progress.current}/{progress.target}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* Yesterday Streak Freeze Prompt (only shown when actually needed!) */}
          {questsSummary.canFreezeYesterday && (
            <div className="p-3.5 rounded-xl border border-accent bg-accent-soft flex items-center justify-between gap-3">
              <div className="min-w-0 space-y-0.5">
                <p className="text-xs font-bold text-strong">
                  {isVi
                    ? 'Hôm qua bé chưa kịp học — dùng Lá chắn?'
                    : 'Missed yesterday — use a Streak Freeze?'}
                </p>
                <p className="text-[11px] text-muted">
                  {isVi
                    ? 'Giữ nguyên chuỗi ngày liên tiếp bằng 1 lá chắn.'
                    : 'Keep your active streak intact with 1 shield.'}
                </p>
              </div>
              <Button
                variant="primary"
                size="sm"
                icon={<Shield className="w-3.5 h-3.5" />}
                onClick={handleActivateFreeze}
              >
                {isVi ? 'Bảo vệ' : 'Protect'}
              </Button>
            </div>
          )}

          {/* 3 Daily Quests List */}
          <div className="divide-y divide-hairline">
            {questsSummary.quests.map((quest) => {
              const pct = Math.min(
                100,
                Math.round((quest.current / Math.max(1, quest.target)) * 100)
              );
              return (
                <div key={quest.id} className="py-3 first:pt-0 last:pb-0 space-y-2">
                  <div className="flex items-start justify-between gap-2.5">
                    <div className="min-w-0 space-y-0.5">
                      <p className="text-xs sm:text-sm font-semibold text-strong leading-snug">
                        {isVi ? quest.titleVi : quest.titleEn}
                      </p>
                      <p className="text-[11px] text-subtle">
                        {isVi ? quest.subtitleVi : quest.subtitleEn}
                      </p>
                    </div>
                    <div className="shrink-0">
                      {quest.claimed ? (
                        <span className="inline-flex items-center gap-1 text-xs font-semibold text-success">
                          <Check className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>{isVi ? 'Đã nhận' : 'Claimed'}</span>
                        </span>
                      ) : quest.completed ? (
                        <Button
                          variant="primary"
                          size="sm"
                          onClick={() => handleClaimQuest(quest.id)}
                        >
                          {isVi ? 'Nhận' : 'Claim'}
                        </Button>
                      ) : (
                        <Button
                          variant="ghost"
                          size="sm"
                          iconRight={<ArrowRight className="w-3 h-3" />}
                          onClick={() => handleQuestQuickAction(quest.actionType)}
                        >
                          {isVi ? 'Làm' : 'Go'}
                        </Button>
                      )}
                    </div>
                  </div>
                  <div className="flex items-center gap-2.5 tabular-nums">
                    <div className="flex-1 h-1.5 rounded-full surface-muted-strong overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-all duration-200 ${
                          quest.completed ? 'bg-accent-solid' : 'bg-accent-solid opacity-65'
                        }`}
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                    <span className="text-[11px] font-semibold text-muted w-9 text-right">
                      {quest.current}/{quest.target}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Daily Bonus Chest Footer */}
        <div className="pt-3.5 border-t border-hairline space-y-2.5">
          {toastText && (
            <p className="text-xs font-medium text-success flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>{toastText}</span>
            </p>
          )}
          <div className="flex items-center justify-between gap-3">
            <div className="min-w-0">
              <p className="text-xs font-semibold text-strong inline-flex items-center gap-1.5">
                <Gift className="w-3.5 h-3.5 text-accent" aria-hidden="true" />
                <span>
                  {isVi ? 'Rương thưởng đủ 3 nhiệm vụ' : '3-Quest Daily Chest'}
                </span>
              </p>
              <p className="text-[11px] text-subtle">
                {questsSummary.allClaimedBonusClaimed
                  ? isVi
                    ? 'Hôm nay đã mở rương thưởng thành công.'
                    : 'Today’s bonus chest has been opened.'
                  : isVi
                    ? '+1 Lá chắn chuỗi & mở khóa Sticker mới'
                    : '+1 Streak Freeze & unlock a bonus sticker'}
              </p>
            </div>
            <Button
              variant={questsSummary.allClaimedBonusReady ? 'primary' : 'secondary'}
              size="sm"
              disabled={!questsSummary.allClaimedBonusReady}
              onClick={() => handleClaimQuest('quest-daily-chest')}
            >
              {questsSummary.allClaimedBonusClaimed
                ? isVi
                  ? 'Đã mở'
                  : 'Opened'
                : isVi
                  ? 'Mở rương'
                  : 'Open'}
            </Button>
          </div>
        </div>
      </div>
    </section>
  );
}
