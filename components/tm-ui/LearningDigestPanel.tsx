'use client';

import { useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  BarChart3,
  BookOpen,
  Brain,
  Calendar,
  Check,
  Copy,
  Download,
  Flame,
  Printer,
  Share2,
  TrendingUp,
  Trophy,
  Volume2,
} from 'lucide-react';
import type {
  LearnerProfile,
  LessonProgressRecord,
} from '@/packages/contracts/types';
import type { UiMessages } from '@/lib/i18n/messages';
import {
  computeActivityRange,
  computeGoalStreak,
  computeLearnerAchievements,
  getMasteredWordsList,
  getSrsForecast7Days,
  getTrickyWordsForReview,
  getVocabularyNotebookSummary,
  loadGameBestScores,
  type ActivityDayPoint,
} from '@/lib/learnerRewards';
import { Button } from '@/components/tm-ui/Button';
import { Modal } from '@/components/tm-ui/Modal';

type DigestMetricFilter = 'all' | 'lessons' | 'stories' | 'words';

export interface LearningDigestPanelProps {
  mode: 'parent' | 'student';
  learner: LearnerProfile;
  progressRecords: LessonProgressRecord[];
  messages: UiMessages;
  onOpenWordReview?: () => void;
  onSpeakTerm?: (term: string, locale: string) => void;
}

function formatDateViEn(dateKey: string, isVi: boolean): string {
  const [y, m, d] = dateKey.split('-');
  if (!y || !m || !d) return dateKey;
  return isVi ? `${d}/${m}/${y}` : `${m}/${d}/${y}`;
}

function getMetricValue(day: ActivityDayPoint, metric: DigestMetricFilter): number {
  if (metric === 'lessons') return day.lessons;
  if (metric === 'stories') return day.stories;
  if (metric === 'words') return day.words;
  return day.score;
}

function formatDeltaLabel(
  delta: number,
  unitVi: string,
  unitEn: string,
  isVi: boolean,
  noChangeLabel: string
): string {
  if (delta === 0) return noChangeLabel;
  const sign = delta > 0 ? '+' : '';
  return `${sign}${delta} ${isVi ? unitVi : unitEn}`;
}

function getHeatOpacity(score: number, maxScore: number): number {
  if (score <= 0) return 0;
  const ratio = score / Math.max(1, maxScore);
  if (ratio >= 0.75) return 0.92;
  if (ratio >= 0.45) return 0.62;
  if (ratio >= 0.2) return 0.36;
  return 0.18;
}

interface PrintableDigestContentProps {
  mode: 'parent' | 'student';
  learner: LearnerProfile;
  isVi: boolean;
  labels: UiMessages['digest'];
  rangeDays: 7 | 30;
  summary: ReturnType<typeof computeActivityRange>;
  effectiveStreak: number;
  bestStreak: number;
  avgCompletionPct: number;
  achievements: ReturnType<typeof computeLearnerAchievements>;
  vocabSummary: ReturnType<typeof getVocabularyNotebookSummary>;
  srsForecast: ReturnType<typeof getSrsForecast7Days>;
  trickyWords: ReturnType<typeof getTrickyWordsForReview>;
  progressRecords: LessonProgressRecord[];
  recommendation: string;
  topGameScore: number;
  printableStyle?: boolean;
}

