'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  Bell,
  BookOpen,
  CheckCheck,
  Database,
  FileCheck2,
  RefreshCw,
} from 'lucide-react';
import type { AuthUserProfile } from '@/packages/contracts/types';
import type { AdminSection } from '@/lib/adminRoutes';
import { apiClient } from '@/lib/apiClient';
import { formatRelativeTime } from '@/lib/formatRelativeTime';
import { SlideOver } from '@/components/tm-ui/SlideOver';
import { Button } from '@/components/tm-ui/Button';
import { EmptyState } from '@/components/tm-ui/EmptyState';

interface AdminAlertItem {
  id: string;
  kind: 'review' | 'system' | 'audit';
  title: string;
  body: string;
  timestamp: string;
  targetSection: AdminSection;
  tone: 'warning' | 'info' | 'neutral';
}

interface AdminNotificationBellProps {
  uiLocale: string;
  staffUser: AuthUserProfile;
  onNavigateSection: (section: AdminSection) => void;
}

const READ_KEY_PREFIX = 'tm-lingo-admin-notif-read-v1:';

function loadReadIds(staffId: string): Set<string> {
  if (typeof window === 'undefined') return new Set();
  try {
    const raw = window.localStorage.getItem(`${READ_KEY_PREFIX}${staffId}`);
    if (!raw) return new Set();
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed)
      ? new Set(parsed.filter((v): v is string => typeof v === 'string'))
      : new Set();
  } catch {
    return new Set();
  }
}

function saveReadIds(staffId: string, ids: Set<string>): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(
      `${READ_KEY_PREFIX}${staffId}`,
      JSON.stringify(Array.from(ids).slice(-120))
    );
  } catch {
    // ignore quota errors
  }
}

