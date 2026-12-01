'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  BookOpen,
  CheckCircle2,
  CloudOff,
  Download,
  HardDrive,
  Headphones,
  Layers,
  Loader2,
  RefreshCw,
  ShieldCheck,
  Trash2,
  Volume2,
} from 'lucide-react';
import type {
  LearningPackageSummary,
  StoryBook,
} from '@/packages/contracts/types';
import type { UiMessages } from '@/lib/i18n/messages';
import { apiClient } from '@/lib/apiClient';
import { cacheContent, getCachedContent } from '@/lib/offlineQueue';
import {
  buildLessonPackId,
  buildStoryPackId,
  clearOfflineCacheBucket,
  downloadLessonOfflinePack,
  downloadStoryOfflinePack,
  formatStorageBytes,
  getOfflineStorageReport,
  removeOfflinePack,
  requestPersistentStorage,
  subscribeOfflineCacheStatus,
  type OfflineDownloadProgress,
  type OfflinePackEntry,
  type OfflineStorageReport,
} from '@/lib/swPrecache';
import { Modal } from '@/components/tm-ui/Modal';
import { ConfirmDialog } from '@/components/tm-ui/ConfirmDialog';
import { Button } from '@/components/tm-ui/Button';
import { EmptyState } from '@/components/tm-ui/EmptyState';

type ManagerTab = 'downloaded' | 'lessons' | 'stories';

type PendingConfirmAction =
  | { kind: 'remove-pack'; pack: OfflinePackEntry }
  | { kind: 'clear-tts' }
  | { kind: 'clear-runtime' }
  | { kind: 'clear-all' };

interface OfflinePacksModalProps {
  open: boolean;
  onClose: () => void;
  interfaceLocale: string;
  learningLocale: string;
  explanationLocale: string;
  narrationLocale: string;
  packages: LearningPackageSummary[];
  messages: UiMessages;
}