function PrintableDigestContent({
  mode,
  learner,
  isVi,
  labels,
  rangeDays,
  summary,
  effectiveStreak,
  bestStreak,
  avgCompletionPct,
  achievements,
  vocabSummary,
  srsForecast,
  trickyWords,
  progressRecords,
  recommendation,
  topGameScore,
  printableStyle = false,
}: PrintableDigestContentProps) {
  const generatedStr = new Date().toLocaleDateString(isVi ? 'vi-VN' : 'en-US', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  });
  const gradeText =
    learner.gradeLevel && learner.gradeLevel > 0
      ? isVi
        ? `Lớp ${learner.gradeLevel}`
        : `Grade ${learner.gradeLevel}`
      : isVi
        ? 'Mầm non'
        : 'Pre-K';

  const chartWidth = 640;
  const chartHeight = 132;
  const barGap = rangeDays === 7 ? 14 : 4;
  const barWidth = Math.max(
    8,
    Math.floor((chartWidth - barGap * (summary.days.length - 1)) / summary.days.length)
  );
  const actualChartWidth =
    barWidth * summary.days.length + barGap * (summary.days.length - 1);

  const rootTone = printableStyle
    ? 'text-[#0f172a] bg-white'
    : 'text-strong';
  const mutedTone = printableStyle ? 'text-[#475569]' : 'text-muted';
  const borderTone = printableStyle ? 'border-[#e2e8f0]' : 'border-hairline';
  const panelBg = printableStyle ? 'bg-[#f8fafc]' : 'surface-muted';

  return (
    <div className={`space-y-5 text-xs ${rootTone}`}>
      {/* Header */}
      <div className={`flex flex-wrap items-start justify-between gap-4 pb-3 border-b ${borderTone}`}>
        <div className="space-y-1">
          <p className={`text-[11px] font-medium ${mutedTone}`}>
            TM-Lingo · {mode === 'parent' ? labels.parentTitle : labels.studentTitle}
          </p>
          <h3 className="text-lg font-bold tracking-tight">
            {learner.nickname} —{' '}
            {rangeDays === 7 ? labels.range7d : labels.range30d}
          </h3>
          <p className={`text-[11px] tabular-nums ${mutedTone}`}>
            {labels.reportLearnerLabel}: {learner.ageYears}{' '}
            {isVi ? 'tuổi' : 'yrs'} · {gradeText} · {labels.reportLanguagesLabel}:{' '}
            {learner.preferences.learningLocale.toUpperCase()} /{' '}
            {learner.preferences.explanationLocale.toUpperCase()}
          </p>
        </div>
        <div className={`text-right text-[11px] tabular-nums ${mutedTone} space-y-0.5`}>
          <p>
            {labels.reportPeriodLabel}:{' '}
            <strong className={printableStyle ? 'text-[#0f172a]' : 'text-strong'}>
              {formatDateViEn(summary.startDateKey, isVi)} –{' '}
              {formatDateViEn(summary.endDateKey, isVi)}
            </strong>
          </p>
          <p>
            {labels.reportGeneratedOn}: {generatedStr}
          </p>
        </div>
      </div>

      {/* KPI Grid */}
      <div className={`grid grid-cols-2 sm:grid-cols-4 border rounded-xl overflow-hidden ${borderTone} ${panelBg} tm-print-avoid-break`}>
        <div className={`p-3 space-y-0.5 border-b border-r sm:border-b-0 ${borderTone}`}>
          <p className={`text-[10px] font-medium ${mutedTone}`}>{labels.activeDays}</p>
          <p className="text-base font-bold tabular-nums">
            {summary.activeDaysCount}/{rangeDays}
          </p>
          <p className={`text-[10px] tabular-nums ${mutedTone}`}>
            {summary.consistencyPct}%
          </p>
        </div>
        <div className={`p-3 space-y-0.5 border-b sm:border-b-0 sm:border-r ${borderTone}`}>
          <p className={`text-[10px] font-medium ${mutedTone}`}>{labels.lessonsStories}</p>
          <p className="text-base font-bold tabular-nums">
            {summary.lessonsCount + summary.storiesCount}
          </p>
          <p className={`text-[10px] tabular-nums ${mutedTone}`}>
            {summary.lessonsCount} {isVi ? 'bài' : 'les'} · {summary.storiesCount}{' '}
            {isVi ? 'truyện' : 'st'}
          </p>
        </div>
        <div className={`p-3 space-y-0.5 border-r ${borderTone}`}>
          <p className={`text-[10px] font-medium ${mutedTone}`}>{labels.wordPractices}</p>
          <p className="text-base font-bold tabular-nums">{summary.wordsCount}</p>
          <p className={`text-[10px] tabular-nums ${mutedTone}`}>
            {labels.srsRetention}: {srsForecast.retentionRate}%
          </p>
        </div>
        <div className="p-3 space-y-0.5">
          <p className={`text-[10px] font-medium ${mutedTone}`}>{labels.streakAndBadges}</p>
          <p className="text-base font-bold tabular-nums">
            {effectiveStreak} {isVi ? 'ngày' : 'd'}
          </p>
          <p className={`text-[10px] tabular-nums ${mutedTone}`}>
            {labels.bestStreak}: {bestStreak} · {achievements.unlockedCount}/
            {achievements.totalCount}
          </p>
        </div>
      </div>

      {/* Vector SVG Daily Activity Chart */}
      <div className={`rounded-xl border p-3.5 space-y-2.5 tm-print-avoid-break ${borderTone}`}>
        <div className="flex items-center justify-between gap-2">
          <p className="font-semibold">
            {isVi
              ? `Biểu đồ cường độ học tập (${rangeDays} ngày)`
              : `Daily Study Intensity (${rangeDays} Days)`}
          </p>
          <p className={`text-[10px] tabular-nums ${mutedTone}`}>
            {isVi ? 'Hoàn thành bài trung bình' : 'Avg completion'}: {avgCompletionPct}%
            {topGameScore > 0
              ? ` · ${isVi ? 'Kỷ lục game' : 'Best game'}: ${topGameScore}`
              : ''}
          </p>
        </div>

        <svg
          viewBox={`0 0 ${actualChartWidth} ${chartHeight + 22}`}
          className="w-full h-36 overflow-visible"
          role="img"
          aria-label={
            isVi
              ? `Biểu đồ hoạt động học tập ${rangeDays} ngày`
              : `${rangeDays}-day learning activity chart`
          }
        >
          {/* Baseline & Midline */}
          <line
            x1={0}
            y1={chartHeight}
            x2={actualChartWidth}
            y2={chartHeight}
            stroke={printableStyle ? '#cbd5e1' : 'currentColor'}
            strokeOpacity={printableStyle ? 1 : 0.16}
            strokeWidth={1}
          />
          <line
            x1={0}
            y1={Math.round(chartHeight / 2)}
            x2={actualChartWidth}
            y2={Math.round(chartHeight / 2)}
            stroke={printableStyle ? '#e2e8f0' : 'currentColor'}
            strokeOpacity={printableStyle ? 1 : 0.1}
            strokeDasharray="3 3"
            strokeWidth={1}
          />
          {summary.days.map((day, idx) => {
            const x = idx * (barWidth + barGap);
            const barH = day.active
              ? Math.max(8, Math.round((day.score / summary.maxDayScore) * (chartHeight - 12)))
              : 3;
            const y = chartHeight - barH;
            const showTick =
              rangeDays === 7 || idx === 0 || idx === summary.days.length - 1 || idx % 5 === 0;
            const tickText =
              rangeDays === 7
                ? isVi
                  ? day.shortLabelVi
                  : day.shortLabelEn
                : `${day.dayOfMonth}/${day.monthNumber}`;
            return (
              <g key={day.dateKey}>
                <rect
                  x={x}
                  y={y}
                  width={barWidth}
                  height={barH}
                  rx={rangeDays === 7 ? 4 : 2}
                  fill={
                    day.active
                      ? printableStyle
                        ? '#0284c7'
                        : 'var(--accent-600)'
                      : printableStyle
                        ? '#e2e8f0'
                        : 'var(--hairline-strong)'
                  }
                />
                {showTick && (
                  <text
                    x={x + barWidth / 2}
                    y={chartHeight + 15}
                    textAnchor="middle"
                    fontSize={10}
                    fill={printableStyle ? '#475569' : 'currentColor'}
                    fillOpacity={printableStyle ? 1 : 0.65}
                  >
                    {tickText}
                  </text>
                )}
              </g>
            );
          })}
        </svg>

        <div className={`flex flex-wrap items-center justify-between gap-2 text-[10px] tabular-nums ${mutedTone}`}>
          <span>
            {labels.activityMix}: {labels.metricLessons} {summary.breakdown.lessonsPct}% ·{' '}
            {labels.metricStories} {summary.breakdown.storiesPct}% · {labels.metricWords}{' '}
            {summary.breakdown.wordsPct}%
          </span>
          <span>
            {labels.srsSaved}: {vocabSummary.totalCount} · {labels.srsMastered}:{' '}
            {vocabSummary.masteredCount} · {labels.srsDue}: {vocabSummary.dueCount}
          </span>
        </div>
      </div>

      {/* Coaching Note */}
      <div className={`rounded-xl border p-3.5 space-y-1 tm-print-avoid-break ${borderTone} ${panelBg}`}>
        <p className="font-semibold">
          {mode === 'parent' ? labels.coachingTitleParent : labels.coachingTitleStudent}
        </p>
        <p className={`leading-relaxed ${mutedTone}`}>{recommendation}</p>
      </div>

      {/* Two-Column Tables: Recent Lessons + Priority Vocabulary */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className={`rounded-xl border p-3.5 space-y-2 tm-print-avoid-break ${borderTone}`}>
          <p className="font-semibold">{labels.recentLessonsHeading}</p>
          {progressRecords.length === 0 ? (
            <p className={mutedTone}>{labels.noRecentLessons}</p>
          ) : (
            <div className="overflow-x-auto -mx-1 px-1">
              <table className="w-full text-left border-collapse tabular-nums">
                <tbody>
                  {progressRecords.slice(0, 8).map((rec) => (
                    <tr
                      key={`${rec.lessonId}-${rec.learningLocale}-${rec.mode}`}
                      className={`border-b last:border-b-0 ${borderTone}`}
                    >
                      <td className="py-1.5 pr-2 font-medium truncate max-w-[140px]">
                        {rec.lessonId}
                      </td>
                      <td className={`py-1.5 pr-2 ${mutedTone}`}>{rec.mode}</td>
                      <td className="py-1.5 text-right whitespace-nowrap">
                        {rec.completedActivityIds.length}/{rec.totalActivities}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        <div className={`rounded-xl border p-3.5 space-y-2 tm-print-avoid-break ${borderTone}`}>
          <p className="font-semibold">{labels.priorityWordsHeading}</p>
          {trickyWords.length === 0 ? (
            <p className={mutedTone}>{labels.noPriorityWords}</p>
          ) : (
            <div className="overflow-x-auto -mx-1 px-1">
              <table className="w-full text-left border-collapse tabular-nums">
                <tbody>
                  {trickyWords.slice(0, 8).map((w) => (
                    <tr key={w.key} className={`border-b last:border-b-0 ${borderTone}`}>
                      <td className="py-1.5 pr-2 font-semibold">{w.term}</td>
                      <td className={`py-1.5 pr-2 truncate max-w-[130px] ${mutedTone}`}>
                        {isVi ? (w.meaningVi || w.meaningEn || '—') : (w.meaningEn || w.meaningVi || '—')}
                      </td>
                      <td className={`py-1.5 text-right whitespace-nowrap ${mutedTone}`}>
                        ×{w.replays}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export function LearningDigestPanel({
  mode,
  learner,
  progressRecords,
  messages,
  onOpenWordReview,
  onSpeakTerm,
}: LearningDigestPanelProps) {
  const isVi = learner.preferences.interfaceLocale === 'vi';
  const labels = messages.digest;

  const [rangeDays, setRangeDays] = useState<7 | 30>(7);
  const [metricFilter, setMetricFilter] = useState<DigestMetricFilter>('all');
  const [selectedDateKey, setSelectedDateKey] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [printPreviewOpen, setPrintPreviewOpen] = useState(false);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  // Toggle print-isolation class on <body> while the A4 Print Preview Modal is open
  useEffect(() => {
    if (typeof document === 'undefined') return;
    if (printPreviewOpen) {
      document.body.classList.add('tm-printing-digest');
    } else {
      document.body.classList.remove('tm-printing-digest');
    }
    return () => {
      document.body.classList.remove('tm-printing-digest');
    };
  }, [printPreviewOpen]);

  const progressDates = useMemo(
    () => progressRecords.map((r) => r.updatedAt),
    [progressRecords]
  );

  const summary = useMemo(
    () => computeActivityRange(learner.id, rangeDays, progressDates),
    [learner.id, rangeDays, progressDates]
  );

  const goalStreak = computeGoalStreak(learner.id);
  const achievements = computeLearnerAchievements(learner.id);
  const allReviewWords = getTrickyWordsForReview(learner.id);
  const trickyWords = allReviewWords.slice(0, 8);
  const masteredWordCount = getMasteredWordsList(learner.id).length;
  const vocabSummary = getVocabularyNotebookSummary(learner.id);
  const srsForecast = getSrsForecast7Days(learner.id);
  const gameBestScores = loadGameBestScores(learner.id);
  const topGameScore = Object.values(gameBestScores).reduce(
    (max, val) => Math.max(max, val),
    0
  );

  const effectiveStreak = Math.max(summary.streakDays, goalStreak.currentStreak);
  const bestStreak = Math.max(effectiveStreak, goalStreak.longestStreak);

  const avgCompletionPct =
    progressRecords.length > 0
      ? Math.round(
          progressRecords.reduce(
            (sum, rec) =>
              sum +
              Math.min(
                100,
                (rec.completedActivityIds.length /
                  Math.max(1, rec.totalActivities)) *
                  100
              ),
            0
          ) / progressRecords.length
        )
      : summary.consistencyPct;

  const selectedDay = useMemo(() => {
    if (selectedDateKey) {
      const found = summary.days.find((d) => d.dateKey === selectedDateKey);
      if (found) return found;
    }
    return summary.bestDay ?? summary.days[summary.days.length - 1] ?? null;
  }, [selectedDateKey, summary.days, summary.bestDay]);

  const maxMetricValue = useMemo(
    () =>
      Math.max(
        1,
        ...summary.days.map((d) => getMetricValue(d, metricFilter))
      ),
    [summary.days, metricFilter]
  );

  const deltaActiveDays =
    summary.activeDaysCount - summary.prevPeriod.activeDaysCount;
  const deltaSessions =
    summary.lessonsCount +
    summary.storiesCount -
    (summary.prevPeriod.lessonsCount + summary.prevPeriod.storiesCount);
  const deltaWords = summary.wordsCount - summary.prevPeriod.wordsCount;

  const recommendation = useMemo(() => {
    if (vocabSummary.dueCount > 0) {
      return isVi
        ? `Nên dành 3–5 phút ôn ${vocabSummary.dueCount} từ đang đến hạn SM-2${mode === 'parent' ? ` cùng ${learner.nickname}` : ''} để giữ tỷ lệ ghi nhớ ${srsForecast.retentionRate}%.`
        : `Spend 3–5 minutes reviewing ${vocabSummary.dueCount} due SM-2 words${mode === 'parent' ? ` with ${learner.nickname}` : ''} to keep ${srsForecast.retentionRate}% retention.`;
    }
    const minTargetDays = rangeDays === 7 ? 4 : 15;
    if (summary.activeDaysCount < minTargetDays) {
      return isVi
        ? `Mục tiêu nhẹ nhàng kỳ tới: duy trì ít nhất ${minTargetDays}/${rangeDays} ngày học ngắn (${learner.preferences.dailyMinutesLimit} phút/ngày) và nghe thêm 1 truyện song ngữ.`
        : `Gentle target for next window: aim for ${minTargetDays}/${rangeDays} active days (${learner.preferences.dailyMinutesLimit} min/day) plus a bilingual story.`;
    }
    if (learner.ageYears >= 9) {
      return isVi
        ? `Nhịp học ổn định (${summary.activeDaysCount}/${rangeDays} ngày). Gợi ý tăng tốc bằng Ghép câu hoàn chỉnh, Nghe chép chính tả và Hội thoại AI.`
        : `Consistent pace (${summary.activeDaysCount}/${rangeDays} days). Challenge yourself with Sentence Builder, Dictation Practice, and AI Roleplay.`;
    }
    return isVi
      ? `${learner.nickname} duy trì thói quen rất tốt (${summary.activeDaysCount}/${rangeDays} ngày)! Tiếp tục khích lệ bé hoàn thành mục tiêu ngày và sưu tầm nhãn dán.`
      : `${learner.nickname} is building a wonderful routine (${summary.activeDaysCount}/${rangeDays} days)! Keep encouraging daily goals and sticker milestones.`;
  }, [
    vocabSummary.dueCount,
    isVi,
    mode,
    learner.nickname,
    learner.preferences.dailyMinutesLimit,
    learner.ageYears,
    srsForecast.retentionRate,
    rangeDays,
    summary.activeDaysCount,
  ]);

  const buildPlainTextDigest = () => {
    const topReviewTerms = trickyWords
      .slice(0, 5)
      .map((w) => w.term)
      .join(', ');
    const windowLabel = rangeDays === 7 ? labels.range7d : labels.range30d;
    const dateRangeStr = `${formatDateViEn(summary.startDateKey, isVi)} – ${formatDateViEn(summary.endDateKey, isVi)}`;

    if (isVi) {
      const lines = [
        `BÁO CÁO TIẾN ĐỘ ${windowLabel.toUpperCase()} — ${learner.nickname.toUpperCase()} (TM-Lingo)`,
        `Giai đoạn: ${dateRangeStr}`,
        `- Hoạt động: ${summary.activeDaysCount}/${rangeDays} ngày (${summary.consistencyPct}%) · Chuỗi hiện tại: ${effectiveStreak} ngày (Kỷ lục: ${bestStreak} ngày)`,
        `- Kết quả: ${summary.lessonsCount} bài học, ${summary.storiesCount} truyện/sách nói, ${summary.wordsCount} lượt luyện từ`,
        `- Hoàn thành bài: ${avgCompletionPct}% · Huy hiệu: ${achievements.unlockedCount}/${achievements.totalCount}`,
        `- Sổ tay SM-2: ${vocabSummary.totalCount} từ · ${vocabSummary.dueCount} đến hạn · ${vocabSummary.masteredCount} đã thuộc · Tỷ lệ nhớ ${srsForecast.retentionRate}%`,
      ];
      if (topGameScore > 0) {
        lines.push(`- Kỷ lục Mini-Game cao nhất: ${topGameScore} từ`);
      }
      if (topReviewTerms) {
        lines.push(`- Từ cần ưu tiên ôn: ${topReviewTerms}`);
      }
      lines.push(`- Gợi ý: ${recommendation}`);
      return lines.join('\n');
    }

    const lines = [
      `${windowLabel.toUpperCase()} LEARNING DIGEST — ${learner.nickname.toUpperCase()} (TM-Lingo)`,
      `Window: ${dateRangeStr}`,
      `- Active days: ${summary.activeDaysCount}/${rangeDays} (${summary.consistencyPct}%) · Streak: ${effectiveStreak}d (Best: ${bestStreak}d)`,
      `- Activity: ${summary.lessonsCount} lessons, ${summary.storiesCount} stories, ${summary.wordsCount} word practices`,
      `- Completion: ${avgCompletionPct}% · Badges: ${achievements.unlockedCount}/${achievements.totalCount}`,
      `- SM-2 Notebook: ${vocabSummary.totalCount} saved · ${vocabSummary.dueCount} due · ${vocabSummary.masteredCount} mastered · ${srsForecast.retentionRate}% retention`,
    ];
    if (topGameScore > 0) {
      lines.push(`- Top Mini-Game score: ${topGameScore}`);
    }
    if (topReviewTerms) {
      lines.push(`- Priority review words: ${topReviewTerms}`);
    }
    lines.push(`- Next-step note: ${recommendation}`);
    return lines.join('\n');
  };

  const handleCopy = async () => {
    const text = buildPlainTextDigest();
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2200);
    } catch {
      const ta = document.createElement('textarea');
      ta.value = text;
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      try {
        document.execCommand('copy');
        setCopied(true);
        window.setTimeout(() => setCopied(false), 2200);
      } finally {
        document.body.removeChild(ta);
      }
    }
  };

  const handleExportTxt = () => {
    const text = buildPlainTextDigest();
    const blob = new Blob([text], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    const safeName =
      learner.nickname
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-+|-+$/g, '') || 'learner';
    link.href = url;
    link.download = `tm-lingo-digest-${rangeDays}d-${safeName}.txt`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const handleShare = async () => {
    const text = buildPlainTextDigest();
    if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
      try {
        await navigator.share({
          title: isVi
            ? `Báo cáo ${rangeDays} ngày của ${learner.nickname} - TM-Lingo`
            : `${learner.nickname}'s ${rangeDays}-Day Progress - TM-Lingo`,
          text,
        });
        return;
      } catch {
        // Fallback to copy
      }
    }
    await handleCopy();
  };

  const handlePrintNow = () => {
    if (typeof window === 'undefined') return;
    window.print();
  };

  const hasAnyActivity = summary.totalScore > 0;

  return (
    <section className="surface-card rounded-2xl p-4 sm:p-5 space-y-4">
      {/* Header Row: Title + Range Switcher + Action Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="min-w-0 space-y-0.5">
          <div className="flex items-center gap-2">
            <BarChart3 className="w-4 h-4 text-accent shrink-0" aria-hidden="true" />
            <h2 className="text-sm sm:text-base font-semibold text-strong truncate">
              {mode === 'parent' ? labels.parentTitle : labels.studentTitle}
            </h2>
          </div>
          <p className="text-xs text-subtle tabular-nums">
            {formatDateViEn(summary.startDateKey, isVi)} –{' '}
            {formatDateViEn(summary.endDateKey, isVi)}
            <span aria-hidden="true"> · </span>
            <span className="inline-flex items-center gap-1 text-strong font-medium">
              <Flame className="w-3 h-3 text-warning inline" aria-hidden="true" />
              {effectiveStreak} {isVi ? 'ngày liên tiếp' : 'day streak'}
            </span>
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {/* 7d / 30d Segmented Range Toggle */}
          <div
            className="inline-flex items-center rounded-md border border-hairline surface-muted p-0.5"
            role="group"
            aria-label={labels.reportPeriodLabel}
          >
            {([7, 30] as const).map((days) => {
              const active = rangeDays === days;
              return (
                <button
                  key={days}
                  type="button"
                  onClick={() => {
                    setRangeDays(days);
                    setSelectedDateKey(null);
                  }}
                  className={`px-2.5 h-6 text-[11px] rounded-[5px] transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    active
                      ? 'bg-accent-solid font-medium'
                      : 'text-muted hover:text-strong'
                  }`}
                >
                  {days === 7 ? labels.range7d : labels.range30d}
                </button>
              );
            })}
          </div>

          <Button
            variant="secondary"
            size="sm"
            onClick={() => void handleCopy()}
            icon={
              copied ? (
                <Check className="w-3.5 h-3.5 text-success" aria-hidden="true" />
              ) : (
                <Copy className="w-3.5 h-3.5" aria-hidden="true" />
              )
            }
          >
            {copied ? labels.copiedAction : labels.copyAction}
          </Button>

          <Button
            variant="secondary"
            size="sm"
            onClick={handleExportTxt}
            icon={<Download className="w-3.5 h-3.5" aria-hidden="true" />}
          >
            {labels.exportTxtAction}
          </Button>

          {mode === 'parent' && (
            <Button
              variant="secondary"
              size="sm"
              onClick={() => void handleShare()}
              icon={<Share2 className="w-3.5 h-3.5" aria-hidden="true" />}
            >
              {labels.shareAction}
            </Button>
          )}

          <Button
            variant="primary"
            size="sm"
            onClick={() => setPrintPreviewOpen(true)}
            icon={<Printer className="w-3.5 h-3.5" aria-hidden="true" />}
          >
            {labels.printReportAction}
          </Button>
        </div>
      </div>

      {/* 4-Column Flat KPI Grid with Hairline Dividers */}
      <div className="grid grid-cols-2 sm:grid-cols-4 rounded-xl border border-hairline surface-muted overflow-hidden">
        <div className="p-3 space-y-0.5 border-b border-r border-hairline sm:border-b-0">
          <p className="text-[11px] text-subtle">{labels.activeDays}</p>
          <p className="text-lg font-bold text-strong tabular-nums">
            {summary.activeDaysCount}
            <span className="text-xs font-normal text-subtle">/{rangeDays}</span>
          </p>
          <p className="text-[11px] text-muted tabular-nums">
            {summary.consistencyPct}% ·{' '}
            <span className={deltaActiveDays >= 0 ? 'text-success' : 'text-warning'}>
              {formatDeltaLabel(
                deltaActiveDays,
                'ngày',
                'd',
                isVi,
                labels.noChange
              )}
            </span>
          </p>
        </div>

        <div className="p-3 space-y-0.5 border-b border-hairline sm:border-b-0 sm:border-r">
          <p className="text-[11px] text-subtle">{labels.lessonsStories}</p>
          <p className="text-lg font-bold text-strong tabular-nums">
            {summary.lessonsCount + summary.storiesCount}
          </p>
          <p className="text-[11px] text-muted tabular-nums">
            {summary.lessonsCount} {isVi ? 'bài' : 'les'} · {summary.storiesCount}{' '}
            {isVi ? 'truyện' : 'st'} ·{' '}
            <span className={deltaSessions >= 0 ? 'text-success' : 'text-warning'}>
              {formatDeltaLabel(deltaSessions, 'phiên', 'sess', isVi, labels.noChange)}
            </span>
          </p>
        </div>

        <div className="p-3 space-y-0.5 border-r border-hairline">
          <p className="text-[11px] text-subtle">{labels.wordPractices}</p>
          <p className="text-lg font-bold text-strong tabular-nums">
            {summary.wordsCount}
          </p>
          <p className="text-[11px] text-muted tabular-nums">
            {labels.avgPerActiveDay}: {summary.avgDailyWords} ·{' '}
            <span className={deltaWords >= 0 ? 'text-success' : 'text-warning'}>
              {formatDeltaLabel(deltaWords, 'lượt', 'w', isVi, labels.noChange)}
            </span>
          </p>
        </div>

        <div className="p-3 space-y-0.5">
          <p className="text-[11px] text-subtle inline-flex items-center gap-1">
            <Trophy className="w-3 h-3 text-accent" aria-hidden="true" />
            <span>{labels.streakAndBadges}</span>
          </p>
          <p className="text-lg font-bold text-strong tabular-nums">
            {bestStreak}
            <span className="text-xs font-normal text-subtle">
              {' '}
              {isVi ? 'ngày' : 'd'}
            </span>
          </p>
          <p className="text-[11px] text-muted tabular-nums">
            {achievements.unlockedCount}/{achievements.totalCount}{' '}
            {isVi ? 'huy hiệu' : 'badges'} · {avgCompletionPct}%
          </p>
        </div>
      </div>

      {/* Metric Filter Tabs + Selected Day Inspector */}
      <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
        <div
          className="inline-flex items-center rounded-md border border-hairline surface-muted p-0.5 overflow-x-auto no-scrollbar max-w-full"
          role="tablist"
          aria-label={labels.activityMix}
        >
          {(
            [
              ['all', labels.metricAll],
              ['lessons', labels.metricLessons],
              ['stories', labels.metricStories],
              ['words', labels.metricWords],
            ] as Array<[DigestMetricFilter, string]>
          ).map(([id, label]) => {
            const active = metricFilter === id;
            return (
              <button
                key={id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setMetricFilter(id)}
                className={`px-2.5 h-6 text-[11px] rounded-[5px] transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  active
                    ? 'surface-base-strong text-strong font-medium border border-hairline'
                    : 'text-muted hover:text-strong border border-transparent'
                }`}
              >
                {label}
              </button>
            );
          })}
        </div>

        {selectedDay ? (
          <div className="text-[11px] text-muted tabular-nums flex flex-wrap items-center gap-x-2 gap-y-0.5">
            <span className="font-semibold text-strong">
              {formatDateViEn(selectedDay.dateKey, isVi)}
              {selectedDay.isToday ? (isVi ? ' (Hôm nay)' : ' (Today)') : ''}
            </span>
            <span aria-hidden="true">·</span>
            <span>
              {selectedDay.lessons} {isVi ? 'bài' : 'les'}
            </span>
            <span aria-hidden="true">·</span>
            <span>
              {selectedDay.stories} {isVi ? 'truyện' : 'st'}
            </span>
            <span aria-hidden="true">·</span>
            <span>
              {selectedDay.words} {isVi ? 'từ' : 'words'}
            </span>
            {selectedDay.goalMet && (
              <>
                <span aria-hidden="true">·</span>
                <span className="text-success font-medium">{labels.goalMetLabel}</span>
              </>
            )}
          </div>
        ) : (
          <p className="text-[11px] text-subtle">{labels.selectedDayHint}</p>
        )}
      </div>

      {/* Interactive Chart Area */}
      {!hasAnyActivity ? (
        <div className="rounded-xl border border-hairline surface-muted px-4 py-6 text-center space-y-1.5">
          <Calendar className="w-5 h-5 text-subtle mx-auto" aria-hidden="true" />
          <p className="text-xs font-semibold text-strong">{labels.emptyTitle}</p>
          <p className="text-xs text-muted max-w-md mx-auto leading-relaxed">
            {labels.emptyBody}
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {/* Interactive Bar Chart (7d or 30d) */}
          <div className="rounded-xl border border-hairline surface-muted p-3 sm:p-4">
            <div
              className={`grid items-end h-32 ${
                rangeDays === 7 ? 'grid-cols-7 gap-2' : 'gap-[3px]'
              }`}
              style={
                rangeDays === 30
                  ? { gridTemplateColumns: 'repeat(30, minmax(0, 1fr))' }
                  : undefined
              }
            >
              {summary.days.map((day) => {
                const value = getMetricValue(day, metricFilter);
                const heightPct =
                  value > 0
                    ? Math.max(14, Math.round((value / maxMetricValue) * 100))
                    : 5;
                const isSelected = selectedDay?.dateKey === day.dateKey;
                return (
                  <button
                    key={day.dateKey}
                    type="button"
                    onMouseEnter={() => setSelectedDateKey(day.dateKey)}
                    onFocus={() => setSelectedDateKey(day.dateKey)}
                    onClick={() => setSelectedDateKey(day.dateKey)}
                    aria-label={`${formatDateViEn(day.dateKey, isVi)}: ${day.lessons} ${labels.metricLessons}, ${day.stories} ${labels.metricStories}, ${day.words} ${labels.metricWords}`}
                    className={`group flex flex-col items-center justify-end h-full min-w-0 cursor-pointer rounded-md transition-colors ${
                      rangeDays === 7 ? 'px-1 py-1' : 'py-0.5'
                    } ${isSelected ? 'bg-accent-soft' : 'hover:bg-surface'}`}
                  >
                    <div className="w-full flex-1 flex items-end justify-center">
                      <div
                        className={`w-full rounded-t-[4px] transition-all duration-150 ${
                          rangeDays === 7 ? 'max-w-[26px]' : 'max-w-[14px]'
                        } ${
                          value > 0
                            ? isSelected
                              ? 'bg-accent-solid'
                              : 'bg-accent-solid opacity-80 group-hover:opacity-100'
                            : 'track-inactive opacity-50'
                        }`}
                        style={{ height: `${heightPct}%` }}
                      />
                    </div>
                    {rangeDays === 7 && (
                      <div className="mt-1.5 flex flex-col items-center leading-none gap-0.5">
                        <span
                          className={`text-[10px] tabular-nums ${
                            isSelected || day.isToday
                              ? 'font-semibold text-strong'
                              : 'text-subtle'
                          }`}
                        >
                          {isVi ? day.shortLabelVi : day.shortLabelEn}
                        </span>
                        <span className="text-[10px] text-subtle tabular-nums">
                          {value > 0 ? value : '·'}
                        </span>
                      </div>
                    )}
                  </button>
                );
              })}
            </div>

            {rangeDays === 30 && (
              <div className="flex items-center justify-between text-[10px] text-subtle tabular-nums pt-2 mt-1 border-t border-hairline">
                <span>{formatDateViEn(summary.startDateKey, isVi)}</span>
                <span>
                  {formatDateViEn(
                    summary.days[Math.floor(summary.days.length / 2)]?.dateKey ??
                      summary.startDateKey,
                    isVi
                  )}
                </span>
                <span>{formatDateViEn(summary.endDateKey, isVi)}</span>
              </div>
            )}
          </div>

          {/* 30-Day Consistency Heatmap Calendar */}
          {rangeDays === 30 && (
            <div className="space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
                <span className="font-medium text-strong inline-flex items-center gap-1.5">
                  <Calendar className="w-3.5 h-3.5 text-accent" aria-hidden="true" />
                  <span>{labels.heatmapHeading}</span>
                </span>
                <div className="inline-flex items-center gap-1.5 text-[10px] text-subtle">
                  <span>{labels.heatmapLess}</span>
                  {[0, 0.2, 0.45, 0.7, 0.95].map((lvl) => (
                    <span
                      key={lvl}
                      aria-hidden="true"
                      className="w-2.5 h-2.5 rounded-[3px] border border-hairline"
                      style={{
                        backgroundColor:
                          lvl === 0
                            ? 'var(--surface-muted)'
                            : `color-mix(in oklab, var(--accent-500) ${Math.round(lvl * 100)}%, transparent)`,
                      }}
                    />
                  ))}
                  <span>{labels.heatmapMore}</span>
                </div>
              </div>

              <div className="grid grid-cols-10 sm:grid-cols-15 gap-1.5">
                {summary.days.map((day) => {
                  const opacity = getHeatOpacity(day.score, summary.maxDayScore);
                  const isSelected = selectedDay?.dateKey === day.dateKey;
                  return (
                    <button
                      key={day.dateKey}
                      type="button"
                      onClick={() => setSelectedDateKey(day.dateKey)}
                      onMouseEnter={() => setSelectedDateKey(day.dateKey)}
                      title={`${formatDateViEn(day.dateKey, isVi)}: ${day.lessons} ${labels.metricLessons}, ${day.stories} ${labels.metricStories}, ${day.words} ${labels.metricWords}`}
                      className={`h-7 rounded-md border text-[10px] tabular-nums flex items-center justify-center transition-colors cursor-pointer ${
                        isSelected
                          ? 'surface-selected font-semibold text-strong'
                          : 'border-hairline text-muted hover:border-hairline-strong'
                      }`}
                      style={{
                        backgroundColor:
                          opacity > 0
                            ? `color-mix(in oklab, var(--accent-500) ${Math.round(opacity * 100)}%, transparent)`
                            : 'var(--surface-muted)',
                      }}
                    >
                      {day.dayOfMonth}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Activity Mix + SM-2 Notebook Health Strip */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-[11px] tabular-nums">
                <span className="font-medium text-strong">{labels.activityMix}</span>
                <span className="text-subtle">
                  {labels.metricLessons} {summary.breakdown.lessonsPct}% ·{' '}
                  {labels.metricStories} {summary.breakdown.storiesPct}% ·{' '}
                  {labels.metricWords} {summary.breakdown.wordsPct}%
                </span>
              </div>
              <div className="h-2 rounded-full overflow-hidden track-inactive flex">
                {summary.breakdown.lessonsPct > 0 && (
                  <div
                    style={{
                      width: `${summary.breakdown.lessonsPct}%`,
                      backgroundColor: 'var(--accent-600)',
                    }}
                  />
                )}
                {summary.breakdown.storiesPct > 0 && (
                  <div
                    style={{
                      width: `${summary.breakdown.storiesPct}%`,
                      backgroundColor:
                        'color-mix(in oklab, var(--accent-500) 58%, transparent)',
                    }}
                  />
                )}
                {summary.breakdown.wordsPct > 0 && (
                  <div
                    style={{
                      width: `${summary.breakdown.wordsPct}%`,
                      backgroundColor: 'var(--notice-success-fg)',
                    }}
                  />
                )}
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] tabular-nums sm:border-l sm:border-hairline sm:pl-3">
              <div className="space-y-0.5">
                <p className="font-medium text-strong inline-flex items-center gap-1">
                  <Brain className="w-3.5 h-3.5 text-accent" aria-hidden="true" />
                  <span>
                    {labels.srsRetention}: {srsForecast.retentionRate}%
                  </span>
                </p>
                <p className="text-subtle">
                  {labels.srsDue}: {vocabSummary.dueCount} · {labels.srsMastered}:{' '}
                  {vocabSummary.masteredCount}/{vocabSummary.totalCount}
                </p>
              </div>
              {onOpenWordReview && (
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={onOpenWordReview}
                  icon={<BookOpen className="w-3.5 h-3.5" aria-hidden="true" />}
                >
                  {vocabSummary.dueCount > 0 ? labels.reviewNow : labels.viewNotebook}
                </Button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Coaching / Next-Step Note */}
      <div className="notice space-y-1">
        <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-semibold tabular-nums">
          <span className="inline-flex items-center gap-1.5">
            <TrendingUp className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span>
              {mode === 'parent'
                ? labels.coachingTitleParent
                : labels.coachingTitleStudent}
            </span>
          </span>
          {topGameScore > 0 && (
            <span>
              {isVi
                ? `Kỷ lục Mini-Game: ${topGameScore}`
                : `Mini-Game best: ${topGameScore}`}
            </span>
          )}
        </div>
        <p className="text-xs text-strong leading-relaxed">{recommendation}</p>
      </div>

      {/* Priority Tricky Words Quick-Listen Strip (Parent mode or when due words exist) */}
      {mode === 'parent' && (trickyWords.length > 0 || masteredWordCount > 0) && (
        <div className="pt-3 border-t border-hairline space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <p className="font-semibold text-strong">
                {labels.priorityWordsHeading}
              </p>
              {masteredWordCount > 0 && (
                <span className="text-success tabular-nums">
                  · {masteredWordCount} {labels.srsMastered.toLowerCase()}
                </span>
              )}
            </div>
            {onOpenWordReview && (
              <Button
                variant="secondary"
                size="sm"
                onClick={onOpenWordReview}
                icon={<Brain className="w-3.5 h-3.5" aria-hidden="true" />}
              >
                {trickyWords.length > 0
                  ? `${labels.reviewNow} (${allReviewWords.length})`
                  : labels.viewNotebook}
              </Button>
            )}
          </div>

          {trickyWords.length > 0 && (
            <div className="flex flex-wrap gap-1.5">
              {trickyWords.slice(0, 6).map((w) => (
                <button
                  key={w.key}
                  type="button"
                  onClick={() =>
                    onSpeakTerm?.(
                      w.term,
                      w.locale || learner.preferences.learningLocale
                    )
                  }
                  className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-hairline surface-muted hover:border-accent text-xs text-strong transition-colors cursor-pointer max-w-full"
                >
                  <Volume2
                    className="w-3.5 h-3.5 text-accent shrink-0"
                    aria-hidden="true"
                  />
                  <span className="font-medium truncate">{w.term}</span>
                  <span className="text-[10px] text-subtle tabular-nums shrink-0">
                    ×{w.replays}
                  </span>
                </button>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Print Preview Modal */}
      <Modal
        open={printPreviewOpen}
        onClose={() => setPrintPreviewOpen(false)}
        title={labels.printModalTitle}
        description={labels.printModalDesc}
        closeLabel={labels.closeButton}
        sizeClassName="max-w-3xl"
        footer={
          <>
            <Button
              variant="secondary"
              size="md"
              onClick={() => setPrintPreviewOpen(false)}
            >
              {labels.closeButton}
            </Button>
            <Button
              variant="primary"
              size="md"
              onClick={handlePrintNow}
              icon={<Printer className="w-3.5 h-3.5" aria-hidden="true" />}
            >
              {labels.printNowButton}
            </Button>
          </>
        }
      >
        <div className="rounded-xl border border-hairline p-4 sm:p-5 bg-white text-[#0f172a]">
          <PrintableDigestContent
            mode={mode}
            learner={learner}
            isVi={isVi}
            labels={labels}
            rangeDays={rangeDays}
            summary={summary}
            effectiveStreak={effectiveStreak}
            bestStreak={bestStreak}
            avgCompletionPct={avgCompletionPct}
            achievements={achievements}
            vocabSummary={vocabSummary}
            srsForecast={srsForecast}
            trickyWords={trickyWords}
            progressRecords={progressRecords}
            recommendation={recommendation}
            topGameScore={topGameScore}
            printableStyle
          />
        </div>
      </Modal>

      {/* Isolated Portal Print Sheet (only visible to @media print when preview is open) */}
      {mounted &&
        printPreviewOpen &&
        createPortal(
          <div className="tm-print-sheet">
            <PrintableDigestContent
              mode={mode}
              learner={learner}
              isVi={isVi}
              labels={labels}
              rangeDays={rangeDays}
              summary={summary}
              effectiveStreak={effectiveStreak}
              bestStreak={bestStreak}
              avgCompletionPct={avgCompletionPct}
              achievements={achievements}
              vocabSummary={vocabSummary}
              srsForecast={srsForecast}
              trickyWords={trickyWords}
              progressRecords={progressRecords}
              recommendation={recommendation}
              topGameScore={topGameScore}
              printableStyle
            />
          </div>,
          document.body
        )}
    </section>
  );
}

export default LearningDigestPanel;
