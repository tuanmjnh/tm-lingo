'use client';

import { useCallback, useEffect, useState } from 'react';
import {
  Bell,
  BellRing,
  Check,
  Edit3,
  Plus,
  Send,
  Smartphone,
  Trash2,
} from 'lucide-react';
import { z } from 'zod';
import type {
  DeleteMode,
  NotificationCampaign,
  NotificationCategory,
  NotificationDeliveryLog,
  NotificationStatus,
  PushSubscriptionSummary,
} from '@/packages/contracts/types';
import { apiClient } from '@/lib/apiClient';
import {
  getPushSupportState,
  showLocalPreviewNotification,
  subscribeBrowserToPush,
  type PushSupportState,
} from '@/lib/pushClient';
import { PWAInstallButton } from '@/components/tm-ui/PWAInstallButton';
import { useOnlineStatus } from '@/hooks/useOnlineStatus';
import { DeleteActionsControl } from '@/components/admin/DeleteActionsControl';
import { Select } from '@/components/tm-ui/Select';
import { Modal } from '@/components/tm-ui/Modal';
import { Button } from '@/components/tm-ui/Button';
import { EmptyState } from '@/components/tm-ui/EmptyState';

interface NotificationManagerProps {
  interfaceLocale: string;
  canHardDelete?: boolean;
  embedded?: boolean;
}

const ALL_CATEGORIES: NotificationCategory[] = [
  'reminder',
  'story',
  'progress',
  'announcement',
];

const campaignFormSchema = z.object({
  title: z.string().trim().min(2, 'Tiêu đề tối thiểu 2 ký tự').max(100),
  body: z.string().trim().min(4, 'Nội dung tối thiểu 4 ký tự').max(280),
  category: z.enum(['reminder', 'story', 'progress', 'announcement']),
  locale: z.string().trim().min(2).max(16),
  targetUrl: z.string().trim().min(1).max(120),
  status: z.enum(['draft', 'scheduled', 'sent']),
  scheduledFor: z.string().nullable(),
});