export function OfflinePacksModal({
  open,
  onClose,
  interfaceLocale,
  learningLocale,
  explanationLocale,
  narrationLocale,
  packages,
  messages,
}: OfflinePacksModalProps) {
  const t = messages.offline;
  const [activeTab, setActiveTab] = useState<ManagerTab>('downloaded');
  const [report, setReport] = useState<OfflineStorageReport | null>(null);
  const [loadingReport, setLoadingReport] = useState(false);
  const [stories, setStories] = useState<StoryBook[]>([]);
  const [loadingStories, setLoadingStories] = useState(false);
  const [includeAudio, setIncludeAudio] = useState(true);
  const [downloadingId, setDownloadingId] = useState<string | null>(null);
  const [downloadProgress, setDownloadProgress] =
    useState<OfflineDownloadProgress | null>(null);
  const [confirmAction, setConfirmAction] =
    useState<PendingConfirmAction | null>(null);
  const [actionBusy, setActionBusy] = useState(false);
  const [statusNotice, setStatusNotice] = useState<string | null>(null);
  const [isOnline, setIsOnline] = useState(
    typeof navigator !== 'undefined' ? navigator.onLine : true
  );

  const refreshReport = useCallback(async () => {
    setLoadingReport(true);
    try {
      const next = await getOfflineStorageReport();
      setReport(next);
    } finally {
      setLoadingReport(false);
    }
  }, []);

  useEffect(() => {
    if (!open) return;
    void refreshReport();
    const unsub = subscribeOfflineCacheStatus(() => {
      void getOfflineStorageReport().then(setReport);
    });
    const onOnline = () => setIsOnline(true);
    const onOffline = () => setIsOnline(false);
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    return () => {
      unsub();
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
    };
  }, [open, refreshReport]);

  useEffect(() => {
    if (!open) return;
    let cancelled = false;
    setLoadingStories(true);
    apiClient
      .getStories()
      .then((res) => {
        if (cancelled) return;
        setStories(res.stories);
        void cacheContent('stories:catalog', res.stories);
      })
      .catch(async () => {
        const cached = await getCachedContent<StoryBook[]>('stories:catalog');
        if (!cancelled && cached) {
          setStories(cached);
        }
      })
      .finally(() => {
        if (!cancelled) setLoadingStories(false);
      });
    return () => {
      cancelled = true;
    };
  }, [open]);

  const packsById = useMemo(() => {
    const map = new Map<string, OfflinePackEntry>();
    for (const pack of report?.packs ?? []) {
      map.set(pack.id, pack);
    }
    return map;
  }, [report?.packs]);

  const downloadedPacks = report?.packs ?? [];

  const getPackageTitle = (pkg: LearningPackageSummary): string =>
    pkg.titles[interfaceLocale] ||
    pkg.titles[learningLocale] ||
    pkg.titles.vi ||
    pkg.titles.en ||
    pkg.id;

  const getStoryTitle = (story: StoryBook): string =>
    story.titles[interfaceLocale] ||
    story.titles[narrationLocale] ||
    story.titles.vi ||
    story.titles.en ||
    Object.values(story.titles)[0] ||
    story.id;

  const handleDownloadLesson = async (pkg: LearningPackageSummary) => {
    if (downloadingId || !isOnline) return;
    const packId = buildLessonPackId(pkg.id, learningLocale);
    setDownloadingId(packId);
    setDownloadProgress({ phase: 'assets', done: 0, total: 1 });
    setStatusNotice(null);
    try {
      await downloadLessonOfflinePack({
        packageId: pkg.id,
        title: getPackageTitle(pkg),
        learningLocale,
        explanationLocale,
        pkg,
        includeAudio,
        onProgress: setDownloadProgress,
      });
      await refreshReport();
    } catch (err) {
      setStatusNotice(
        err instanceof Error ? err.message : 'Download failed.'
      );
    } finally {
      setDownloadingId(null);
      setDownloadProgress(null);
    }
  };

  const handleDownloadStory = async (story: StoryBook) => {
    if (downloadingId || !isOnline) return;
    const packId = buildStoryPackId(story.id, narrationLocale);
    setDownloadingId(packId);
    setDownloadProgress({ phase: 'assets', done: 0, total: 1 });
    setStatusNotice(null);
    try {
      await downloadStoryOfflinePack({
        story,
        narrationLocale,
        includeAudio,
        onProgress: setDownloadProgress,
      });
      await refreshReport();
    } catch (err) {
      setStatusNotice(
        err instanceof Error ? err.message : 'Download failed.'
      );
    } finally {
      setDownloadingId(null);
      setDownloadProgress(null);
    }
  };

  const handleRequestPersist = async () => {
    setStatusNotice(null);
    const granted = await requestPersistentStorage();
    await refreshReport();
    if (granted) {
      setStatusNotice(t.persistGranted);
    }
  };

  const handleConfirmPendingAction = async () => {
    if (!confirmAction) return;
    setActionBusy(true);
    setStatusNotice(null);
    try {
      if (confirmAction.kind === 'remove-pack') {
        await removeOfflinePack(confirmAction.pack.id);
      } else if (confirmAction.kind === 'clear-tts') {
        await clearOfflineCacheBucket('ttsAudio');
      } else if (confirmAction.kind === 'clear-runtime') {
        await clearOfflineCacheBucket('runtimeMedia');
      } else if (confirmAction.kind === 'clear-all') {
        await clearOfflineCacheBucket('all');
      }
      await refreshReport();
    } finally {
      setActionBusy(false);
      setConfirmAction(null);
    }
  };

  const confirmDialogProps = useMemo(() => {
    if (!confirmAction) return null;
    if (confirmAction.kind === 'remove-pack') {
      return {
        title: t.confirmRemovePackTitle,
        description: `${confirmAction.pack.title} — ${t.confirmRemovePackDesc}`,
      };
    }
    if (confirmAction.kind === 'clear-tts') {
      return {
        title: t.confirmClearTtsTitle,
        description: t.confirmClearTtsDesc,
      };
    }
    if (confirmAction.kind === 'clear-runtime') {
      return {
        title: t.confirmClearRuntimeTitle,
        description: t.confirmClearRuntimeDesc,
      };
    }
    return {
      title: t.confirmClearAllTitle,
      description: t.confirmClearAllDesc,
    };
  }, [confirmAction, t]);

  const usagePercent =
    report?.percentUsed !== null && report?.percentUsed !== undefined
      ? Math.max(report.totalCachedBytes > 0 ? 2 : 0, Math.min(100, report.percentUsed))
      : report && report.totalCachedBytes > 0
        ? Math.min(100, Math.max(4, Math.round((report.totalCachedBytes / (50 * 1024 * 1024)) * 100)))
        : 0;

  return (
    <>
      <Modal
        open={open}
        onClose={onClose}
        busy={Boolean(downloadingId) || actionBusy}
        sizeClassName="max-w-2xl"
        title={t.modalTitle}
        description={t.modalDescription}
        closeLabel={t.closeAction}
        footer={
          <div className="w-full flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-1.5">
              <Button
                variant="ghost"
                size="sm"
                icon={<Volume2 className="w-3.5 h-3.5" aria-hidden="true" />}
                disabled={Boolean(downloadingId) || (report?.ttsAudio.entries ?? 0) === 0}
                onClick={() => setConfirmAction({ kind: 'clear-tts' })}
              >
                {t.clearTtsCache}
              </Button>
              <Button
                variant="ghost"
                size="sm"
                icon={<Layers className="w-3.5 h-3.5" aria-hidden="true" />}
                disabled={Boolean(downloadingId) || (report?.runtimeMedia.entries ?? 0) === 0}
                onClick={() => setConfirmAction({ kind: 'clear-runtime' })}
              >
                {t.clearRuntimeCache}
              </Button>
              <Button
                variant="danger"
                size="sm"
                icon={<Trash2 className="w-3.5 h-3.5" aria-hidden="true" />}
                disabled={
                  Boolean(downloadingId) ||
                  ((report?.totalCachedEntries ?? 0) === 0 &&
                    downloadedPacks.length === 0)
                }
                onClick={() => setConfirmAction({ kind: 'clear-all' })}
              >
                {t.clearAllPacks}
              </Button>
            </div>
            <Button
              variant="secondary"
              size="md"
              disabled={Boolean(downloadingId) || actionBusy}
              onClick={onClose}
            >
              {t.closeAction}
            </Button>
          </div>
        }
      >
        <div className="space-y-4">
          {!isOnline && (
            <div className="notice notice-warning flex items-start gap-2.5 text-xs">
              <CloudOff className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
              <span>{t.offlineNotice}</span>
            </div>
          )}

          {statusNotice && (
            <div className="notice notice-success text-xs">{statusNotice}</div>
          )}

          {/* Storage Quota & Breakdown Card */}
          <section className="glass-subtle rounded-xl border border-hairline p-4 space-y-3.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                <HardDrive className="w-4 h-4 text-accent shrink-0" aria-hidden="true" />
                <h3 className="text-xs font-semibold text-strong truncate">
                  {t.storageTitle}
                </h3>
              </div>
              <div className="flex items-center gap-1.5">
                {report?.persisted === true ? (
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-success-soft border border-success text-[11px] font-medium text-success">
                    <ShieldCheck className="w-3 h-3" aria-hidden="true" />
                    <span>{t.persistActive}</span>
                  </span>
                ) : report?.persisted === false ? (
                  <Button
                    variant="ghost"
                    size="sm"
                    icon={<ShieldCheck className="w-3.5 h-3.5" aria-hidden="true" />}
                    onClick={() => void handleRequestPersist()}
                  >
                    {t.persistRequest}
                  </Button>
                ) : null}
                <Button
                  variant="ghost"
                  size="icon"
                  aria-label={t.refreshStats}
                  title={t.refreshStats}
                  disabled={loadingReport}
                  onClick={() => void refreshReport()}
                >
                  <RefreshCw
                    className={`w-3.5 h-3.5 ${loadingReport ? 'animate-spin' : ''}`}
                    aria-hidden="true"
                  />
                </Button>
              </div>
            </div>

            {/* Progress bar */}
            <div className="space-y-1.5">
              <div className="flex items-baseline justify-between gap-2 text-xs">
                <span className="font-semibold text-strong tabular-nums">
                  {formatStorageBytes(report?.totalCachedBytes ?? 0)}
                </span>
                <span className="text-[11px] text-subtle tabular-nums">
                  {report?.quotaBytes && report.usageBytes !== null
                    ? `${formatStorageBytes(report.usageBytes)} / ${formatStorageBytes(report.quotaBytes)} (${report.percentUsed ?? 0}%)`
                    : t.storageUnknownQuota}
                </span>
              </div>
              <div className="h-2 w-full rounded-full surface-muted-strong overflow-hidden border border-hairline">
                <div
                  className="h-full rounded-full bg-accent-solid transition-all duration-300"
                  style={{ width: `${usagePercent}%` }}
                />
              </div>
            </div>

            {/* 4-bucket breakdown grid */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              <div className="rounded-lg surface-muted border border-hairline px-2.5 py-2">
                <p className="text-[11px] text-subtle truncate">{t.bucketLessons}</p>
                <p className="text-xs font-semibold text-strong tabular-nums mt-0.5">
                  {formatStorageBytes(report?.lessons.estimatedBytes ?? 0)}
                </p>
                <p className="text-[10px] text-muted tabular-nums">
                  {report?.lessons.entries ?? 0} {t.itemsUnit}
                </p>
              </div>
              <div className="rounded-lg surface-muted border border-hairline px-2.5 py-2">
                <p className="text-[11px] text-subtle truncate">{t.bucketStories}</p>
                <p className="text-xs font-semibold text-strong tabular-nums mt-0.5">
                  {formatStorageBytes(report?.stories.estimatedBytes ?? 0)}
                </p>
                <p className="text-[10px] text-muted tabular-nums">
                  {report?.stories.entries ?? 0} {t.itemsUnit}
                </p>
              </div>
              <div className="rounded-lg surface-muted border border-hairline px-2.5 py-2">
                <p className="text-[11px] text-subtle truncate">{t.bucketTts}</p>
                <p className="text-xs font-semibold text-strong tabular-nums mt-0.5">
                  {formatStorageBytes(report?.ttsAudio.estimatedBytes ?? 0)}
                </p>
                <p className="text-[10px] text-muted tabular-nums">
                  {report?.ttsAudio.entries ?? 0} {t.itemsUnit}
                </p>
              </div>
              <div className="rounded-lg surface-muted border border-hairline px-2.5 py-2">
                <p className="text-[11px] text-subtle truncate">{t.bucketRuntime}</p>
                <p className="text-xs font-semibold text-strong tabular-nums mt-0.5">
                  {formatStorageBytes(report?.runtimeMedia.estimatedBytes ?? 0)}
                </p>
                <p className="text-[10px] text-muted tabular-nums">
                  {report?.runtimeMedia.entries ?? 0} {t.itemsUnit}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 pt-1 border-t border-hairline text-[11px] text-muted">
              <span>{t.syncQueueSafeNote}</span>
              {(report?.pendingSyncCount ?? 0) > 0 && (
                <span className="font-semibold text-accent tabular-nums">
                  {report?.pendingSyncCount} {t.pendingSyncLabel}
                </span>
              )}
            </div>
          </section>

          {/* Audio Inclusion Toggle + Tabs */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div
              className="inline-flex items-center gap-1 p-1 rounded-xl surface-muted-strong border border-hairline"
              role="tablist"
            >
              {(
                [
                  {
                    id: 'downloaded' as const,
                    label: `${t.tabDownloaded} (${downloadedPacks.length})`,
                  },
                  {
                    id: 'lessons' as const,
                    label: `${t.tabLessons} (${packages.length})`,
                  },
                  {
                    id: 'stories' as const,
                    label: `${t.tabStories} (${stories.length})`,
                  },
                ]
              ).map((tab) => {
                const active = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => setActiveTab(tab.id)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer whitespace-nowrap tabular-nums ${
                      active
                        ? 'glass text-strong shadow-soft'
                        : 'text-muted hover:text-strong'
                    }`}
                  >
                    {tab.label}
                  </button>
                );
              })}
            </div>

            {activeTab !== 'downloaded' && (
              <label className="inline-flex items-center gap-2 text-xs text-muted cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={includeAudio}
                  onChange={(e) => setIncludeAudio(e.target.checked)}
                  className="rounded border-hairline accent-[var(--accent)]"
                />
                <Headphones className="w-3.5 h-3.5 text-accent" aria-hidden="true" />
                <span>{t.includeAudioToggle}</span>
              </label>
            )}
          </div>

          {/* Tab Content */}
          {activeTab === 'downloaded' && (
            <div className="space-y-2">
              {downloadedPacks.length === 0 ? (
                <EmptyState
                  icon={<Download className="w-5 h-5" aria-hidden="true" />}
                  title={t.emptyDownloadedTitle}
                  description={t.emptyDownloadedDesc}
                  action={
                    <Button
                      variant="primary"
                      size="md"
                      onClick={() => setActiveTab('lessons')}
                    >
                      {t.tabLessons}
                    </Button>
                  }
                />
              ) : (
                downloadedPacks.map((pack) => (
                  <div
                    key={pack.id}
                    className="glass-subtle rounded-xl border border-hairline px-3.5 py-3 flex items-center justify-between gap-3"
                  >
                    <div className="min-w-0 space-y-0.5">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-accent-soft text-accent text-[10px] font-semibold uppercase">
                          {pack.kind === 'lesson' ? t.lessonKind : t.storyKind}
                        </span>
                        <span className="text-[11px] font-medium text-subtle uppercase">
                          {pack.locale}
                        </span>
                        <span className="text-xs font-semibold text-strong truncate">
                          {pack.title}
                        </span>
                      </div>
                      <p className="text-[11px] text-muted tabular-nums">
                        {formatStorageBytes(pack.estimatedBytes)} · {pack.assetCount}{' '}
                        {t.assetsCountLabel}
                        {pack.audioCount > 0
                          ? ` · ${pack.audioCount} ${t.audioClipsLabel}`
                          : ''}
                      </p>
                    </div>
                    <Button
                      variant="ghost"
                      size="sm"
                      icon={<Trash2 className="w-3.5 h-3.5 text-danger" aria-hidden="true" />}
                      disabled={Boolean(downloadingId) || actionBusy}
                      onClick={() => setConfirmAction({ kind: 'remove-pack', pack })}
                    >
                      {t.removePack}
                    </Button>
                  </div>
                ))
              )}
            </div>
          )}

          {activeTab === 'lessons' && (
            <div className="space-y-2">
              {packages.length === 0 ? (
                <EmptyState
                  icon={<BookOpen className="w-5 h-5" aria-hidden="true" />}
                  title={t.emptyLessonsTitle}
                />
              ) : (
                packages.map((pkg) => {
                  const packId = buildLessonPackId(pkg.id, learningLocale);
                  const savedPack = packsById.get(packId);
                  const isThisDownloading = downloadingId === packId;
                  return (
                    <div
                      key={pkg.id}
                      className="glass-subtle rounded-xl border border-hairline px-3.5 py-3 flex flex-wrap items-center justify-between gap-3"
                    >
                      <div className="min-w-0 flex-1 space-y-0.5">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="text-xs font-semibold text-strong truncate">
                            {getPackageTitle(pkg)}
                          </span>
                          <span className="text-[10px] text-subtle uppercase px-1.5 py-0.5 rounded surface-muted border border-hairline">
                            {pkg.ageBand} · {learningLocale}
                          </span>
                          {savedPack && (
                            <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-success">
                              <CheckCircle2 className="w-3 h-3" aria-hidden="true" />
                              {t.downloadedBadge}
                            </span>
                          )}
                        </div>
                        <p className="text-[11px] text-muted tabular-nums">
                          {pkg.conceptCount} {t.assetsCountLabel}
                          {savedPack
                            ? ` · ${formatStorageBytes(savedPack.estimatedBytes)}`
                            : ''}
                          {isThisDownloading && downloadProgress
                            ? ` · ${t.downloading} (${downloadProgress.phase === 'audio' ? t.audioClipsLabel : t.assetsCountLabel} ${downloadProgress.done}/${downloadProgress.total})`
                            : ''}
                        </p>
                      </div>

                      <div className="flex items-center gap-1.5 shrink-0">
                        {savedPack && (
                          <Button
                            variant="ghost"
                            size="icon"
                            aria-label={t.removePack}
                            title={t.removePack}
                            disabled={Boolean(downloadingId) || actionBusy}
                            onClick={() =>
                              setConfirmAction({ kind: 'remove-pack', pack: savedPack })
                            }
                          >
                            <Trash2 className="w-3.5 h-3.5 text-danger" aria-hidden="true" />
                          </Button>
                        )}
                        <Button
                          variant={savedPack ? 'secondary' : 'primary'}
                          size="sm"
                          disabled={!isOnline || Boolean(downloadingId)}
                          icon={
                            isThisDownloading ? (
                              <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
                            ) : (
                              <Download className="w-3.5 h-3.5" aria-hidden="true" />
                            )
                          }
                          onClick={() => void handleDownloadLesson(pkg)}
                        >
                          {isThisDownloading
                            ? t.downloading
                            : savedPack
                              ? t.updatePack
                              : t.downloadPack}
                        </Button>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          )}

          {activeTab === 'stories' && (
            <div className="space-y-2">
              {loadingStories ? (
                <div className="space-y-2">
                  {[0, 1, 2].map((i) => (
                    <div
                      key={i}
                      className="h-14 rounded-xl surface-muted border border-hairline animate-pulse"
                    />
                  ))}
                </div>
              ) : stories.length === 0 ? (
                <EmptyState
                  icon={<BookOpen className="w-5 h-5" aria-hidden="true" />}
                  title={t.emptyStoriesTitle}
                />
              ) : (
                stories.map((story) => {
                  const packId = buildStoryPackId(story.id, narrationLocale);
                  const savedPack = packsById.get(packId);
                  const isThisDownloading = downloadingId === packId;
                  return (
                    <div
                      key={story.id}
                      className="glass-subtle rounded-xl border border-hairline px-3.5 py-3 flex flex-wrap items-center justify-between gap-3"
                    >
                      <div className="min-w-0 flex-1 space-y-0.5">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="text-xs font-semibold text-strong truncate">
                            {getStoryTitle(story)}
                          </span>
                          <span className="text-[10px] text-subtle uppercase px-1.5 py-0.5 rounded surface-muted border border-hairline">
                            {(story.ageBands?.[0] ?? 'all')} · {narrationLocale}
                          </span>
                          {savedPack && (
                            <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-success">
                              <CheckCircle2 className="w-3 h-3" aria-hidden="true" />
                              {t.downloadedBadge}
                            </span>
                          )}
                        </div>
                        <p className="text-[11px] text-muted tabular-nums">
                          {story.segments.length} {messages.story.pageOf.toLowerCase()}
                          {savedPack
                            ? ` · ${formatStorageBytes(savedPack.estimatedBytes)}`
                            : ''}
                          {isThisDownloading && downloadProgress
                            ? ` · ${t.downloading} (${downloadProgress.phase === 'audio' ? t.audioClipsLabel : t.assetsCountLabel} ${downloadProgress.done}/${downloadProgress.total})`
                            : ''}
                        </p>
                      </div>

                      <div className="flex items-center gap-1.5 shrink-0">
                        {savedPack && (
                          <Button
                            variant="ghost"
                            size="icon"
                            aria-label={t.removePack}
                            title={t.removePack}
                            disabled={Boolean(downloadingId) || actionBusy}
                            onClick={() =>
                              setConfirmAction({ kind: 'remove-pack', pack: savedPack })
                            }
                          >
                            <Trash2 className="w-3.5 h-3.5 text-danger" aria-hidden="true" />
                          </Button>
                        )}
                        <Button
                          variant={savedPack ? 'secondary' : 'primary'}
                          size="sm"
                          disabled={!isOnline || Boolean(downloadingId)}
                          icon={
                            isThisDownloading ? (
                              <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
                            ) : (
                              <Download className="w-3.5 h-3.5" aria-hidden="true" />
                            )
                          }
                          onClick={() => void handleDownloadStory(story)}
                        >
                          {isThisDownloading
                            ? t.downloading
                            : savedPack
                              ? t.updatePack
                              : t.downloadPack}
                        </Button>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          )}
        </div>
      </Modal>

      <ConfirmDialog
        open={Boolean(confirmAction)}
        title={confirmDialogProps?.title ?? ''}
        description={confirmDialogProps?.description}
        confirmLabel={t.confirmAction}
        cancelLabel={t.cancelAction}
        closeLabel={t.closeAction}
        tone="danger"
        busy={actionBusy}
        onConfirm={() => void handleConfirmPendingAction()}
        onCancel={() => setConfirmAction(null)}
      />
    </>
  );
}
