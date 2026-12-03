'use client';

import { useCallback, useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion } from 'motion/react';
import { Bell, CheckCheck, X } from 'lucide-react';
import type { NotificationCampaign } from '@/packages/contracts/types';
import { apiClient } from '@/lib/apiClient';
import { acquireOverlayScrollLock } from '@/lib/overlayScrollLock';
import { Button } from '@/components/tm-ui/Button';

interface NotificationBellProps {
  userId: string;
  interfaceLocale: string;
  onNavigateTab: (
    tab: 'home' | 'learn' | 'games' | 'stories' | 'audiobooks' | 'parents'
  ) => void;
}

function getReadStorageKey(userId: string) {
  return `tm_lingo_read_notifs_${userId}`;
}

function loadReadIds(userId: string): string[] {
  try {
    const raw = window.localStorage.getItem(getReadStorageKey(userId));
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed)
      ? parsed.filter((x) => typeof x === 'string')
      : [];
  } catch {
    return [];
  }
}

export function NotificationBell({
  userId,
  interfaceLocale,
  onNavigateTab,
}: NotificationBellProps) {
  const isVi = interfaceLocale === 'vi';
  const [open, setOpen] = useState(false);
  const [mounted, setMounted] = useState(false);
  const [items, setItems] = useState<NotificationCampaign[]>([]);
  const [readIds, setReadIds] = useState<string[]>(() => loadReadIds(userId));
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    setReadIds(loadReadIds(userId));
  }, [userId]);

  const fetchNotifications = useCallback(async () => {
    setLoading(true);
    try {
      const res = await apiClient.getNotificationInbox();
      setItems(res.notifications.slice(0, 15));
    } catch {
      // non-blocking
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void fetchNotifications();
  }, [fetchNotifications]);

  // Refresh when slideover opens
  useEffect(() => {
    if (open) {
      void fetchNotifications();
    }
  }, [open, fetchNotifications]);

  // Close slideover on Escape and lock shell scroll while open
  useEffect(() => {
    if (!open) return;
    const releaseScrollLock = acquireOverlayScrollLock();
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      releaseScrollLock();
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [open]);

  const saveReadIds = (next: string[]) => {
    setReadIds(next);
    try {
      window.localStorage.setItem(
        getReadStorageKey(userId),
        JSON.stringify(next)
      );
    } catch {
      // ignore storage quota errors
    }
  };

  const unreadCount = items.filter((item) => !readIds.includes(item.id)).length;

  const markAllRead = () => {
    const merged = Array.from(
      new Set([...readIds, ...items.map((i) => i.id)])
    );
    saveReadIds(merged);
  };

  const handleOpenItem = (item: NotificationCampaign) => {
    if (!readIds.includes(item.id)) {
      saveReadIds([...readIds, item.id]);
    }
    setOpen(false);
    if (item.targetUrl.includes('audiobooks')) {
      onNavigateTab('audiobooks');
    } else if (item.targetUrl.includes('stories')) {
      onNavigateTab('stories');
    } else if (item.targetUrl.includes('parents')) {
      onNavigateTab('parents');
    } else if (item.targetUrl.includes('home')) {
      onNavigateTab('home');
    } else {
      onNavigateTab('learn');
    }
  };

  const slideoverPortal =
    mounted && typeof document !== 'undefined'
      ? createPortal(
          <AnimatePresence>
            {open && (
              <div
                className="fixed inset-0 z-[70] flex justify-end overflow-hidden"
                role="dialog"
                aria-modal="true"
                aria-label={isVi ? 'Hộp thư thông báo' : 'Notification inbox'}
              >
                {/* Backdrop */}
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.18 }}
                  onClick={() => setOpen(false)}
                  className="fixed inset-0 scrim backdrop-blur-[2px] touch-none"
                  aria-hidden="true"
                />

                {/* Slideover Drawer */}
                <motion.aside
                  initial={{ x: '100%' }}
                  animate={{ x: 0 }}
                  exit={{ x: '100%' }}
                  transition={{
                    duration: 0.24,
                    ease: [0.16, 1, 0.3, 1],
                  }}
                  className="relative z-10 w-full max-w-md glass-strong border-l border-hairline shadow-overlay h-full max-h-full flex flex-col overflow-hidden"
                >
                  {/* Drawer Header */}
                  <div className="px-5 py-4 border-b border-hairline flex items-center justify-between gap-3 shrink-0">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span className="inline-flex items-center justify-center w-8 h-8 rounded-lg bg-accent-soft text-accent shrink-0">
                        <Bell className="w-4 h-4" aria-hidden="true" />
                      </span>
                      <div className="min-w-0">
                        <h2 className="text-base font-bold text-strong truncate">
                          {isVi ? 'Thông báo của bạn' : 'Your notifications'}
                        </h2>
                        <p className="text-xs text-subtle tabular-nums">
                          {unreadCount > 0
                            ? isVi
                              ? `${unreadCount} thông báo chưa đọc`
                              : `${unreadCount} unread`
                            : isVi
                              ? 'Bạn đã xem hết thông báo'
                              : 'All caught up'}
                        </p>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => setOpen(false)}
                      aria-label={isVi ? 'Đóng thông báo' : 'Close notifications'}
                      className="inline-flex items-center justify-center w-8 h-8 rounded-lg text-subtle hover:bg-surface-strong hover:text-strong transition-colors shrink-0 cursor-pointer"
                    >
                      <X className="w-4 h-4" aria-hidden="true" />
                    </button>
                  </div>

                  {/* Quick Action Row */}
                  {unreadCount > 0 && (
                    <div className="px-5 py-2.5 border-b border-hairline surface-muted flex items-center justify-end shrink-0">
                      <button
                        type="button"
                        onClick={markAllRead}
                        className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-semibold text-accent hover:bg-accent-soft transition-colors cursor-pointer"
                      >
                        <CheckCheck className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>
                          {isVi ? 'Đánh dấu tất cả đã đọc' : 'Mark all read'}
                        </span>
                      </button>
                    </div>
                  )}

                  {/* Scrollable Notification List */}
                  <div className="tm-scroll-pane flex-1 min-h-0 overflow-y-auto overscroll-y-contain touch-pan-y divide-y divide-hairline">
                    {loading && items.length === 0 ? (
                      <div className="px-5 py-12 text-center text-sm text-subtle">
                        {isVi
                          ? 'Đang tải thông báo...'
                          : 'Loading notifications...'}
                      </div>
                    ) : items.length === 0 ? (
                      <div className="px-6 py-14 text-center space-y-2">
                        <div className="mx-auto w-11 h-11 rounded-2xl surface-muted-strong flex items-center justify-center text-subtle">
                          <Bell className="w-5 h-5" aria-hidden="true" />
                        </div>
                        <p className="text-sm font-semibold text-strong">
                          {isVi
                            ? 'Hiện chưa có thông báo mới'
                            : 'No new notifications'}
                        </p>
                        <p className="text-xs text-subtle">
                          {isVi
                            ? 'Nhắc nhở học tập và cập nhật bài học sẽ hiển thị tại đây.'
                            : 'Study reminders and lesson updates will appear here.'}
                        </p>
                      </div>
                    ) : (
                      items.map((item) => {
                        const isUnread = !readIds.includes(item.id);
                        return (
                          <button
                            key={item.id}
                            type="button"
                            onClick={() => handleOpenItem(item)}
                            className={`w-full text-left px-5 py-4 transition-colors hover:bg-surface cursor-pointer ${
                              isUnread
                                ? 'bg-accent-soft'
                                : 'glass'
                            }`}
                          >
                            <div className="flex items-start justify-between gap-3">
                              <p
                                className={`text-sm leading-snug ${
                                  isUnread
                                    ? 'font-semibold text-strong'
                                    : 'font-medium text-muted'
                                }`}
                              >
                                {item.title}
                              </p>
                              <span className="text-[11px] text-subtle shrink-0 tabular-nums pt-0.5">
                                {item.scheduledFor ??
                                  (item.lastSentAt
                                    ? new Date(
                                        item.lastSentAt
                                      ).toLocaleTimeString([], {
                                        hour: '2-digit',
                                        minute: '2-digit',
                                      })
                                    : item.locale.toUpperCase())}
                              </span>
                            </div>
                            <p className="mt-1.5 text-xs text-muted leading-relaxed">
                              {item.body}
                            </p>
                          </button>
                        );
                      })
                    )}
                  </div>
                </motion.aside>
              </div>
            )}
          </AnimatePresence>,
          document.body
        )
      : null;

  return (
    <>
      <Button
        variant="secondary"
        size="square"
        onClick={() => setOpen(true)}
        aria-label={isVi ? 'Mở thông báo' : 'Open notifications'}
        aria-expanded={open}
        aria-haspopup="dialog"
        title={isVi ? 'Thông báo' : 'Notifications'}
        className={`relative shrink-0 ${
          open ? 'border-accent bg-accent-soft text-accent' : ''
        }`}
      >
        <Bell className="w-4 h-4" aria-hidden="true" />
        {unreadCount > 0 && (
          <span className="absolute -top-1 -right-1 min-w-[16px] h-4 px-1 rounded-full bg-accent-solid text-[10px] font-semibold leading-none flex items-center justify-center tabular-nums">
            {unreadCount > 9 ? '9+' : unreadCount}
          </span>
        )}
      </Button>

      {slideoverPortal}
    </>
  );
}
