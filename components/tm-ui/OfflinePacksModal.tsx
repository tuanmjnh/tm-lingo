'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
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
  Search,
  ShieldCheck,
  Square,
  Trash2,
  Volume2,
  X,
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

type BatchScope = 'all' | 'lessons' | 'stories';

interface BatchDownloadState {
  scope: BatchScope;
  total: number;
  completed: number;
  failed: number;
  currentTitle: string;
}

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

const SCROLL_PAGE_SIZE = 10;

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
  const [batchState, setBatchState] = useState<BatchDownloadState | null>(null);
  const [confirmAction, setConfirmAction] =
    useState<PendingConfirmAction | null>(null);
  const [actionBusy, setActionBusy] = useState(false);
  const [statusNotice, setStatusNotice] = useState<{
    tone: 'success' | 'warning';
    text: string;
  } | null>(null);
  const [isOnline, setIsOnline] = useState(
    typeof navigator !== 'undefined' ? navigator.onLine : true
  );
  const [searchQuery, setSearchQuery] = useState('');
  const [visibleCount, setVisibleCount] = useState(SCROLL_PAGE_SIZE);

  const batchCancelRef = useRef(false);
  const scrollContainerRef = useRef<HTMLDivElement | null>(null);
  const loadMoreSentinelRef = useRef<HTMLDivElement | null>(null);

  const isBusyDownloading = Boolean(downloadingId) || Boolean(batchState);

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

  // Reset pagination & scroll position whenever active tab or search query changes
  useEffect(() => {
    setVisibleCount(SCROLL_PAGE_SIZE);
    if (scrollContainerRef.current) {
      scrollContainerRef.current.scrollTop = 0;
    }
  }, [activeTab, searchQuery, open]);

  const packsById = useMemo(() => {
    const map = new Map<string, OfflinePackEntry>();
    for (const pack of report?.packs ?? []) {
      map.set(pack.id, pack);
    }
    return map;
  }, [report?.packs]);

  const downloadedPacks = useMemo(() => report?.packs ?? [], [report?.packs]);

  const getPackageTitle = useCallback(
    (pkg: LearningPackageSummary): string =>
      pkg.titles[interfaceLocale] ||
      pkg.titles[learningLocale] ||
      pkg.titles.vi ||
      pkg.titles.en ||
      pkg.id,
    [interfaceLocale, learningLocale]
  );

  const getStoryTitle = useCallback(
    (story: StoryBook): string =>
      story.titles[interfaceLocale] ||
      story.titles[narrationLocale] ||
      story.titles.vi ||
      story.titles.en ||
      Object.values(story.titles)[0] ||
      story.id,
    [interfaceLocale, narrationLocale]
  );

  const normalizedQuery = searchQuery.trim().toLowerCase();

  const filteredDownloaded = useMemo(() => {
    if (!normalizedQuery) return downloadedPacks;
    return downloadedPacks.filter(
      (pack) =>
        pack.title.toLowerCase().includes(normalizedQuery) ||
        pack.locale.toLowerCase().includes(normalizedQuery) ||
        pack.kind.toLowerCase().includes(normalizedQuery)
    );
  }, [downloadedPacks, normalizedQuery]);

  const filteredLessons = useMemo(() => {
    if (!normalizedQuery) return packages;
    return packages.filter((pkg) => {
      const title = getPackageTitle(pkg).toLowerCase();
      const ageHint = Array.isArray(pkg.ageBand)
        ? pkg.ageBand.join(' ').toLowerCase()
        : String(pkg.ageBand ?? '').toLowerCase();
      return (
        title.includes(normalizedQuery) ||
        ageHint.includes(normalizedQuery) ||
        pkg.id.toLowerCase().includes(normalizedQuery)
      );
    });
  }, [packages, normalizedQuery, getPackageTitle]);

  const filteredStories = useMemo(() => {
    if (!normalizedQuery) return stories;
    return stories.filter((story) => {
      const title = getStoryTitle(story).toLowerCase();
      const ageHint = (story.ageBands ?? []).join(' ').toLowerCase();
      return (
        title.includes(normalizedQuery) ||
        ageHint.includes(normalizedQuery) ||
        story.id.toLowerCase().includes(normalizedQuery)
      );
    });
  }, [stories, normalizedQuery, getStoryTitle]);

  const pendingLessons = useMemo(
    () =>
      packages.filter(
        (pkg) => !packsById.has(buildLessonPackId(pkg.id, learningLocale))
      ),
    [packages, packsById, learningLocale]
  );

  const pendingStories = useMemo(
    () =>
      stories.filter(
        (story) => !packsById.has(buildStoryPackId(story.id, narrationLocale))
      ),
    [stories, packsById, narrationLocale]
  );

  const activeTotalCount =
    activeTab === 'downloaded'
      ? filteredDownloaded.length
      : activeTab === 'lessons'
        ? filteredLessons.length
        : filteredStories.length;

  const hasMoreItems = visibleCount < activeTotalCount;

  // Scroll-triggered pagination using IntersectionObserver inside the dedicated list scroll container
  useEffect(() => {
    if (!open || !hasMoreItems) return;
    const sentinel = loadMoreSentinelRef.current;
    const root = scrollContainerRef.current;
    if (!sentinel || !root || typeof IntersectionObserver === 'undefined') {
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setVisibleCount((prev) =>
            Math.min(activeTotalCount, prev + SCROLL_PAGE_SIZE)
          );
        }
      },
      {
        root,
        rootMargin: '80px',
        threshold: 0.01,
      }
    );

    observer.observe(sentinel);
    return () => observer.disconnect();
  }, [open, hasMoreItems, activeTotalCount, activeTab, visibleCount]);

  const handleDownloadLesson = async (pkg: LearningPackageSummary) => {
    if (isBusyDownloading || !isOnline) return;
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
      setStatusNotice({
        tone: 'warning',
        text: err instanceof Error ? err.message : 'Download failed.',
      });
    } finally {
      setDownloadingId(null);
      setDownloadProgress(null);
    }
  };

  const handleDownloadStory = async (story: StoryBook) => {
    if (isBusyDownloading || !isOnline) return;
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
      setStatusNotice({
        tone: 'warning',
        text: err instanceof Error ? err.message : 'Download failed.',
      });
    } finally {
      setDownloadingId(null);
      setDownloadProgress(null);
    }
  };

  const handleDownloadAll = async (scope: BatchScope) => {
    if (isBusyDownloading || !isOnline) return;

    type QueueJob =
      | { kind: 'lesson'; pkg: LearningPackageSummary; packId: string; title: string }
      | { kind: 'story'; story: StoryBook; packId: string; title: string };

    const queue: QueueJob[] = [];
    if (scope === 'lessons' || scope === 'all') {
      for (const pkg of pendingLessons) {
        queue.push({
          kind: 'lesson',
          pkg,
          packId: buildLessonPackId(pkg.id, learningLocale),
          title: getPackageTitle(pkg),
        });
      }
    }
    if (scope === 'stories' || scope === 'all') {
      for (const story of pendingStories) {
        queue.push({
          kind: 'story',
          story,
          packId: buildStoryPackId(story.id, narrationLocale),
          title: getStoryTitle(story),
        });
      }
    }

    if (queue.length === 0) return;

    batchCancelRef.current = false;
    setStatusNotice(null);
    let completed = 0;
    let failed = 0;

    setBatchState({
      scope,
      total: queue.length,
      completed: 0,
      failed: 0,
      currentTitle: queue[0].title,
    });

    try {
      for (const job of queue) {
        if (batchCancelRef.current) break;
        if (typeof navigator !== 'undefined' && !navigator.onLine) {
          batchCancelRef.current = true;
          break;
        }

        setDownloadingId(job.packId);
        setDownloadProgress({ phase: 'assets', done: 0, total: 1 });
        setBatchState({
          scope,
          total: queue.length,
          completed,
          failed,
          currentTitle: job.title,
        });

        try {
          if (job.kind === 'lesson') {
            await downloadLessonOfflinePack({
              packageId: job.pkg.id,
              title: job.title,
              learningLocale,
              explanationLocale,
              pkg: job.pkg,
              includeAudio,
              onProgress: setDownloadProgress,
            });
          } else {
            await downloadStoryOfflinePack({
              story: job.story,
              narrationLocale,
              includeAudio,
              onProgress: setDownloadProgress,
            });
          }
          completed += 1;
        } catch {
          failed += 1;
        }

        setBatchState({
          scope,
          total: queue.length,
          completed,
          failed,
          currentTitle: job.title,
        });
      }

      await refreshReport();

      if (batchCancelRef.current) {
        setStatusNotice({
          tone: 'warning',
          text: `${t.batchStoppedNotice} (${completed}/${queue.length})`,
        });
      } else if (failed > 0) {
        setStatusNotice({
          tone: 'warning',
          text: `${t.batchPartialErrorNotice} (${completed}/${queue.length})`,
        });
      } else {
        setStatusNotice({
          tone: 'success',
          text: `${t.batchCompletedNotice} (${completed}/${queue.length})`,
        });
      }
    } finally {
      setDownloadingId(null);
      setDownloadProgress(null);
      setBatchState(null);
      batchCancelRef.current = false;
    }
  };

  const handleStopBatch = () => {
    batchCancelRef.current = true;
  };

  const handleRequestPersist = async () => {
    setStatusNotice(null);
    const granted = await requestPersistentStorage();
    await refreshReport();
    if (granted) {
      setStatusNotice({ tone: 'success', text: t.persistGranted });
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

  const remainingAllCount = pendingLessons.length + pendingStories.length;
  const activeScope: BatchScope =
    activeTab === 'lessons'
      ? 'lessons'
      : activeTab === 'stories'
        ? 'stories'
        : 'all';
  const activePendingCount =
    activeScope === 'lessons'
      ? pendingLessons.length
      : activeScope === 'stories'
        ? pendingStories.length
        : remainingAllCount;
  const activeDownloadAllLabel =
    activeScope === 'lessons'
      ? t.downloadAllLessonsAction
      : activeScope === 'stories'
        ? t.downloadAllStoriesAction
        : t.downloadAllAction;

  const visibleDownloaded = filteredDownloaded.slice(0, visibleCount);
  const visibleLessons = filteredLessons.slice(0, visibleCount);
  const visibleStories = filteredStories.slice(0, visibleCount);
  const shownCount = Math.min(visibleCount, activeTotalCount);

  const batchPercent = batchState
    ? Math.min(
        100,
        Math.round(
          ((batchState.completed + batchState.failed) / Math.max(1, batchState.total)) *
            100
        )
      )
    : 0;

  return (
    <>
      <Modal
        open={open}
        onClose={onClose}
        busy={isBusyDownloading || actionBusy}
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
                disabled={isBusyDownloading || (report?.ttsAudio.entries ?? 0) === 0}
                onClick={() => setConfirmAction({ kind: 'clear-tts' })}
              >
                {t.clearTtsCache}
              </Button>
              <Button
                variant="ghost"
                size="sm"
                icon={<Layers className="w-3.5 h-3.5" aria-hidden="true" />}
                disabled={isBusyDownloading || (report?.runtimeMedia.entries ?? 0) === 0}
                onClick={() => setConfirmAction({ kind: 'clear-runtime' })}
              >
                {t.clearRuntimeCache}
              </Button>
              <Button
                variant="danger"
                size="sm"
                icon={<Trash2 className="w-3.5 h-3.5" aria-hidden="true" />}
                disabled={
                  isBusyDownloading ||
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
              disabled={isBusyDownloading || actionBusy}
              onClick={onClose}
            >
              {t.closeAction}
            </Button>
          </div>
        }
      >
        <div className="space-y-3.5">
          {!isOnline && (
            <div className="notice notice-warning flex items-start gap-2.5 text-xs">
              <CloudOff className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
              <span>{t.offlineNotice}</span>
            </div>
          )}

          {statusNotice && (
            <div
              className={`notice text-xs ${
                statusNotice.tone === 'warning'
                  ? 'notice-warning'
                  : 'notice-success'
              }`}
            >
              {statusNotice.text}
            </div>
          )}

          {/* Storage Quota & Breakdown Card */}
          <section className="glass-subtle rounded-xl border border-hairline p-3.5 sm:p-4 space-y-3">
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
                  disabled={loadingReport || isBusyDownloading}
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

          {/* Active Batch Download Progress Banner */}
          {batchState && (
            <section className="rounded-xl border border-accent bg-accent-soft p-3 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 min-w-0">
                  <Loader2
                    className="w-3.5 h-3.5 text-accent animate-spin shrink-0"
                    aria-hidden="true"
                  />
                  <p className="text-xs font-semibold text-strong truncate tabular-nums">
                    {t.batchDownloadingTitle} ({batchState.completed + batchState.failed}/
                    {batchState.total})
                  </p>
                </div>
                <Button
                  variant="danger"
                  size="sm"
                  icon={<Square className="w-3 h-3" aria-hidden="true" />}
                  onClick={handleStopBatch}
                >
                  {t.stopDownloadAction}
                </Button>
              </div>
              <p className="text-[11px] text-muted truncate">
                {batchState.currentTitle}
                {downloadProgress
                  ? ` · ${downloadProgress.phase === 'audio' ? t.audioClipsLabel : t.assetsCountLabel} ${downloadProgress.done}/${downloadProgress.total}`
                  : ''}
              </p>
              <div className="h-1.5 w-full rounded-full surface-base overflow-hidden">
                <div
                  className="h-full rounded-full bg-accent-solid transition-all duration-300"
                  style={{ width: `${Math.max(4, batchPercent)}%` }}
                />
              </div>
            </section>
          )}

          {/* Tabs + Download All Action Row */}
          <div className="flex flex-wrap items-center justify-between gap-2.5">
            <div
              className="inline-flex items-center gap-1 p-1 rounded-xl surface-muted-strong border border-hairline overflow-x-auto no-scrollbar max-w-full"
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
                    className={`px-2.5 sm:px-3 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0 tabular-nums ${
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

            <div className="flex items-center gap-2 shrink-0">
              {activePendingCount > 0 ? (
                <Button
                  variant="primary"
                  size="sm"
                  icon={<Download className="w-3.5 h-3.5" aria-hidden="true" />}
                  disabled={!isOnline || isBusyDownloading || loadingStories}
                  onClick={() => void handleDownloadAll(activeScope)}
                >
                  {activeDownloadAllLabel} ({activePendingCount})
                </Button>
              ) : packages.length + stories.length > 0 ? (
                <span className="inline-flex items-center gap-1 px-2 py-1 rounded-md bg-success-soft border border-success text-[11px] font-medium text-success">
                  <CheckCircle2 className="w-3 h-3" aria-hidden="true" />
                  <span>{t.allDownloadedLabel}</span>
                </span>
              ) : null}
            </div>
          </div>

          {/* Search Filter + Audio Toggle Toolbar */}
          <div className="flex flex-wrap items-center justify-between gap-2.5">
            <div className="relative flex-1 min-w-[180px]">
              <Search
                className="w-3.5 h-3.5 text-subtle absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                aria-hidden="true"
              />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                maxLength={80}
                placeholder={t.searchPlaceholder}
                aria-label={t.searchPlaceholder}
                className="field field-sm field-icon pr-8 text-xs"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  aria-label={t.closeAction}
                  className="absolute right-2 top-1/2 -translate-y-1/2 p-1 rounded text-subtle hover:text-strong cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
              )}
            </div>

            <label className="inline-flex items-center gap-2 text-xs text-muted cursor-pointer select-none shrink-0">
              <input
                type="checkbox"
                checked={includeAudio}
                disabled={isBusyDownloading}
                onChange={(e) => setIncludeAudio(e.target.checked)}
                className="rounded border-hairline accent-[var(--accent-600)]"
              />
              <Headphones className="w-3.5 h-3.5 text-accent" aria-hidden="true" />
              <span>{t.includeAudioToggle}</span>
            </label>
          </div>

          {/* Dedicated Scrollable List Container with Infinite-Scroll Pagination */}
          <div className="rounded-xl border border-hairline surface-muted p-2 space-y-2">
            <div
              ref={scrollContainerRef}
              className="max-h-[38dvh] sm:max-h-[320px] min-h-0 overflow-y-auto pr-1 space-y-2"
            >
              {activeTab === 'downloaded' && (
                <>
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
                  ) : visibleDownloaded.length === 0 ? (
                    <EmptyState
                      icon={<Search className="w-5 h-5" aria-hidden="true" />}
                      title={t.noSearchMatches}
                    />
                  ) : (
                    visibleDownloaded.map((pack) => (
                      <div
                        key={pack.id}
                        className="glass-subtle rounded-xl border border-hairline px-3.5 py-2.5 flex items-center justify-between gap-3"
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
                          disabled={isBusyDownloading || actionBusy}
                          onClick={() => setConfirmAction({ kind: 'remove-pack', pack })}
                        >
                          {t.removePack}
                        </Button>
                      </div>
                    ))
                  )}
                </>
              )}

              {activeTab === 'lessons' && (
                <>
                  {packages.length === 0 ? (
                    <EmptyState
                      icon={<BookOpen className="w-5 h-5" aria-hidden="true" />}
                      title={t.emptyLessonsTitle}
                    />
                  ) : visibleLessons.length === 0 ? (
                    <EmptyState
                      icon={<Search className="w-5 h-5" aria-hidden="true" />}
                      title={t.noSearchMatches}
                    />
                  ) : (
                    visibleLessons.map((pkg) => {
                      const packId = buildLessonPackId(pkg.id, learningLocale);
                      const savedPack = packsById.get(packId);
                      const isThisDownloading = downloadingId === packId;
                      return (
                        <div
                          key={pkg.id}
                          className="glass-subtle rounded-xl border border-hairline px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-3"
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
                                disabled={isBusyDownloading || actionBusy}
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
                              disabled={!isOnline || isBusyDownloading}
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
                </>
              )}

              {activeTab === 'stories' && (
                <>
                  {loadingStories ? (
                    <div className="space-y-2">
                      {[0, 1, 2].map((i) => (
                        <div
                          key={i}
                          className="h-14 rounded-xl surface-base border border-hairline animate-pulse"
                        />
                      ))}
                    </div>
                  ) : stories.length === 0 ? (
                    <EmptyState
                      icon={<BookOpen className="w-5 h-5" aria-hidden="true" />}
                      title={t.emptyStoriesTitle}
                    />
                  ) : visibleStories.length === 0 ? (
                    <EmptyState
                      icon={<Search className="w-5 h-5" aria-hidden="true" />}
                      title={t.noSearchMatches}
                    />
                  ) : (
                    visibleStories.map((story) => {
                      const packId = buildStoryPackId(story.id, narrationLocale);
                      const savedPack = packsById.get(packId);
                      const isThisDownloading = downloadingId === packId;
                      return (
                        <div
                          key={story.id}
                          className="glass-subtle rounded-xl border border-hairline px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-3"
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
                                disabled={isBusyDownloading || actionBusy}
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
                              disabled={!isOnline || isBusyDownloading}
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
                </>
              )}

              {/* Infinite scroll sentinel */}
              {hasMoreItems && (
                <div
                  ref={loadMoreSentinelRef}
                  className="py-2 flex items-center justify-center gap-2 text-[11px] text-subtle"
                >
                  <span>{t.scrollMoreHint}</span>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() =>
                      setVisibleCount((prev) =>
                        Math.min(activeTotalCount, prev + SCROLL_PAGE_SIZE)
                      )
                    }
                  >
                    {t.loadMoreAction}
                  </Button>
                </div>
              )}
            </div>

            {/* Scroll list footer counter */}
            {activeTotalCount > 0 && (
              <div className="px-2 pt-1.5 border-t border-hairline flex items-center justify-between text-[11px] text-subtle tabular-nums">
                <span>
                  {t.showingItemsLabel} {shownCount} / {activeTotalCount} {t.packsUnit}
                </span>
                {hasMoreItems && <span>{t.scrollMoreHint}</span>}
              </div>
            )}
          </div>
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
