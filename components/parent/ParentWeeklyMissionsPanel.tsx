'use client';

import { useEffect, useMemo, useState } from 'react';
import { z } from 'zod';
import {
  CheckCircle2,
  ClipboardCheck,
  Gift,
  Plus,
  Sparkles,
  Trash2,
} from 'lucide-react';
import type {
  LearnerProfile,
  LearningPackageSummary,
  LessonProgressRecord,
} from '@/packages/contracts/types';
import {
  computeLast7Days,
  computeWeeklyMissionProgress,
  createWeeklyMission,
  deleteWeeklyMission,
  getTrickyWordsForReview,
  LEARNER_REWARDS_UPDATED_EVENT,
  listWeeklyMissions,
  toggleWeeklyMissionDelivered,
  type WeeklyParentMission,
} from '@/lib/learnerRewards';
import { playSuccessChime } from '@/lib/audio/soundEffects';
import { Button } from '@/components/tm-ui/Button';
import { Select } from '@/components/tm-ui/Select';
import { ConfirmDialog } from '@/components/tm-ui/ConfirmDialog';

interface ParentWeeklyMissionsPanelProps {
  learner: LearnerProfile;
  packages: LearningPackageSummary[];
  progressRecords: LessonProgressRecord[];
  isVi: boolean;
}

const missionFormSchema = z.object({
  kind: z.enum(['package', 'stories', 'words']),
  targetPackageId: z.string().optional(),
  targetCount: z.number().int().min(1).max(100),
  rewardText: z.string().trim().min(2).max(100),
});

const REWARD_IDEAS_VI = [
  'Đi công viên cuối tuần cùng bố mẹ',
  'Chọn món tráng miệng yêu thích',
  'Đọc thêm 15 phút truyện tranh cùng nhau',
  'Xem 1 bộ phim hoạt hình gia đình',
];

const REWARD_IDEAS_EN = [
  'Weekend trip to the park together',
  'Pick tonight’s favorite family dessert',
  '15 extra minutes of bedtime storytelling',
  'Family movie night pick',
];