export function NotificationManager({
  interfaceLocale,
  canHardDelete = false,
  embedded = false,
}: NotificationManagerProps) {
  const isVi = interfaceLocale === 'vi';
  const isOnline = useOnlineStatus();

  const [campaigns, setCampaigns] = useState<NotificationCampaign[]>([]);
  const [logs, setLogs] = useState<NotificationDeliveryLog[]>([]);
  const [subscriptions, setSubscriptions] = useState<PushSubscriptionSummary[]>(
    []
  );
  const [statusFilter, setStatusFilter] = useState<
    'all' | NotificationStatus | 'archived'
  >('all');
  const [pushSupport, setPushSupport] = useState<PushSupportState>({
    supported: false,
    permission: 'unsupported',
    serviceWorkerReady: false,
  });

  // Create / Edit Campaign Modal state
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [category, setCategory] = useState<NotificationCategory>('reminder');
  const [locale, setLocale] = useState(interfaceLocale);
  const [targetUrl, setTargetUrl] = useState('/');
  const [status, setStatus] = useState<NotificationStatus>('draft');
  const [scheduledFor, setScheduledFor] = useState('19:30');
  const [formError, setFormError] = useState<string | null>(null);

  // Device subscription state
  const [deviceLabel, setDeviceLabel] = useState('Admin test browser');
  const [selectedTopics, setSelectedTopics] =
    useState<NotificationCategory[]>([...ALL_CATEGORIES]);

  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const categoryLabels: Record<NotificationCategory, string> = isVi
    ? {
        reminder: 'Nhắc học nhẹ nhàng',
        story: 'Truyện kể mới',
        progress: 'Tóm tắt tiến độ',
        announcement: 'Thông báo hệ thống',
      }
    : {
        reminder: 'Gentle reminder',
        story: 'New story',
        progress: 'Progress digest',
        announcement: 'Announcement',
      };

  const statusLabels: Record<NotificationStatus, string> = isVi
    ? {
        draft: 'Bản nháp',
        scheduled: 'Đã lên lịch',
        sent: 'Đã gửi',
      }
    : {
        draft: 'Draft',
        scheduled: 'Scheduled',
        sent: 'Sent',
      };

  const loadData = useCallback(async () => {
    try {
      const [cmpRes, subRes, support] = await Promise.all([
        apiClient.getNotificationCampaigns({ includeArchived: true }),
        apiClient.getPushSubscriptions(),
        getPushSupportState(),
      ]);
      setCampaigns(cmpRes.campaigns);
      setLogs(cmpRes.logs);
      setSubscriptions(subRes.subscriptions);
      setPushSupport(support);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Unable to load notifications'
      );
    }
  }, []);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const showTempNotice = (msg: string) => {
    setError(null);
    setNotice(msg);
    setTimeout(() => setNotice(null), 3500);
  };

  const openCreateModal = () => {
    setEditingId(null);
    setTitle('');
    setBody('');
    setCategory('reminder');
    setLocale(interfaceLocale);
    setTargetUrl('/');
    setStatus('draft');
    setScheduledFor('19:30');
    setFormError(null);
    setModalOpen(true);
  };

  const handleEditCampaign = (cmp: NotificationCampaign) => {
    setEditingId(cmp.id);
    setTitle(cmp.title);
    setBody(cmp.body);
    setCategory(cmp.category);
    setLocale(cmp.locale);
    setTargetUrl(cmp.targetUrl);
    setStatus(cmp.status === 'sent' ? 'draft' : cmp.status);
    setScheduledFor(cmp.scheduledFor ?? '19:30');
    setFormError(null);
    setModalOpen(true);
  };

  const handleSaveCampaign = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    const parsed = campaignFormSchema.safeParse({
      title: title.trim(),
      body: body.trim(),
      category,
      locale,
      targetUrl: targetUrl.trim() || '/',
      status,
      scheduledFor: status === 'scheduled' ? scheduledFor : null,
    });

    if (!parsed.success) {
      setFormError(parsed.error.issues[0]?.message || 'Dữ liệu chưa hợp lệ.');
      return;
    }

    setBusy(true);
    try {
      if (editingId) {
        await apiClient.updateNotificationCampaign(editingId, parsed.data);
        showTempNotice(
          isVi ? 'Đã cập nhật mẫu thông báo.' : 'Notification campaign updated.'
        );
      } else {
        await apiClient.createNotificationCampaign(parsed.data);
        showTempNotice(
          isVi ? 'Đã tạo mẫu thông báo mới.' : 'Notification campaign created.'
        );
      }
      setModalOpen(false);
      setEditingId(null);
      await loadData();
    } catch (err) {
      setFormError(
        err instanceof Error ? err.message : 'Failed to save campaign'
      );
    } finally {
      setBusy(false);
    }
  };

  const handleDeleteCampaign = async (campaignId: string, mode: DeleteMode) => {
    setBusy(true);
    setError(null);
    try {
      await apiClient.deleteNotificationCampaign(campaignId, mode);
      await loadData();
      showTempNotice(
        mode === 'hard'
          ? isVi
            ? 'Đã xóa vĩnh viễn chiến dịch thông báo.'
            : 'Permanently deleted campaign.'
          : isVi
            ? 'Đã lưu trữ chiến dịch thông báo.'
            : 'Archived notification campaign.'
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to delete');
    } finally {
      setBusy(false);
    }
  };

  const handleRestoreCampaign = async (campaignId: string) => {
    setBusy(true);
    setError(null);
    try {
      await apiClient.restoreNotificationCampaign(campaignId);
      await loadData();
      showTempNotice(
        isVi ? 'Đã khôi phục chiến dịch thông báo.' : 'Restored campaign.'
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Restore failed');
    } finally {
      setBusy(false);
    }
  };

  const handleSendCampaign = async (cmp: NotificationCampaign) => {
    setBusy(true);
    setError(null);
    try {
      const result = await apiClient.sendNotificationCampaign(cmp.id);
      await loadData();
      if (result.log.mode === 'no-subscribers') {
        showTempNotice(
          isVi
            ? 'Đã ghi nhận lịch sử gửi (chưa có thiết bị đăng ký — bật nhận thử ở cột phải).'
            : 'Logged send event (no subscribed devices yet).'
        );
      } else {
        showTempNotice(
          isVi
            ? `Đã gửi thông báo tới ${result.log.sentCount} thiết bị.`
            : `Sent notification to ${result.log.sentCount} device(s).`
        );
      }
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Failed to send notification'
      );
    } finally {
      setBusy(false);
    }
  };

  const handleLocalPreview = async (cmp: NotificationCampaign) => {
    setError(null);
    try {
      await showLocalPreviewNotification({
        title: cmp.title,
        body: cmp.body,
        url: cmp.targetUrl,
      });
      setPushSupport(await getPushSupportState());
      showTempNotice(
        isVi
          ? 'Đã hiển thị thông báo thử trên trình duyệt.'
          : 'Displayed local preview notification.'
      );
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Could not display preview'
      );
    }
  };

  const handleEnableDevicePush = async () => {
    setBusy(true);
    setError(null);
    try {
      const { publicKey } = await apiClient.getVapidPublicKey();
      const subscription = await subscribeBrowserToPush(publicKey);
      await apiClient.subscribePush({
        subscription,
        deviceLabel: deviceLabel.trim() || 'Admin test browser',
        locale: interfaceLocale,
        topics:
          selectedTopics.length > 0 ? selectedTopics : ['reminder', 'story'],
      });
      await loadData();
      showTempNotice(
        isVi
          ? 'Đã đăng ký nhận thông báo thử trên trình duyệt này.'
          : 'This browser is now subscribed to test notifications.'
      );
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Unable to subscribe this browser to notifications.'
      );
    } finally {
      setBusy(false);
    }
  };

  const handleRemoveSubscription = async (subId: string) => {
    setBusy(true);
    try {
      await apiClient.unsubscribePush(subId);
      await loadData();
      showTempNotice(
        isVi ? 'Đã hủy đăng ký thiết bị.' : 'Device subscription removed.'
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to remove device');
    } finally {
      setBusy(false);
    }
  };

  const toggleTopic = (topic: NotificationCategory) => {
    setSelectedTopics((prev) =>
      prev.includes(topic) ? prev.filter((t) => t !== topic) : [...prev, topic]
    );
  };

  const archivedCount = campaigns.filter((c) => Boolean(c.archivedAt)).length;
  const filteredCampaigns =
    statusFilter === 'archived'
      ? campaigns.filter((c) => Boolean(c.archivedAt))
      : statusFilter === 'all'
        ? campaigns.filter((c) => !c.archivedAt)
        : campaigns.filter((c) => !c.archivedAt && c.status === statusFilter);

  return (
    <div className="space-y-5">
      {!embedded && (
        <div className="max-w-3xl space-y-1.5">
          <h1 className="text-xl font-semibold text-strong">
            {isVi ? 'Quản trị thông báo nhắc học' : 'Notification Management'}
          </h1>
          <p className="text-sm text-muted leading-relaxed">
            {isVi
              ? 'Soạn thảo, lên lịch và gửi thông báo nhẹ nhàng tới phụ huynh và học viên.'
              : 'Compose, schedule, and dispatch gentle notifications to subscribed devices.'}
          </p>
        </div>
      )}

      {notice && (
        <div role="status" className="notice notice-success flex items-center gap-2">
          <Check className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>{notice}</span>
        </div>
      )}

      {error && (
        <div role="alert" className="notice notice-warning">
          {error}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Left Column: Campaigns & Delivery History */}
        <div className="lg:col-span-7 space-y-5">
          <section className="rounded-2xl border border-hairline glass-strong p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="space-y-0.5">
                <h2 className="text-sm sm:text-base font-semibold text-strong">
                  {isVi ? 'Danh sách chiến dịch thông báo' : 'Notification Campaigns'}
                </h2>
                <p className="text-xs text-muted">
                  {isVi
                    ? 'Tạo mẫu, chỉnh sửa, xem thử và phát Web Push tới thiết bị đăng ký.'
                    : 'Create, edit, preview, and dispatch Web Push campaigns.'}
                </p>
              </div>
              <Button
                variant="primary"
                size="sm"
                onClick={openCreateModal}
                icon={<Plus className="w-3.5 h-3.5" />}
              >
                {isVi ? 'Tạo thông báo' : 'New Campaign'}
              </Button>
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              {(
                ['all', 'draft', 'scheduled', 'sent', 'archived'] as const
              ).map((tab) => {
                const active = statusFilter === tab;
                const label =
                  tab === 'all'
                    ? isVi
                      ? 'Tất cả'
                      : 'All'
                    : tab === 'archived'
                      ? `${isVi ? 'Lưu trữ' : 'Archived'} (${archivedCount})`
                      : statusLabels[tab];
                return (
                  <button
                    key={tab}
                    type="button"
                    onClick={() => setStatusFilter(tab)}
                    className={`px-2.5 py-1 rounded-lg text-xs font-medium border cursor-pointer transition-colors ${
                      active
                        ? 'surface-selected text-strong'
                        : 'border-hairline surface-muted text-muted hover:text-strong'
                    }`}
                  >
                    {label}
                  </button>
                );
              })}
            </div>

            {filteredCampaigns.length === 0 ? (
              <EmptyState
                icon={<Bell className="w-5 h-5" />}
                title={
                  isVi
                    ? 'Chưa có chiến dịch nào trong bộ lọc này'
                    : 'No notification campaigns in this filter'
                }
                description={
                  isVi
                    ? 'Nhấn "Tạo thông báo" để soạn chiến dịch nhắc học hoặc truyện mới.'
                    : 'Click "New Campaign" to compose a reminder or release update.'
                }
              />
            ) : (
              <div className="divide-y divide-hairline">
                {filteredCampaigns.map((cmp) => {
                  const isArchived = Boolean(cmp.archivedAt);
                  return (
                    <article
                      key={cmp.id}
                      className="py-3.5 first:pt-0 last:pb-0 space-y-2.5"
                    >
                      <div className="space-y-1 min-w-0">
                        <p className="text-[11px] text-subtle tabular-nums">
                          {categoryLabels[cmp.category]} ·{' '}
                          {cmp.locale.toUpperCase()} ·{' '}
                          {isArchived
                            ? isVi
                              ? 'Đã lưu trữ'
                              : 'Archived'
                            : statusLabels[cmp.status]}
                          {cmp.scheduledFor ? ` · ${cmp.scheduledFor}` : ''}
                        </p>
                        <h3 className="text-sm font-semibold text-strong">
                          {cmp.title}
                        </h3>
                        <p className="text-xs text-muted leading-relaxed">
                          {cmp.body}
                        </p>
                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                        <span className="text-[11px] text-subtle tabular-nums">
                          {isVi ? 'Đã gửi' : 'Sent'}: {cmp.sentCount}
                          {cmp.lastSentAt
                            ? ` · ${new Date(cmp.lastSentAt).toLocaleTimeString()}`
                            : ''}
                        </span>

                        <div className="flex flex-wrap items-center gap-1.5">
                          {!isArchived && (
                            <>
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => void handleLocalPreview(cmp)}
                                icon={<Bell className="w-3.5 h-3.5" />}
                              >
                                {isVi ? 'Thử' : 'Preview'}
                              </Button>
                              <Button
                                variant="secondary"
                                size="sm"
                                disabled={busy}
                                onClick={() => void handleSendCampaign(cmp)}
                                icon={<Send className="w-3.5 h-3.5" />}
                              >
                                {isVi ? 'Gửi Push' : 'Send Push'}
                              </Button>
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => handleEditCampaign(cmp)}
                                icon={<Edit3 className="w-3.5 h-3.5" />}
                              >
                                {isVi ? 'Sửa' : 'Edit'}
                              </Button>
                            </>
                          )}
                          <DeleteActionsControl
                            isArchived={isArchived}
                            isVi={isVi}
                            busy={busy}
                            canHardDelete={canHardDelete}
                            onDelete={(mode) =>
                              handleDeleteCampaign(cmp.id, mode)
                            }
                            onRestore={() => handleRestoreCampaign(cmp.id)}
                          />
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </section>

          <section className="rounded-2xl border border-hairline glass-strong p-5 space-y-3">
            <h2 className="text-sm sm:text-base font-semibold text-strong">
              {isVi ? 'Nhật ký gửi thông báo' : 'Delivery History'}
            </h2>
            {logs.length === 0 ? (
              <p className="text-xs text-subtle">
                {isVi
                  ? 'Chưa có lượt gửi Push nào trong phiên này.'
                  : 'No push deliveries recorded yet.'}
              </p>
            ) : (
              <div className="divide-y divide-hairline text-xs">
                {logs.map((log) => (
                  <div
                    key={log.id}
                    className="py-2.5 flex items-center justify-between gap-4"
                  >
                    <div className="min-w-0">
                      <p className="font-medium text-strong truncate">
                        {log.campaignTitle}
                      </p>
                      <p className="text-[11px] text-subtle tabular-nums">
                        {categoryLabels[log.category]} ·{' '}
                        {new Date(log.sentAt).toLocaleTimeString()}
                      </p>
                    </div>
                    <span className="text-[11px] font-medium text-muted tabular-nums whitespace-nowrap">
                      {log.sentCount} ok / {log.failedCount} fail
                    </span>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>

        {/* Right Column: PWA Status & Device Push Subscriptions */}
        <div className="lg:col-span-5 space-y-5">
          <section className="rounded-2xl border border-hairline glass-strong p-5 space-y-4">
            <div className="flex items-center gap-2">
              <Smartphone className="w-4 h-4 text-accent" aria-hidden="true" />
              <h2 className="text-sm sm:text-base font-semibold text-strong">
                {isVi ? 'Trạng thái Push & PWA' : 'Push & PWA Status'}
              </h2>
            </div>

            <dl className="divide-y divide-hairline text-xs">
              <div className="py-2 flex items-center justify-between gap-4">
                <dt className="text-muted">
                  {isVi ? 'Kết nối mạng' : 'Network'}
                </dt>
                <dd className="font-medium text-strong">
                  {isOnline
                    ? isVi
                      ? 'Trực tuyến'
                      : 'Online'
                    : isVi
                      ? 'Ngoại tuyến'
                      : 'Offline'}
                </dd>
              </div>
              <div className="py-2 flex items-center justify-between gap-4">
                <dt className="text-muted">
                  {isVi ? 'Service Worker' : 'Background delivery'}
                </dt>
                <dd className="font-medium text-strong">
                  {pushSupport.serviceWorkerReady
                    ? isVi
                      ? 'Sẵn sàng'
                      : 'Ready'
                    : isVi
                      ? 'Chờ kích hoạt'
                      : 'Pending'}
                </dd>
              </div>
              <div className="py-2 flex items-center justify-between gap-4">
                <dt className="text-muted">
                  {isVi ? 'Quyền trình duyệt' : 'Permission'}
                </dt>
                <dd className="font-medium text-strong">
                  {pushSupport.permission}
                </dd>
              </div>
            </dl>

            <PWAInstallButton locale={interfaceLocale} showUnavailableHint />
          </section>

          <section className="rounded-2xl border border-hairline glass-strong p-5 space-y-4">
            <div className="flex items-center gap-2">
              <BellRing className="w-4 h-4 text-accent" aria-hidden="true" />
              <h2 className="text-sm sm:text-base font-semibold text-strong">
                {isVi ? 'Thiết bị đăng ký nhận Push' : 'Subscribed Devices'}
              </h2>
            </div>

            <div className="space-y-3">
              <label className="block space-y-1">
                <span className="text-xs font-medium text-muted">
                  {isVi ? 'Tên gợi nhớ thiết bị kiểm thử' : 'Test device label'}
                </span>
                <input
                  type="text"
                  maxLength={60}
                  value={deviceLabel}
                  onChange={(e) => setDeviceLabel(e.target.value)}
                  className="field field-sm"
                />
              </label>

              <div className="space-y-1.5">
                <span className="text-xs font-medium text-muted block">
                  {isVi ? 'Nhóm thông báo nhận' : 'Topics'}
                </span>
                <div className="grid grid-cols-2 gap-1.5">
                  {ALL_CATEGORIES.map((topic) => (
                    <label
                      key={topic}
                      className="flex items-center justify-between rounded-lg border border-hairline surface-muted px-2.5 py-1.5 text-[11px] text-strong cursor-pointer"
                    >
                      <span className="truncate">{categoryLabels[topic]}</span>
                      <input
                        type="checkbox"
                        checked={selectedTopics.includes(topic)}
                        onChange={() => toggleTopic(topic)}
                        className="w-3.5 h-3.5 accent-current shrink-0"
                      />
                    </label>
                  ))}
                </div>
              </div>

              <Button
                variant="secondary"
                size="md"
                block
                disabled={busy}
                onClick={() => void handleEnableDevicePush()}
                icon={<BellRing className="w-3.5 h-3.5" />}
              >
                {isVi
                  ? 'Đăng ký nhận thử trên trình duyệt này'
                  : 'Subscribe this browser for testing'}
              </Button>
            </div>

            <div className="pt-3 border-t border-hairline space-y-2.5">
              <h3 className="text-xs font-semibold text-strong tabular-nums">
                {isVi ? 'Danh sách thiết bị' : 'Registered devices'} (
                {subscriptions.length})
              </h3>
              {subscriptions.length === 0 ? (
                <p className="text-xs text-subtle">
                  {isVi
                    ? 'Chưa có thiết bị nào đăng ký nhận Push.'
                    : 'No devices subscribed yet.'}
                </p>
              ) : (
                <div className="divide-y divide-hairline">
                  {subscriptions.map((sub) => (
                    <div
                      key={sub.id}
                      className="py-2 flex items-center justify-between gap-3"
                    >
                      <div className="min-w-0">
                        <p className="text-xs font-medium text-strong truncate">
                          {sub.deviceLabel}
                        </p>
                        <p className="text-[11px] text-subtle truncate">
                          {sub.endpointPreview}
                        </p>
                      </div>
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => void handleRemoveSubscription(sub.id)}
                        aria-label="Unsubscribe device"
                        className="text-subtle hover:text-danger"
                      >
                        <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                      </Button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </section>
        </div>
      </div>

      {/* Create / Edit Campaign Modal */}
      <Modal
        open={modalOpen}
        onClose={() => {
          if (!busy) setModalOpen(false);
        }}
        title={
          editingId
            ? isVi
              ? 'Chỉnh sửa chiến dịch thông báo'
              : 'Edit Notification Campaign'
            : isVi
              ? 'Tạo chiến dịch thông báo mới'
              : 'New Notification Campaign'
        }
        description={
          isVi
            ? 'Nội dung thân thiện, tích cực gửi tới phụ huynh và học viên qua Web Push.'
            : 'Compose a calm, positive message for families and learners.'
        }
        closeLabel={isVi ? 'Đóng' : 'Close'}
        sizeClassName="max-w-lg"
        busy={busy}
        footer={
          <>
            <Button
              variant="secondary"
              size="md"
              disabled={busy}
              onClick={() => setModalOpen(false)}
            >
              {isVi ? 'Hủy' : 'Cancel'}
            </Button>
            <Button
              variant="primary"
              size="md"
              type="submit"
              form="notification-campaign-form"
              disabled={busy}
            >
              {busy
                ? isVi
                  ? 'Đang lưu...'
                  : 'Saving...'
                : editingId
                  ? isVi
                    ? 'Lưu thay đổi'
                    : 'Save Changes'
                  : isVi
                    ? 'Tạo chiến dịch'
                    : 'Create Campaign'}
            </Button>
          </>
        }
      >
        <form
          id="notification-campaign-form"
          onSubmit={(e) => void handleSaveCampaign(e)}
          className="space-y-4"
        >
          {formError && <p className="notice notice-warning">{formError}</p>}

          <label className="block space-y-1">
            <span className="text-xs font-medium text-strong">
              {isVi ? 'Tiêu đề thông báo' : 'Title'} *
            </span>
            <input
              type="text"
              required
              maxLength={100}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder={
                isVi
                  ? 'Ví dụ: 10 phút nghe truyện song ngữ tối nay'
                  : 'e.g., Ten calm minutes of bilingual story time'
              }
              className="field field-sm"
            />
          </label>

          <label className="block space-y-1">
            <span className="text-xs font-medium text-strong">
              {isVi ? 'Nội dung' : 'Message body'} *
            </span>
            <textarea
              required
              rows={3}
              maxLength={280}
              value={body}
              onChange={(e) => setBody(e.target.value)}
              placeholder={
                isVi
                  ? 'Nội dung nhẹ nhàng, khích lệ thói quen học mỗi ngày...'
                  : 'Encouraging, pressure-free message...'
              }
              className="field"
            />
          </label>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <label className="block space-y-1">
              <span className="text-xs font-medium text-strong">
                {isVi ? 'Chủ đề' : 'Category'}
              </span>
              <Select
                size="sm"
                value={category}
                onChange={(v) => setCategory(v as NotificationCategory)}
              >
                {ALL_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {categoryLabels[cat]}
                  </option>
                ))}
              </Select>
            </label>

            <label className="block space-y-1">
              <span className="text-xs font-medium text-strong">
                {isVi ? 'Ngôn ngữ' : 'Locale'}
              </span>
              <Select size="sm" value={locale} onChange={setLocale}>
                <option value="vi">Tiếng Việt (vi)</option>
                <option value="en">English (en)</option>
              </Select>
            </label>

            <label className="block space-y-1">
              <span className="text-xs font-medium text-strong">
                {isVi ? 'Trạng thái' : 'Status'}
              </span>
              <Select
                size="sm"
                value={status}
                onChange={(v) => setStatus(v as NotificationStatus)}
              >
                <option value="draft">{statusLabels.draft}</option>
                <option value="scheduled">{statusLabels.scheduled}</option>
              </Select>
            </label>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <label className="block space-y-1">
              <span className="text-xs font-medium text-strong">
                {isVi ? 'Đường dẫn đích khi nhấn' : 'Target path'}
              </span>
              <input
                type="text"
                maxLength={120}
                value={targetUrl}
                onChange={(e) => setTargetUrl(e.target.value)}
                placeholder="/stories"
                className="field field-sm font-mono"
              />
            </label>

            {status === 'scheduled' && (
              <label className="block space-y-1">
                <span className="text-xs font-medium text-strong">
                  {isVi ? 'Giờ nhắc (HH:mm)' : 'Scheduled time'}
                </span>
                <input
                  type="time"
                  value={scheduledFor}
                  onChange={(e) => setScheduledFor(e.target.value)}
                  className="field field-sm tabular-nums"
                />
              </label>
            )}
          </div>
        </form>
      </Modal>
    </div>
  );
}
