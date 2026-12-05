'use client';

import { useCallback, useEffect, useState } from 'react';
import {
  AlertCircle,
  AlertTriangle,
  Check,
  ChevronDown,
  ChevronUp,
  Cpu,
  Download,
  Info,
  Loader2,
  RefreshCw,
} from 'lucide-react';
import type {
  AllModelsStatusReport,
  ChromeAIAvailability,
  ModelStatusEntry,
  SystemReservedModelInfo,
} from '@tuanmjnh/tm-chrome-ai';
import {
  downloadChromeAiTask,
  formatChromeAiError,
  getChromeAiAllModelsStatus,
  getChromeAiTaskLabel,
  getChromeAiTaskMeta,
  MANAGED_CHROME_AI_TASKS,
  type ManagedChromeAiTask,
} from '@/lib/chromeLocalAi';
import { getUiMessages } from '@/lib/i18n/messages';
import { Button } from '@/components/tm-ui/Button';
import { Modal } from '@/components/tm-ui/Modal';

export interface ChromeLocalAiCardProps {
  interfaceLocale: string;
}

type OverallBadgeKind = 'ready' | 'needs-download' | 'downloading' | 'unsupported';

type DetailTarget =
  | { kind: 'task'; taskKey: ManagedChromeAiTask }
  | { kind: 'system'; model: SystemReservedModelInfo };

function resolveOverallBadge(
  report: AllModelsStatusReport | null,
  downloadingTask: ManagedChromeAiTask | null
): OverallBadgeKind {
  if (downloadingTask) return 'downloading';
  if (!report) return 'unsupported';
  const hasReady = report.models.some((m) => m.ready);
  const hasDownloading = report.models.some((m) => m.downloading);
  const hasDownloadable = report.models.some((m) => m.needsDownload);
  if (hasDownloading) return 'downloading';
  if (hasDownloadable) return 'needs-download';
  if (hasReady) return 'ready';
  return 'unsupported';
}