export function ParentWeeklyMissionsPanel({
  learner,
  packages,
  progressRecords,
  isVi,
}: ParentWeeklyMissionsPanelProps) {
  const [tick, setTick] = useState(0);
  const [formOpen, setFormOpen] = useState(false);
  const [kind, setKind] = useState<WeeklyParentMission['kind']>('package');
  const [targetPackageId, setTargetPackageId] = useState('');
  const [targetCount, setTargetCount] = useState(2);
  const [rewardText, setRewardText] = useState('');
  const [formError, setFormError] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<WeeklyParentMission | null>(null);

  useEffect(() => {
    const onUpdated = () => setTick((v) => v + 1);
    window.addEventListener(LEARNER_REWARDS_UPDATED_EVENT, onUpdated);
    return () =>
      window.removeEventListener(LEARNER_REWARDS_UPDATED_EVENT, onUpdated);
  }, []);

  const ageMatchedPackages = useMemo(() => {
    const matched = packages.filter((p) => p.ageBand.includes(learner.ageBand));
    return matched.length > 0 ? matched : packages;
  }, [packages, learner.ageBand]);

  const effectivePackageId =
    targetPackageId && ageMatchedPackages.some((p) => p.id === targetPackageId)
      ? targetPackageId
      : (ageMatchedPackages[0]?.id ?? '');

  const missions = useMemo(() => {
    void tick;
    return listWeeklyMissions(learner.id);
  }, [learner.id, tick]);

  const weeklyDigest = useMemo(() => {
    void tick;
    const last7 = computeLast7Days(
      learner.id,
      progressRecords.map((r) => r.updatedAt)
    );
    const lessons7d = last7.days.reduce((sum, d) => sum + d.lessons, 0);
    const stories7d = last7.days.reduce((sum, d) => sum + d.stories, 0);
    const topTricky = getTrickyWordsForReview(learner.id).slice(0, 3);
    return {
      lessons7d,
      stories7d,
      words7d: last7.totalWords7d,
      activeDays: last7.activeDaysCount,
      topTricky,
    };
  }, [learner.id, progressRecords, tick]);

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = missionFormSchema.safeParse({
      kind,
      targetPackageId: kind === 'package' ? effectivePackageId : undefined,
      targetCount: kind === 'package' ? 1 : targetCount,
      rewardText,
    });
    if (!parsed.success) {
      setFormError(
        isVi
          ? 'Vui lòng nhập phần thưởng gia đình (ít nhất 2 ký tự) trước khi giao nhiệm vụ.'
          : 'Please enter a family reward (at least 2 characters) before assigning.'
      );
      return;
    }

    const pkg = ageMatchedPackages.find((p) => p.id === effectivePackageId);
    const pkgTitle =
      pkg?.titles[isVi ? 'vi' : 'en'] ||
      pkg?.titles.vi ||
      pkg?.titles.en ||
      effectivePackageId;

    const title =
      kind === 'package'
        ? isVi
          ? `Hoàn thành chuyên đề: ${pkgTitle}`
          : `Complete unit: ${pkgTitle}`
        : kind === 'stories'
          ? isVi
            ? `Đọc ${parsed.data.targetCount} truyện song ngữ trong tuần`
            : `Read ${parsed.data.targetCount} bilingual stories this week`
          : isVi
            ? `Luyện ${parsed.data.targetCount} lượt từ vựng & SRS`
            : `Practice ${parsed.data.targetCount} vocabulary & SRS words`;

    createWeeklyMission(learner.id, {
      title,
      kind,
      targetPackageId: kind === 'package' ? effectivePackageId : undefined,
      targetCount: parsed.data.targetCount,
      rewardText: parsed.data.rewardText,
    });

    playSuccessChime();
    setRewardText('');
    setFormError(null);
    setFormOpen(false);
    setTick((v) => v + 1);
  };

  return (
    <section
      aria-label={
        isVi
          ? 'Nhiệm vụ tuần & Phần thưởng gia đình'
          : 'Weekly Parent Missions & Family Rewards'
      }
      className="surface-card rounded-2xl p-6 space-y-5"
    >
      <div className="flex flex-wrap items-start justify-between gap-3 pb-4 border-b border-hairline">
        <div className="space-y-1">
          <p className="text-xs text-subtle tabular-nums">
            {isVi
              ? `7 ngày qua: ${weeklyDigest.lessons7d} bài · ${weeklyDigest.stories7d} truyện · ${weeklyDigest.words7d} lượt từ`
              : `Last 7 days: ${weeklyDigest.lessons7d} lessons · ${weeklyDigest.stories7d} stories · ${weeklyDigest.words7d} words`}
          </p>
          <h2 className="text-lg font-bold text-strong inline-flex items-center gap-2">
            <ClipboardCheck className="w-5 h-5 text-accent" aria-hidden="true" />
            <span>
              {isVi
                ? `Giao nhiệm vụ tuần cho ${learner.nickname}`
                : `Weekly Missions for ${learner.nickname}`}
            </span>
          </h2>
        </div>

        <Button
          variant={formOpen ? 'secondary' : 'primary'}
          size="md"
          icon={<Plus className="w-4 h-4" />}
          onClick={() => {
            setFormOpen((v) => !v);
            setFormError(null);
          }}
        >
          {formOpen
            ? isVi
              ? 'Thu gọn'
              : 'Cancel'
            : isVi
              ? 'Giao nhiệm vụ mới'
              : 'Assign Mission'}
        </Button>
      </div>

      {/* Weekly Coaching Tip: Tricky words for parents to review together */}
      {weeklyDigest.topTricky.length > 0 && (
        <div className="rounded-xl border border-hairline surface-muted px-4 py-3 flex flex-wrap items-center justify-between gap-2 text-xs">
          <span className="text-muted">
            {isVi
              ? `Từ ${learner.nickname} cần bố mẹ nhắc lại tuần này:`
              : `Words ${learner.nickname} should review with you this week:`}
          </span>
          <span className="font-semibold text-strong">
            {weeklyDigest.topTricky.map((w) => w.term).join(' · ')}
          </span>
        </div>
      )}

      {/* Assign Mission Form */}
      {formOpen && (
        <form
          onSubmit={handleCreate}
          className="rounded-2xl border border-hairline surface-muted p-4 sm:p-5 space-y-4"
        >
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-strong">
                {isVi ? 'Loại nhiệm vụ tuần' : 'Mission Type'}
              </label>
              <Select
                size="md"
                value={kind}
                onChange={(val) => {
                  const nextKind = val as WeeklyParentMission['kind'];
                  setKind(nextKind);
                  if (nextKind === 'stories') setTargetCount(2);
                  if (nextKind === 'words') setTargetCount(15);
                }}
                aria-label={isVi ? 'Loại nhiệm vụ tuần' : 'Mission Type'}
              >
                <option value="package">
                  {isVi ? 'Hoàn thành 1 chuyên đề bài học' : 'Finish a specific unit'}
                </option>
                <option value="stories">
                  {isVi ? 'Đọc số lượng truyện song ngữ' : 'Read bilingual stories'}
                </option>
                <option value="words">
                  {isVi ? 'Luyện số lượt từ vựng / SRS' : 'Practice vocabulary / SRS words'}
                </option>
              </Select>
            </div>

            {kind === 'package' ? (
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-strong">
                  {isVi ? 'Chọn chuyên đề giao cho con' : 'Choose Unit'}
                </label>
                <Select
                  size="md"
                  value={effectivePackageId}
                  onChange={setTargetPackageId}
                  aria-label={isVi ? 'Chọn chuyên đề' : 'Choose Unit'}
                >
                  {ageMatchedPackages.map((pkg) => (
                    <option key={pkg.id} value={pkg.id}>
                      {pkg.titles[isVi ? 'vi' : 'en'] ||
                        pkg.titles.vi ||
                        pkg.titles.en}
                    </option>
                  ))}
                </Select>
              </div>
            ) : (
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-strong">
                  {kind === 'stories'
                    ? isVi
                      ? 'Số truyện mục tiêu (1–10)'
                      : 'Target stories (1–10)'
                    : isVi
                      ? 'Số lượt từ mục tiêu (5–50)'
                      : 'Target words (5–50)'}
                </label>
                <input
                  type="number"
                  min={kind === 'stories' ? 1 : 5}
                  max={kind === 'stories' ? 10 : 50}
                  value={targetCount}
                  onChange={(e) =>
                    setTargetCount(Math.max(1, Number(e.target.value) || 1))
                  }
                  className="field w-full"
                />
              </div>
            )}
          </div>

          <div className="space-y-2">
            <label className="text-xs font-semibold text-strong">
              {isVi ? 'Phần thưởng gia đình khi hoàn thành' : 'Family Reward Upon Completion'}
            </label>
            <input
              type="text"
              maxLength={100}
              value={rewardText}
              onChange={(e) => setRewardText(e.target.value)}
              placeholder={
                isVi
                  ? 'Ví dụ: Cuối tuần đi công viên hoặc chọn món kem yêu thích'
                  : 'e.g. Weekend park picnic or pick favorite dessert'
              }
              className="field w-full"
            />
            <div className="flex flex-wrap items-center gap-1.5">
              {(isVi ? REWARD_IDEAS_VI : REWARD_IDEAS_EN).map((idea) => (
                <button
                  key={idea}
                  type="button"
                  onClick={() => setRewardText(idea)}
                  className="px-2.5 py-1 rounded-lg border border-hairline surface-base text-[11px] font-medium text-muted hover:text-strong hover:border-accent transition-colors cursor-pointer"
                >
                  + {idea}
                </button>
              ))}
            </div>
          </div>

          {formError && <p className="text-xs font-medium text-danger">{formError}</p>}

          <div className="flex justify-end gap-2">
            <Button
              type="button"
              variant="ghost"
              size="md"
              onClick={() => setFormOpen(false)}
            >
              {isVi ? 'Hủy' : 'Cancel'}
            </Button>
            <Button type="submit" variant="primary" size="md">
              {isVi ? 'Lưu & Giao cho con' : 'Assign to Child'}
            </Button>
          </div>
        </form>
      )}

      {/* Mission List */}
      {missions.length === 0 ? (
        <p className="text-sm text-muted">
          {isVi
            ? `Chưa có nhiệm vụ tuần nào cho ${learner.nickname}. Bố mẹ hãy giao 1 chuyên đề kèm phần thưởng gia đình để tạo động lực cho con nhé!`
            : `No weekly missions assigned to ${learner.nickname} yet. Assign a unit with a family reward to motivate consistent practice!`}
        </p>
      ) : (
        <div className="divide-y divide-hairline">
          {missions.map((mission) => {
            const prog = computeWeeklyMissionProgress(
              learner.id,
              mission,
              progressRecords
            );
            const delivered = Boolean(mission.rewardDeliveredAt);
            return (
              <div
                key={mission.id}
                className="py-3.5 first:pt-0 last:pb-0 space-y-2.5"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0 space-y-1">
                    <p className="text-sm font-bold text-strong">
                      {mission.title}
                    </p>
                    <p className="text-xs text-muted inline-flex items-center gap-1.5">
                      <Gift className="w-3.5 h-3.5 text-accent shrink-0" aria-hidden="true" />
                      <span>
                        {isVi ? 'Phần thưởng:' : 'Reward:'}{' '}
                        <strong className="text-strong">{mission.rewardText}</strong>
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className="tabular-nums text-subtle">
                        {isVi ? 'Hạn' : 'Due'} {mission.dueDateKey}
                      </span>
                    </p>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    {prog.completed && (
                      <Button
                        variant={delivered ? 'secondary' : 'primary'}
                        size="sm"
                        icon={
                          delivered ? (
                            <CheckCircle2 className="w-3.5 h-3.5" />
                          ) : (
                            <Sparkles className="w-3.5 h-3.5" />
                          )
                        }
                        onClick={() => {
                          toggleWeeklyMissionDelivered(learner.id, mission.id);
                          playSuccessChime();
                          setTick((v) => v + 1);
                        }}
                      >
                        {delivered
                          ? isVi
                            ? 'Đã trao thưởng'
                            : 'Rewarded'
                          : isVi
                            ? 'Xác nhận trao thưởng'
                            : 'Mark rewarded'}
                      </Button>
                    )}
                    <Button
                      variant="ghost"
                      size="icon"
                      aria-label={isVi ? 'Xóa nhiệm vụ' : 'Delete mission'}
                      onClick={() => setDeleteTarget(mission)}
                    >
                      <Trash2 className="w-3.5 h-3.5 text-subtle hover:text-danger" />
                    </Button>
                  </div>
                </div>

                <div className="flex items-center gap-3 tabular-nums">
                  <div className="flex-1 h-1.5 rounded-full surface-muted-strong overflow-hidden">
                    <div
                      className="h-full rounded-full bg-accent-solid transition-all duration-200"
                      style={{ width: `${prog.pct}%` }}
                    />
                  </div>
                  <span className="text-xs font-semibold text-strong">
                    {prog.current}/{prog.target} ({prog.pct}%)
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title={isVi ? 'Xóa nhiệm vụ tuần?' : 'Delete weekly mission?'}
        description={
          deleteTarget
            ? isVi
              ? `Nhiệm vụ “${deleteTarget.title}” sẽ bị gỡ khỏi danh sách của ${learner.nickname}.`
              : `“${deleteTarget.title}” will be removed from ${learner.nickname}'s missions.`
            : ''
        }
        confirmLabel={isVi ? 'Xóa' : 'Delete'}
        cancelLabel={isVi ? 'Giữ lại' : 'Keep'}
        tone="danger"
        onCancel={() => setDeleteTarget(null)}
        onConfirm={() => {
          if (deleteTarget) {
            deleteWeeklyMission(learner.id, deleteTarget.id);
            setTick((v) => v + 1);
          }
          setDeleteTarget(null);
        }}
      />
    </section>
  );
}
