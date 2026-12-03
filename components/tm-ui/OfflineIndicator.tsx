'use client';

import { useEffect, useState } from 'react';
import { CheckCircle2, CloudUpload, WifiOff, X } from 'lucide-react';
import { useOnlineStatus } from '@/hooks/useOnlineStatus';
import {
  clearOfflineQueue,
  getPendingQueueCount,
  subscribeOfflineQueue,
} from '@/lib/offlineQueue';

interface OfflineIndicatorProps {
  locale?: string;
  lastSyncedCount?: number;
}

export function OfflineIndicator({
  locale = 'vi',
  lastSyncedCount = 0,
}: OfflineIndicatorProps) {
  const isOnline = useOnlineStatus();
  const [pendingCount, setPendingCount] = useState(0);
  const [dismissedPending, setDismissedPending] = useState(false);

  useEffect(() => {
    let active = true;
    const refresh = () => {
      void getPendingQueueCount().then((count) => {
        if (active) {
          setPendingCount(count);
          if (count === 0) setDismissedPending(false);
        }
      });
    };
    refresh();
    const unsub = subscribeOfflineQueue(refresh);
    return () => {
      active = false;
      unsub();
    };
  }, []);

  const handleDismissQueued = () => {
    setDismissedPending(true);
    void clearOfflineQueue();
  };

  if (!isOnline) {
    return (
      <div
        role="status"
        className="fixed bottom-20 lg:bottom-4 left-4 z-50 inline-flex items-center gap-2 rounded-xl border notice notice-warning px-3.5 py-2 text-xs font-semibold shadow-soft tabular-nums"
      >
        <WifiOff className="w-4 h-4 shrink-0" aria-hidden="true" />
        <span>
          {locale === 'vi'
            ? pendingCount > 0
              ? `Đang ngoại tuyến · ${pendingCount} tiến độ chờ đồng bộ`
              : 'Đang ngoại tuyến — dùng dữ liệu đã lưu bộ nhớ đệm.'
            : pendingCount > 0
              ? `Offline · ${pendingCount} progress item(s) queued`
              : 'Offline mode — using cached learning content.'}
        </span>
      </div>
    );
  }

  if (pendingCount > 0 && !dismissedPending) {
    return (
      <div
        role="status"
        className="fixed bottom-20 lg:bottom-4 left-4 z-50 inline-flex items-center gap-2 rounded-xl border border-hairline glass-strong px-3.5 py-2 text-xs font-semibold text-strong shadow-soft tabular-nums"
      >
        <CloudUpload
          className="w-4 h-4 text-accent shrink-0"
          aria-hidden="true"
        />
        <span>
          {locale === 'vi'
            ? `Đang đồng bộ ${pendingCount} tiến độ học...`
            : `Syncing ${pendingCount} queued item(s)...`}
        </span>
        <button
          type="button"
          onClick={handleDismissQueued}
          aria-label={locale === 'vi' ? 'Đóng thông báo đồng bộ' : 'Dismiss sync banner'}
          title={locale === 'vi' ? 'Đóng và xóa hàng đợi cũ' : 'Dismiss & clear stale queue'}
          className="ml-1 inline-flex items-center justify-center w-5 h-5 rounded-md text-muted hover:text-strong hover:bg-surface transition-colors cursor-pointer"
        >
          <X className="w-3.5 h-3.5" aria-hidden="true" />
        </button>
      </div>
    );
  }

  if (lastSyncedCount > 0) {
    return (
      <div
        role="status"
        className="fixed bottom-20 lg:bottom-4 left-4 z-50 inline-flex items-center gap-2 rounded-xl border notice notice-success px-3.5 py-2 text-xs font-semibold shadow-soft tabular-nums"
      >
        <CheckCircle2
          className="w-4 h-4 shrink-0"
          aria-hidden="true"
        />
        <span>
          {locale === 'vi'
            ? `Đã đồng bộ ${lastSyncedCount} tiến độ ngoại tuyến.`
            : `Synced ${lastSyncedCount} offline item(s).`}
        </span>
      </div>
    );
  }

  return null;
}