export function ChromeLocalAiCard({ interfaceLocale }: ChromeLocalAiCardProps) {
  const messages = getUiMessages(interfaceLocale).chromeAi;
  const [report, setReport] = useState<AllModelsStatusReport | null>(null);
  const [checking, setChecking] = useState(true);
  const [downloadingTask, setDownloadingTask] =
    useState<ManagedChromeAiTask | null>(null);
  const [downloadPercent, setDownloadPercent] = useState(0);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [noticeMsg, setNoticeMsg] = useState<string | null>(null);
  const [showSystemModels, setShowSystemModels] = useState(false);
  const [detailTarget, setDetailTarget] = useState<DetailTarget | null>(null);

  const refresh = useCallback(async () => {
    setChecking(true);
    try {
      const next = await getChromeAiAllModelsStatus();
      setReport(next);
    } finally {
      setChecking(false);
    }
  }, []);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const downloadableTasks: ManagedChromeAiTask[] = report
    ? MANAGED_CHROME_AI_TASKS.filter((id) => report.byId[id]?.needsDownload)
    : [];

  const handleDownloadSingle = async (task: ManagedChromeAiTask) => {
    if (downloadingTask) return;
    setDownloadingTask(task);
    setDownloadPercent(0);
    setErrorMsg(null);
    setNoticeMsg(null);
    try {
      const result = await downloadChromeAiTask(task, (pct) =>
        setDownloadPercent(pct)
      );
      if (result.ok) {
        setNoticeMsg(messages.downloadSuccessNotice);
      } else {
        const meta = getChromeAiTaskMeta(task);
        setErrorMsg(
          formatChromeAiError(result.error, interfaceLocale, meta.apiName)
        );
      }
      await refresh();
    } finally {
      setDownloadingTask(null);
      setDownloadPercent(0);
    }
  };

  const handleDownloadPending = async () => {
    if (downloadingTask || downloadableTasks.length === 0) return;
    setErrorMsg(null);
    setNoticeMsg(null);
    let hadError = false;
    try {
      for (const task of downloadableTasks) {
        setDownloadingTask(task);
        setDownloadPercent(0);
        const result = await downloadChromeAiTask(task, (pct) =>
          setDownloadPercent(pct)
        );
        if (!result.ok) {
          hadError = true;
          const meta = getChromeAiTaskMeta(task);
          setErrorMsg(
            formatChromeAiError(result.error, interfaceLocale, meta.apiName)
          );
          break;
        }
      }
      if (!hadError) {
        setNoticeMsg(messages.downloadSuccessNotice);
      }
      await refresh();
    } finally {
      setDownloadingTask(null);
      setDownloadPercent(0);
    }
  };

  const overallBadge = resolveOverallBadge(report, downloadingTask);

  const badgeStyle =
    overallBadge === 'ready'
      ? 'border-success bg-success-soft text-success'
      : overallBadge === 'needs-download'
        ? 'border-warning bg-warning-soft text-warning'
        : overallBadge === 'downloading'
          ? 'border-accent bg-accent-soft text-accent'
          : 'border-hairline surface-muted text-subtle';

  const badgeText =
    overallBadge === 'ready'
      ? messages.badgeReady
      : overallBadge === 'needs-download'
        ? messages.badgeNeedsDownload
        : overallBadge === 'downloading'
          ? messages.badgeDownloading
          : messages.badgeUnsupported;

  const activeDownloadingMeta = downloadingTask
    ? {
        label: getChromeAiTaskLabel(downloadingTask, interfaceLocale),
        meta: getChromeAiTaskMeta(downloadingTask),
      }
    : null;

  const progressHeading = activeDownloadingMeta
    ? messages.downloadingModelProgress
        .replace('{name}', activeDownloadingMeta.label.shortTitle)
        .replace('{size}', activeDownloadingMeta.meta.estimatedSize)
    : '';

  const formatAvailabilityLabel = (avail: ChromeAIAvailability): string => {
    if (avail === 'available') return messages.readyBadge;
    if (avail === 'downloadable') return messages.statusNeedsDownload;
    if (avail === 'downloading') return messages.downloadingLabel;
    return messages.statusDeviceUnsupported;
  };

  const getModelStatusInfo = (
    taskKey: ManagedChromeAiTask,
    entry?: ModelStatusEntry
  ): {
    dotClass: string;
    statusText: string;
    statusClass: string;
    badgeClass: string;
    canDownload: boolean;
  } => {
    if (downloadingTask === taskKey) {
      return {
        dotClass: 'text-accent animate-pulse',
        statusText: `${messages.downloadingLabel} ${downloadPercent}%`,
        statusClass: 'text-accent tabular-nums',
        badgeClass: 'border-accent bg-accent-soft text-accent',
        canDownload: false,
      };
    }
    if (entry?.ready) {
      return {
        dotClass: 'text-success',
        statusText: messages.readyBadge,
        statusClass: 'text-success',
        badgeClass: 'border-success bg-success-soft text-success',
        canDownload: false,
      };
    }
    if (entry?.needsDownload) {
      return {
        dotClass: 'text-warning',
        statusText: messages.statusNeedsDownload,
        statusClass: 'text-warning',
        badgeClass: 'border-warning bg-warning-soft text-warning',
        canDownload: !downloadingTask,
      };
    }
    if (entry?.downloading) {
      return {
        dotClass: 'text-accent animate-pulse',
        statusText: messages.downloadingLabel,
        statusClass: 'text-accent',
        badgeClass: 'border-accent bg-accent-soft text-accent',
        canDownload: false,
      };
    }
    if (entry?.supported && entry.status === 'unavailable') {
      return {
        dotClass: 'text-subtle',
        statusText: messages.statusDeviceUnsupported,
        statusClass: 'text-subtle',
        badgeClass: 'border-hairline surface-muted text-subtle',
        canDownload: false,
      };
    }
    return {
      dotClass: 'text-subtle',
      statusText: messages.unsupportedBadge,
      statusClass: 'text-subtle',
      badgeClass: 'border-hairline surface-muted text-subtle',
      canDownload: false,
    };
  };

  // Detail modal data resolution
  const detailTaskKey =
    detailTarget?.kind === 'task' ? detailTarget.taskKey : null;
  const detailEntry = detailTaskKey ? report?.byId[detailTaskKey] : undefined;
  const detailTaskMeta = detailTaskKey
    ? getChromeAiTaskMeta(detailTaskKey)
    : null;
  const detailTaskLabels = detailTaskKey
    ? getChromeAiTaskLabel(detailTaskKey, interfaceLocale)
    : null;
  const detailTaskStatus = detailTaskKey
    ? getModelStatusInfo(detailTaskKey, detailEntry)
    : null;

  const detailSystemModel =
    detailTarget?.kind === 'system' ? detailTarget.model : null;
  const detailSystemCopy = detailSystemModel
    ? messages.systemModelNotes[detailSystemModel.id]
    : null;

  return (
    <section className="rounded-xl border border-hairline glass-strong p-3.5 sm:p-5 space-y-3.5">
      {/* Responsive Header: clean full-width subtitle on mobile, side-by-side actions on desktop */}
      <div className="space-y-2.5">
        <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-2.5">
          <div className="flex items-start gap-2.5 sm:gap-3 min-w-0 flex-1">
            <div
              className={`w-8 h-8 sm:w-9 sm:h-9 rounded-lg border flex items-center justify-center shrink-0 mt-0.5 ${
                overallBadge === 'ready'
                  ? 'border-success bg-success-soft text-success'
                  : 'border-accent bg-accent-soft text-accent'
              }`}
              aria-hidden="true"
            >
              <Cpu className="w-4 h-4" />
            </div>
            <div className="min-w-0 flex-1 space-y-1">
              <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                <h2 className="text-xs sm:text-sm font-medium text-strong leading-snug">
                  {messages.cardTitle}
                </h2>
                {!checking && (
                  <span
                    className={`inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-[11px] font-medium shrink-0 ${badgeStyle}`}
                  >
                    {overallBadge === 'needs-download' && (
                      <AlertTriangle
                        className="w-3 h-3 shrink-0"
                        aria-hidden="true"
                      />
                    )}
                    {overallBadge === 'ready' && (
                      <Check className="w-3 h-3 shrink-0" aria-hidden="true" />
                    )}
                    {overallBadge === 'downloading' && (
                      <Loader2
                        className="w-3 h-3 shrink-0 animate-spin"
                        aria-hidden="true"
                      />
                    )}
                    <span>{badgeText}</span>
                  </span>
                )}
              </div>
              <p className="hidden sm:block text-xs text-muted leading-relaxed">
                {messages.cardSubtitle}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0 sm:pt-0.5">
            <Button
              type="button"
              variant="secondary"
              size="md"
              disabled={checking || Boolean(downloadingTask)}
              onClick={() => void refresh()}
              icon={
                <RefreshCw
                  className={`w-3.5 h-3.5 ${checking ? 'animate-spin' : ''}`}
                  aria-hidden="true"
                />
              }
            >
              {messages.recheckButton}
            </Button>

            {downloadingTask ? (
              <Button
                type="button"
                variant="secondary"
                size="md"
                disabled
                icon={
                  <Loader2
                    className="w-3.5 h-3.5 animate-spin"
                    aria-hidden="true"
                  />
                }
              >
                <span className="tabular-nums">{downloadPercent}%</span>
              </Button>
            ) : downloadableTasks.length > 0 ? (
              <Button
                type="button"
                variant="secondary"
                size="md"
                disabled={checking}
                onClick={() => void handleDownloadPending()}
                icon={<Download className="w-3.5 h-3.5" aria-hidden="true" />}
              >
                {messages.downloadPendingButton}
              </Button>
            ) : null}
          </div>
        </div>

        {/* Full-width subtitle on mobile so it never squeezes into a narrow column */}
        <p className="sm:hidden text-xs text-muted leading-relaxed">
          {messages.cardSubtitle}
        </p>
      </div>

      {/* Live download progress bar */}
      {downloadingTask && (
        <div className="rounded-lg border border-accent bg-accent-soft px-3.5 py-2.5 space-y-2">
          <div className="flex items-center justify-between gap-3 text-xs">
            <span className="font-medium text-strong truncate">
              {progressHeading}
            </span>
            <span className="font-medium text-strong tabular-nums shrink-0">
              {downloadPercent}%
            </span>
          </div>
          <div
            className="h-1.5 w-full rounded-full track-inactive overflow-hidden"
            role="progressbar"
            aria-valuenow={downloadPercent}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-label={progressHeading}
          >
            <div
              className="h-full rounded-full bg-accent-solid transition-[width] duration-200"
              style={{ width: `${Math.max(4, downloadPercent)}%` }}
            />
          </div>
        </div>
      )}

      {/* Localized error / success banner (mapped from @tuanmjnh/tm-chrome-ai error codes) */}
      {errorMsg && (
        <div className="notice notice-warning flex items-start gap-2 text-xs leading-relaxed">
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
          <span>{errorMsg}</span>
        </div>
      )}

      {noticeMsg && !errorMsg && (
        <div className="notice notice-success flex items-start gap-2 text-xs leading-relaxed">
          <Check className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
          <span>{noticeMsg}</span>
        </div>
      )}

      {/* 7-Model live status cards with per-model detail info icon */}
      {checking && !report ? (
        <div className="flex items-center gap-2 text-xs text-muted py-1">
          <Loader2
            className="w-3.5 h-3.5 animate-spin text-accent"
            aria-hidden="true"
          />
          <span>{messages.checkingLabel}</span>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2">
          {MANAGED_CHROME_AI_TASKS.map((taskKey) => {
            const entry = report?.byId[taskKey];
            const labels = getChromeAiTaskLabel(taskKey, interfaceLocale);
            const meta = getChromeAiTaskMeta(taskKey);
            const { dotClass, statusText, statusClass, canDownload } =
              getModelStatusInfo(taskKey, entry);

            return (
              <div
                key={taskKey}
                className="rounded-lg border border-hairline surface-muted px-3 py-2.5 flex items-center justify-between gap-2 min-w-0"
              >
                <div className="min-w-0 flex-1 space-y-0.5">
                  <div className="flex items-center gap-2 min-w-0">
                    <span
                      className={`w-2 h-2 rounded-full bg-current shrink-0 ${dotClass}`}
                      aria-hidden="true"
                    />
                    <span className="text-xs font-medium text-strong truncate">
                      {labels.shortTitle}
                    </span>
                  </div>
                  <div className="flex items-center gap-1.5 pl-4 text-[11px] min-w-0">
                    <span className={`truncate ${statusClass}`}>
                      {statusText}
                    </span>
                    <span className="text-subtle shrink-0" aria-hidden="true">
                      ·
                    </span>
                    <span className="text-[10px] text-subtle tabular-nums shrink-0">
                      {entry?.estimatedSize ?? meta.estimatedSize}
                    </span>
                  </div>
                </div>

                <div className="flex items-center gap-1 shrink-0">
                  {canDownload && (
                    <Button
                      type="button"
                      variant="secondary"
                      size="icon"
                      onClick={() => void handleDownloadSingle(taskKey)}
                      aria-label={`${messages.downloadButton} ${labels.shortTitle}`}
                      title={messages.clickToDownloadHint}
                      icon={<Download className="w-3.5 h-3.5" aria-hidden="true" />}
                    />
                  )}
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    onClick={() => setDetailTarget({ kind: 'task', taskKey })}
                    aria-label={`${messages.detailsButtonLabel}: ${labels.shortTitle}`}
                    title={messages.detailsButtonLabel}
                    icon={<Info className="w-3.5 h-3.5" aria-hidden="true" />}
                  />
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Compact footer: system-reserved Chrome models (e.g. gemma4_cpu_model) */}
      <div className="pt-0.5 flex flex-wrap items-center justify-between gap-2">
        {report && report.systemModels.length > 0 && (
          <button
            type="button"
            onClick={() => setShowSystemModels((prev) => !prev)}
            className="inline-flex items-center gap-1.5 text-[11px] text-muted hover:text-strong transition-colors cursor-pointer"
          >
            <Info className="w-3.5 h-3.5 text-subtle" aria-hidden="true" />
            <span>
              {showSystemModels
                ? messages.hideNotesLabel
                : messages.systemModelsHeading}
            </span>
            {showSystemModels ? (
              <ChevronUp className="w-3.5 h-3.5" aria-hidden="true" />
            ) : (
              <ChevronDown className="w-3.5 h-3.5" aria-hidden="true" />
            )}
          </button>
        )}

        {report && !report.models.some((m) => m.supported) && (
          <span className="text-[11px] text-subtle">
            {messages.browserUnsupportedNote}
          </span>
        )}
      </div>

      {showSystemModels && report && report.systemModels.length > 0 && (
        <div className="pt-2 border-t border-hairline space-y-1.5">
          {report.systemModels.map((sysModel) => {
            const sysCopy = messages.systemModelNotes[sysModel.id];
            return (
              <div
                key={sysModel.id}
                className="rounded-lg border border-hairline surface-muted px-3 py-2 flex items-center justify-between gap-2 text-xs"
              >
                <div className="min-w-0 space-y-0.5">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="font-medium text-strong truncate">
                      {sysCopy?.title ?? sysModel.apiName}
                    </span>
                    <span className="text-[10px] text-subtle tabular-nums">
                      · {messages.categorySystemReserved} · {sysModel.estimatedSize}
                    </span>
                  </div>
                  <p className="text-[11px] text-subtle truncate">
                    {sysModel.internalModelName}
                  </p>
                </div>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  onClick={() => setDetailTarget({ kind: 'system', model: sysModel })}
                  aria-label={`${messages.detailsButtonLabel}: ${sysCopy?.title ?? sysModel.apiName}`}
                  title={messages.detailsButtonLabel}
                  icon={<Info className="w-3.5 h-3.5" aria-hidden="true" />}
                />
              </div>
            );
          })}
        </div>
      )}

      {/* Per-Model Detail Modal (Portal + Esc + Backdrop) */}
      <Modal
        open={Boolean(detailTarget)}
        onClose={() => setDetailTarget(null)}
        title={
          detailTaskLabels?.title ??
          detailSystemCopy?.title ??
          detailSystemModel?.apiName ??
          ''
        }
        description={
          detailTaskLabels?.subtitle ??
          (detailSystemModel ? messages.systemModelsHint : undefined)
        }
        closeLabel={messages.closeButton}
        sizeClassName="max-w-lg"
        footer={
          <div className="flex items-center justify-end gap-2">
            {detailTaskKey && detailTaskStatus?.canDownload && (
              <Button
                type="button"
                variant="primary"
                size="md"
                disabled={Boolean(downloadingTask)}
                onClick={() => {
                  const target = detailTaskKey;
                  setDetailTarget(null);
                  void handleDownloadSingle(target);
                }}
                icon={<Download className="w-3.5 h-3.5" aria-hidden="true" />}
              >
                {messages.downloadThisModelButton}
              </Button>
            )}
            <Button
              type="button"
              variant="secondary"
              size="md"
              onClick={() => setDetailTarget(null)}
            >
              {messages.closeButton}
            </Button>
          </div>
        }
      >
        {detailTaskKey && detailTaskMeta && detailTaskLabels && detailTaskStatus && (
          <div className="space-y-3 text-xs">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <div className="rounded-lg border border-hairline surface-muted px-3 py-2 space-y-1">
                <p className="text-[11px] text-subtle">
                  {messages.detailStatusLabel}
                </p>
                <span
                  className={`inline-flex items-center gap-1.5 rounded-md border px-2 py-0.5 text-[11px] font-medium ${detailTaskStatus.badgeClass}`}
                >
                  <span
                    className={`w-1.5 h-1.5 rounded-full bg-current ${detailTaskStatus.dotClass}`}
                    aria-hidden="true"
                  />
                  {detailTaskStatus.statusText}
                </span>
              </div>

              <div className="rounded-lg border border-hairline surface-muted px-3 py-2 space-y-1">
                <p className="text-[11px] text-subtle">
                  {messages.detailSizeLabel}
                </p>
                <p className="font-medium text-strong tabular-nums">
                  {detailEntry?.estimatedSize ?? detailTaskMeta.estimatedSize}
                </p>
              </div>

              <div className="rounded-lg border border-hairline surface-muted px-3 py-2 space-y-1">
                <p className="text-[11px] text-subtle">
                  {messages.detailCategoryLabel}
                </p>
                <p className="font-medium text-strong">
                  {detailTaskMeta.modelCategory === 'foundation'
                    ? messages.categoryFoundation
                    : messages.categorySmallExpert}
                </p>
              </div>

              <div className="rounded-lg border border-hairline surface-muted px-3 py-2 space-y-1">
                <p className="text-[11px] text-subtle">{messages.detailApiLabel}</p>
                <p className="font-mono font-medium text-strong">
                  {detailTaskMeta.apiName}
                </p>
              </div>
            </div>

            <div className="rounded-lg border border-hairline surface-muted px-3 py-2.5 space-y-1.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-[11px] text-subtle">
                  {messages.detailInternalModelLabel}
                </span>
                <span className="font-mono text-[11px] text-strong">
                  {detailTaskMeta.internalModelName}
                </span>
              </div>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-[11px] text-subtle">
                  {messages.languagesLabel}
                </span>
                <span className="font-mono text-[11px] text-strong">
                  {(
                    detailEntry?.supportedLanguages ??
                    detailTaskMeta.supportedLanguages
                  ).join(', ')}
                </span>
              </div>
            </div>

            {detailTaskKey === 'translator' && report && (
              <div className="rounded-lg border border-hairline surface-muted px-3 py-2.5 space-y-1.5">
                <p className="text-[11px] text-subtle">
                  {messages.detailTranslatorPairsLabel}
                </p>
                <div className="grid grid-cols-2 gap-2 text-[11px]">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-strong">vi → en</span>
                    <span className="text-muted">
                      {formatAvailabilityLabel(report.translatorPairs.viToEn)}
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-strong">en → vi</span>
                    <span className="text-muted">
                      {formatAvailabilityLabel(report.translatorPairs.enToVi)}
                    </span>
                  </div>
                </div>
              </div>
            )}

            {detailTaskKey === 'language-model' && report?.languageModelParams && (
              <div className="rounded-lg border border-hairline surface-muted px-3 py-2.5 space-y-1.5">
                <p className="text-[11px] text-subtle">
                  {messages.detailParamsLabel}
                </p>
                <div className="grid grid-cols-2 gap-2 text-[11px] tabular-nums">
                  <span className="text-muted">
                    Temp:{' '}
                    <strong className="text-strong font-medium">
                      {report.languageModelParams.defaultTemperature} /{' '}
                      {report.languageModelParams.maxTemperature}
                    </strong>
                  </span>
                  <span className="text-muted">
                    TopK:{' '}
                    <strong className="text-strong font-medium">
                      {report.languageModelParams.defaultTopK} /{' '}
                      {report.languageModelParams.maxTopK}
                    </strong>
                  </span>
                </div>
              </div>
            )}

            <div className="rounded-lg border border-hairline surface-muted px-3 py-2.5 space-y-1">
              <p className="text-[11px] text-subtle">
                {messages.detailPurposeLabel}
              </p>
              <p className="text-muted leading-relaxed">{detailTaskLabels.note}</p>
            </div>
          </div>
        )}

        {detailSystemModel && (
          <div className="space-y-3 text-xs">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <div className="rounded-lg border border-hairline surface-muted px-3 py-2 space-y-1">
                <p className="text-[11px] text-subtle">
                  {messages.detailCategoryLabel}
                </p>
                <p className="font-medium text-strong">
                  {messages.categorySystemReserved}
                </p>
              </div>
              <div className="rounded-lg border border-hairline surface-muted px-3 py-2 space-y-1">
                <p className="text-[11px] text-subtle">
                  {messages.detailSizeLabel}
                </p>
                <p className="font-medium text-strong tabular-nums">
                  {detailSystemModel.estimatedSize}
                </p>
              </div>
            </div>
            <div className="rounded-lg border border-hairline surface-muted px-3 py-2.5 space-y-1">
              <p className="text-[11px] text-subtle">
                {messages.detailInternalModelLabel}
              </p>
              <p className="font-mono text-strong">
                {detailSystemModel.internalModelName}
              </p>
            </div>
            <div className="rounded-lg border border-hairline surface-muted px-3 py-2.5 space-y-1">
              <p className="text-[11px] text-subtle">
                {messages.detailPurposeLabel}
              </p>
              <p className="text-muted leading-relaxed">
                {detailSystemCopy?.note ?? detailSystemModel.purpose}
              </p>
            </div>
          </div>
        )}
      </Modal>
    </section>
  );
}

export default ChromeLocalAiCard;