export const AdminNotificationBell: React.FC<AdminNotificationBellProps> = ({
  uiLocale,
  staffUser,
  onNavigateSection,
}) => {
  const isVi = uiLocale.startsWith('vi');
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [items, setItems] = useState<AdminAlertItem[]>([]);
  const [filter, setFilter] = useState<'all' | 'review' | 'system' | 'audit'>('all');
  const [readIds, setReadIds] = useState<Set<string>>(() =>
    loadReadIds(staffUser.id)
  );

  useEffect(() => {
    setReadIds(loadReadIds(staffUser.id));
  }, [staffUser.id]);

  const fetchAlerts = useCallback(async () => {
    setLoading(true);
    try {
      const [healthRes, pkgRes, storyRes, auditRes] = await Promise.all([
        apiClient.getHealth().catch(() => null),
        apiClient.listCmsPackages().catch(() => null),
        apiClient.listCmsStories().catch(() => null),
        apiClient.listAuditLogs(10).catch(() => null),
      ]);

      const next: AdminAlertItem[] = [];
      const nowIso = new Date().toISOString();

      // 1. Runtime & infrastructure warnings
      if (healthRes?.databaseMode === 'in-memory') {
        next.push({
          id: 'sys:db-in-memory',
          kind: 'system',
          tone: 'warning',
          title: isVi
            ? 'CMS đang chạy chế độ bộ nhớ tạm'
            : 'CMS is running in-memory',
          body: isVi
            ? 'Chưa kết nối MONGODB_URI. Mọi thay đổi CMS/ngôn ngữ sẽ mất khi khởi động lại server.'
            : 'MONGODB_URI is not configured. CMS edits will reset when the server restarts.',
          timestamp: nowIso,
          targetSection: 'overview',
        });
      }

      if (
        healthRes?.storageProvider &&
        healthRes.storageProvider.toLowerCase().includes('local')
      ) {
        next.push({
          id: 'sys:storage-local',
          kind: 'system',
          tone: 'info',
          title: isVi
            ? 'Chưa kết nối kho lưu trữ đám mây'
            : 'Cloud object storage not connected',
          body: isVi
            ? 'Học liệu tải lên đang lưu cục bộ tạm thời. Kết nối R2, S3, Supabase hoặc Cloudinary.'
            : 'Uploaded media is stored locally. Connect R2, S3, Supabase, or Cloudinary.',
          timestamp: nowIso,
          targetSection: 'storage-providers',
        });
      }

      // 2. Editorial moderation queue (in_review packages & stories)
      const packages = (pkgRes?.packages ?? []).filter((p) => !p.archivedAt);
      const inReviewPackages = packages.filter((p) => p.status === 'in_review');
      for (const pkg of inReviewPackages.slice(0, 5)) {
        const titleText =
          pkg.titles?.[isVi ? 'vi' : 'en'] ||
          pkg.titles?.vi ||
          pkg.titles?.en ||
          pkg.id;
        next.push({
          id: `review:pkg:${pkg.id}:${pkg.updatedAt}`,
          kind: 'review',
          tone: 'warning',
          title: isVi
            ? `Gói bài học chờ duyệt: ${titleText}`
            : `Package awaiting review: ${titleText}`,
          body: isVi
            ? `Nhóm tuổi ${pkg.ageBand.join(', ')} · Cần kiểm duyệt trước khi xuất bản.`
            : `Age band ${pkg.ageBand.join(', ')} · Ready for editorial approval.`,
          timestamp: pkg.updatedAt || nowIso,
          targetSection: 'cms',
        });
      }

      const stories = (storyRes?.stories ?? []).filter((s) => !s.archivedAt);
      const inReviewStories = stories.filter((s) => s.status === 'in_review');
      for (const story of inReviewStories.slice(0, 5)) {
        const titleText =
          story.titles?.[isVi ? 'vi' : 'en'] ||
          story.titles?.vi ||
          story.titles?.en ||
          story.id;
        next.push({
          id: `review:story:${story.id}:${story.updatedAt}`,
          kind: 'review',
          tone: 'warning',
          title: isVi
            ? `Truyện song ngữ chờ duyệt: ${titleText}`
            : `Story awaiting review: ${titleText}`,
          body: isVi
            ? `Nhóm tuổi ${story.ageBands.join(', ')} · Kiểm tra an toàn nội dung & âm thanh.`
            : `Age bands ${story.ageBands.join(', ')} · Review content safety & narration.`,
          timestamp: story.updatedAt || nowIso,
          targetSection: 'cms',
        });
      }

      // 3. Recent staff audit activity
      const logs = auditRes?.logs ?? [];
      for (const log of logs.slice(0, 8)) {
        next.push({
          id: `audit:${log.id}`,
          kind: 'audit',
          tone: 'neutral',
          title: log.summary || log.action,
          body: `${log.actorName || log.actorEmail || 'Staff'} · ${log.modelName || log.action}`,
          timestamp: log.at || nowIso,
          targetSection: 'users',
        });
      }

      setItems(next);
    } finally {
      setLoading(false);
    }
  }, [isVi]);

  useEffect(() => {
    void fetchAlerts();
  }, [fetchAlerts]);

  useEffect(() => {
    if (open) {
      void fetchAlerts();
    }
  }, [open, fetchAlerts]);

  const unreadCount = useMemo(
    () => items.filter((item) => !readIds.has(item.id)).length,
    [items, readIds]
  );

  const visibleItems = useMemo(
    () =>
      filter === 'all' ? items : items.filter((item) => item.kind === filter),
    [items, filter]
  );

  const markRead = (id: string) => {
    setReadIds((prev) => {
      if (prev.has(id)) return prev;
      const next = new Set(prev);
      next.add(id);
      saveReadIds(staffUser.id, next);
      return next;
    });
  };

  const markAllRead = () => {
    const next = new Set(readIds);
    for (const item of items) next.add(item.id);
    setReadIds(next);
    saveReadIds(staffUser.id, next);
  };

  const handleOpenItem = (item: AdminAlertItem) => {
    markRead(item.id);
    setOpen(false);
    onNavigateSection(item.targetSection);
  };

  const renderIcon = (item: AdminAlertItem) => {
    if (item.kind === 'review') {
      return <FileCheck2 className="w-4 h-4 text-warning" />;
    }
    if (item.kind === 'system') {
      return item.tone === 'warning' ? (
        <AlertTriangle className="w-4 h-4 text-warning" />
      ) : (
        <Database className="w-4 h-4 text-accent" />
      );
    }
    return <Activity className="w-4 h-4 text-muted" />;
  };

  return (
    <>
      <Button
        variant="secondary"
        size="square"
        onClick={() => setOpen(true)}
        aria-label={isVi ? 'Thông báo vận hành quản trị' : 'Admin operational alerts'}
        title={isVi ? 'Thông báo quản trị' : 'Admin alerts'}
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

      <SlideOver
        open={open}
        onClose={() => setOpen(false)}
        title={isVi ? 'Trung tâm thông báo quản trị' : 'Admin Operations Feed'}
        description={
          isVi
            ? 'Hàng đợi kiểm duyệt nội dung, cảnh báo hạ tầng và hoạt động nhân sự.'
            : 'Editorial review queue, runtime health alerts, and staff activity.'
        }
        closeLabel={isVi ? 'Đóng' : 'Close'}
        width="md"
        footer={
          <div className="flex w-full items-center justify-between gap-2">
            <Button
              variant="ghost"
              size="sm"
              icon={<RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />}
              onClick={() => void fetchAlerts()}
              disabled={loading}
            >
              {isVi ? 'Làm mới' : 'Refresh'}
            </Button>
            <Button
              variant="secondary"
              size="sm"
              icon={<CheckCheck className="w-3.5 h-3.5" />}
              onClick={markAllRead}
              disabled={unreadCount === 0}
            >
              {isVi ? 'Đánh dấu đã đọc' : 'Mark all read'}
            </Button>
          </div>
        }
      >
        <div className="space-y-4">
          {/* Category Filter */}
          <div className="flex flex-wrap items-center gap-1.5">
            {(
              [
                { id: 'all', label: isVi ? 'Tất cả' : 'All' },
                { id: 'review', label: isVi ? 'Chờ duyệt' : 'Review' },
                { id: 'system', label: isVi ? 'Hệ thống' : 'System' },
                { id: 'audit', label: isVi ? 'Nhật ký' : 'Audit' },
              ] as const
            ).map((tab) => {
              const active = filter === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setFilter(tab.id)}
                  className={`rounded-md border px-2.5 py-1 text-[11px] font-medium transition-colors cursor-pointer ${
                    active
                      ? 'surface-selected text-strong'
                      : 'border-hairline surface-muted text-muted hover:text-strong'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>

          {loading && items.length === 0 ? (
            <div className="space-y-2">
              {[0, 1, 2].map((idx) => (
                <div
                  key={idx}
                  className="h-16 rounded-xl border border-hairline surface-muted animate-pulse"
                />
              ))}
            </div>
          ) : visibleItems.length === 0 ? (
            <EmptyState
              icon={<BookOpen className="w-5 h-5" />}
              title={
                isVi
                  ? 'Không có cảnh báo vận hành nào'
                  : 'All clear — no operational alerts'
              }
              description={
                isVi
                  ? 'Hệ thống ổn định và chưa có mục chờ duyệt mới.'
                  : 'Runtime is healthy and there are no pending items in this filter.'
              }
            />
          ) : (
            <div className="space-y-2">
              {visibleItems.map((item) => {
                const isUnread = !readIds.has(item.id);
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleOpenItem(item)}
                    className={`w-full text-left rounded-xl border p-3 transition-colors cursor-pointer flex items-start gap-3 ${
                      isUnread
                        ? 'border-accent bg-accent-soft hover:bg-surface'
                        : 'border-hairline surface-muted hover:bg-surface'
                    }`}
                  >
                    <div className="mt-0.5 shrink-0">{renderIcon(item)}</div>
                    <div className="min-w-0 flex-1 space-y-1">
                      <div className="flex items-start justify-between gap-2">
                        <p className="text-xs font-medium text-strong leading-snug">
                          {item.title}
                        </p>
                        {isUnread && (
                          <span className="w-2 h-2 rounded-full bg-accent-solid shrink-0 mt-1" />
                        )}
                      </div>
                      <p className="text-[11px] text-muted leading-relaxed">
                        {item.body}
                      </p>
                      <p className="text-[10px] text-subtle tabular-nums">
                        {formatRelativeTime(item.timestamp, uiLocale)}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </SlideOver>
    </>
  );
};
