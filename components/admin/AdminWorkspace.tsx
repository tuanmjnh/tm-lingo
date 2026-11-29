'use client';

import { useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  Bell,
  Cpu,
  ExternalLink,
  FileText,
  FolderOpen,
  Globe,
  GraduationCap,
  HardDrive,
  Image as ImageIcon,
  Layers,
  LayoutDashboard,
  Loader2,
  LogOut,
  Music,
  Play,
  Rss,
  Search,
  ShieldCheck,
  Square,
  Upload,
  Users,
  Volume2,
} from 'lucide-react';
import type {
  AgeGroupConfig,
  AuthUserProfile,
  DeleteMode,
  LocaleConfig,
  MediaAssetRecord,
} from '@/packages/contracts/types';
import { isRootStaff } from '@/packages/contracts/permissions';
import type { UiMessages } from '@/lib/i18n/messages';
import { NotificationManager } from '@/components/notifications/NotificationManager';
import { AdminAgeGroupsPanel } from '@/components/admin/AdminAgeGroupsPanel';
import { AdminAuditPanel } from '@/components/admin/AdminAuditPanel';
import { AdminCmsStudio } from '@/components/admin/AdminCmsStudio';
import { AdminDashboardOverview } from '@/components/admin/AdminDashboardOverview';
import { AdminLanguagesPanel } from '@/components/admin/AdminLanguagesPanel';
import { AiProvidersPanel } from '@/components/admin/providers/AiProvidersPanel';
import { StorageProvidersPanel } from '@/components/admin/providers/StorageProvidersPanel';
import { AdminStorySourcesPanel } from '@/components/admin/AdminStorySourcesPanel';
import { DeleteActionsControl } from '@/components/admin/DeleteActionsControl';
import { Select } from '@/components/tm-ui/Select';

export type AdminSection =
  | 'overview'
  | 'cms'
  | 'story-sources'
  | 'age-groups'
  | 'media'
  | 'notifications'
  | 'ai-providers'
  | 'storage-providers'
  | 'languages'
  | 'users';

interface AdminWorkspaceProps {
  staffUser: AuthUserProfile;
  iamMode: 'tm-hub' | 'local-dev';
  interfaceLocale: string;
  activeLearningLocale: string;
  initialSection?: AdminSection;
  languages: LocaleConfig[];
  ageGroups: AgeGroupConfig[];
  mediaAssets: MediaAssetRecord[];
  storageSummary: { bucket: string; provider: string };
  messages: UiMessages;
  onUploadMedia: (payload: {
    file: File;
    title: string;
    locale: string;
  }) => Promise<void>;
  onDeleteMedia: (assetId: string, mode: DeleteMode) => Promise<void>;
  onRestoreMedia: (assetId: string) => Promise<void>;
  onReloadMedia: () => Promise<void>;
  onStaffSignOut: () => Promise<void>;
  onContentPublished: () => void;
  onLanguagesUpdated: () => void;
  onAgeGroupsUpdated: () => void;
}

function hasCap(user: AuthUserProfile, cap: string): boolean {
  const caps = user.capabilities ?? [];
  if (caps.includes('*') || caps.includes(cap)) return true;
  if (user.role === 'admin') return true;
  return false;
}

export function AdminWorkspace({
  staffUser,
  iamMode,
  interfaceLocale,
  activeLearningLocale,
  initialSection = 'overview',
  languages,
  ageGroups,
  mediaAssets,
  storageSummary,
  messages,
  onUploadMedia,
  onDeleteMedia,
  onRestoreMedia,
  onReloadMedia,
  onStaffSignOut,
  onContentPublished,
  onLanguagesUpdated,
  onAgeGroupsUpdated,
}: AdminWorkspaceProps) {
  const isVi = interfaceLocale === 'vi';
  const isRoot = isRootStaff(staffUser);
  const canManageProviders = hasCap(staffUser, 'tm-lingo.providers.manage');
  const canManageUsers = hasCap(staffUser, 'users.read');
  const canPublishCms = hasCap(staffUser, 'tm-lingo.content.publish');

  const [section, setSection] = useState<AdminSection>(initialSection);

  // Sync external section jumps (e.g. from NotificationBell)
  const lastInitialRef = useRef(initialSection);
  if (lastInitialRef.current !== initialSection) {
    lastInitialRef.current = initialSection;
    setSection(initialSection);
  }

  // Media upload & filter state
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [mediaTitle, setMediaTitle] = useState('');
  const [mediaFile, setMediaFile] = useState<File | null>(null);
  const [mediaBusy, setMediaBusy] = useState(false);
  const [mediaActionId, setMediaActionId] = useState<string | null>(null);
  const [mediaError, setMediaError] = useState<string | null>(null);
  const [mediaNotice, setMediaNotice] = useState<string | null>(null);
  const [mediaView, setMediaView] = useState<'active' | 'archived'>('active');
  const [mediaSearch, setMediaSearch] = useState('');
  const [mediaKindFilter, setMediaKindFilter] = useState<
    'all' | 'image' | 'audio' | 'document'
  >('all');

  // Direct browser audio preview state
  const previewAudioRef = useRef<HTMLAudioElement | null>(null);
  const [playingAssetId, setPlayingAssetId] = useState<string | null>(null);
  const [loadingAssetId, setLoadingAssetId] = useState<string | null>(null);
  const [previewErrorById, setPreviewErrorById] = useState<Record<string, string>>({});

  const stopAudioPreview = () => {
    const current = previewAudioRef.current;
    if (current) {
      current.onended = null;
      current.onerror = null;
      current.onplaying = null;
      current.pause();
      current.currentTime = 0;
      previewAudioRef.current = null;
    }
    setPlayingAssetId(null);
    setLoadingAssetId(null);
  };

  useEffect(() => {
    return () => {
      const current = previewAudioRef.current;
      if (current) {
        current.onended = null;
        current.onerror = null;
        current.onplaying = null;
        current.pause();
        current.currentTime = 0;
        previewAudioRef.current = null;
      }
    };
  }, []);

  useEffect(() => {
    if (section !== 'media') {
      const current = previewAudioRef.current;
      if (current) {
        current.onended = null;
        current.onerror = null;
        current.onplaying = null;
        current.pause();
        current.currentTime = 0;
        previewAudioRef.current = null;
      }
      setPlayingAssetId(null);
      setLoadingAssetId(null);
    }
  }, [section]);

  const handleToggleAudioPreview = async (asset: MediaAssetRecord) => {
    if (playingAssetId === asset.id || loadingAssetId === asset.id) {
      stopAudioPreview();
      return;
    }

    stopAudioPreview();
    setPreviewErrorById((prev) => {
      if (!prev[asset.id]) return prev;
      const next = { ...prev };
      delete next[asset.id];
      return next;
    });

    if (!asset.publicUrl) {
      setPreviewErrorById((prev) => ({
        ...prev,
        [asset.id]: isVi
          ? 'Không tìm thấy đường dẫn tệp âm thanh.'
          : 'Audio file URL is unavailable.',
      }));
      return;
    }

    setLoadingAssetId(asset.id);
    try {
      const audio = new Audio(asset.publicUrl);
      audio.preload = 'auto';
      previewAudioRef.current = audio;

      audio.onplaying = () => {
        if (previewAudioRef.current === audio) {
          setLoadingAssetId(null);
          setPlayingAssetId(asset.id);
        }
      };
      audio.onended = () => {
        if (previewAudioRef.current === audio) {
          stopAudioPreview();
        }
      };
      audio.onerror = () => {
        if (previewAudioRef.current === audio) {
          stopAudioPreview();
          setPreviewErrorById((prev) => ({
            ...prev,
            [asset.id]: isVi
              ? 'Không thể phát tệp âm thanh này trên trình duyệt.'
              : 'Unable to play this audio asset in the browser.',
          }));
        }
      };

      await audio.play();
      if (previewAudioRef.current === audio) {
        setLoadingAssetId(null);
        setPlayingAssetId(asset.id);
      }
    } catch {
      stopAudioPreview();
      setPreviewErrorById((prev) => ({
        ...prev,
        [asset.id]: isVi
          ? 'Không thể phát bản nghe thử. Vui lòng kiểm tra định dạng tệp.'
          : 'Could not play audio preview. Check file format or network.',
      }));
    }
  };

  const activeMedia = mediaAssets.filter((a) => !a.archivedAt);
  const archivedMedia = mediaAssets.filter((a) => Boolean(a.archivedAt));
  const baseMedia = mediaView === 'active' ? activeMedia : archivedMedia;
  const visibleMedia = baseMedia.filter((a) => {
    if (mediaKindFilter !== 'all' && a.kind !== mediaKindFilter) return false;
    const q = mediaSearch.trim().toLowerCase();
    if (q && !a.title.toLowerCase().includes(q) && !a.locale.toLowerCase().includes(q)) {
      return false;
    }
    return true;
  });

  const handleMediaSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!mediaFile) return;
    setMediaBusy(true);
    setMediaError(null);
    setMediaNotice(null);
    try {
      await onUploadMedia({
        file: mediaFile,
        title: mediaTitle.trim() || mediaFile.name,
        locale: activeLearningLocale,
      });
      setMediaTitle('');
      setMediaFile(null);
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
      setMediaNotice(
        isVi
          ? 'Đã tải học liệu lên kho lưu trữ thành công.'
          : 'Uploaded media asset successfully.'
      );
    } catch (err) {
      setMediaError(err instanceof Error ? err.message : 'Upload failed');
    } finally {
      setMediaBusy(false);
    }
  };

  const handleMediaDelete = async (assetId: string, mode: DeleteMode) => {
    if (playingAssetId === assetId || loadingAssetId === assetId) {
      stopAudioPreview();
    }
    setMediaActionId(assetId);
    setMediaError(null);
    setMediaNotice(null);
    try {
      await onDeleteMedia(assetId, mode);
      setMediaNotice(
        mode === 'hard'
          ? isVi
            ? 'Đã xóa vĩnh viễn tệp học liệu khỏi kho lưu trữ.'
            : 'Permanently deleted media file and record.'
          : isVi
            ? 'Đã lưu trữ học liệu (tệp trên kho lưu trữ được giữ nguyên để có thể khôi phục).'
            : 'Archived media asset (object retained in storage for restore).'
      );
    } catch (err) {
      setMediaError(err instanceof Error ? err.message : 'Delete failed');
    } finally {
      setMediaActionId(null);
    }
  };

  const handleMediaRestore = async (assetId: string) => {
    setMediaActionId(assetId);
    setMediaError(null);
    setMediaNotice(null);
    try {
      await onRestoreMedia(assetId);
      setMediaNotice(
        isVi ? 'Đã khôi phục học liệu.' : 'Restored media asset.'
      );
    } catch (err) {
      setMediaError(err instanceof Error ? err.message : 'Restore failed');
    } finally {
      setMediaActionId(null);
    }
  };

  const tabs: Array<{
    key: AdminSection;
    label: string;
    icon: typeof Bell;
  }> = [
    {
      key: 'overview',
      label: isVi ? 'Tổng quan' : 'Overview',
      icon: LayoutDashboard,
    },
    {
      key: 'cms',
      label: isVi ? 'Nội dung & AI' : 'Content Studio',
      icon: Layers,
    },
    {
      key: 'story-sources',
      label: isVi ? 'Nguồn truyện' : 'Story Sources',
      icon: Rss,
    },
    {
      key: 'age-groups',
      label: isVi ? 'Nhóm tuổi (K-12)' : 'Age Groups (K-12)',
      icon: GraduationCap,
    },
    {
      key: 'media',
      label: isVi ? 'Thư viện học liệu' : 'Media Library',
      icon: FolderOpen,
    },
    {
      key: 'notifications',
      label: isVi ? 'Thông báo' : 'Notifications',
      icon: Bell,
    },
    ...(canManageProviders
      ? [
          {
            key: 'ai-providers' as const,
            label: isVi ? 'Kết nối AI' : 'AI Providers',
            icon: Cpu,
          },
          {
            key: 'storage-providers' as const,
            label: isVi ? 'Lưu trữ học liệu' : 'Media Storage',
            icon: HardDrive,
          },
        ]
      : []),
    {
      key: 'languages',
      label: isVi ? 'Ngôn ngữ & Giọng đọc' : 'Languages & Voices',
      icon: Globe,
    },
    ...(canManageUsers
      ? [
          {
            key: 'users' as const,
            label: isVi ? 'Nhân sự & Nhật ký' : 'Staff & Activity',
            icon: Users,
          },
        ]
      : []),
  ];

  const roleLabel = isRoot
    ? isVi
      ? 'Root (Toàn quyền)'
      : 'Root (Full Access)'
    : staffUser.role === 'admin'
      ? isVi
        ? 'Quản trị viên (Admin)'
        : 'Administrator'
      : isVi
        ? 'Giáo viên (Teacher)'
        : 'Teacher';

  const activeTabMeta = tabs.find((t) => t.key === section) ?? tabs[0];

  return (
    <div className="grid grid-cols-1 lg:grid-cols-[248px_minmax(0,1fr)] gap-6 items-start">
      {/* Desktop Sticky Sidebar (248px) & Mobile Compact Header */}
      <aside className="lg:sticky lg:top-24 rounded-2xl border border-hairline glass-strong p-4 space-y-5">
        <div className="space-y-2 pb-4 border-b border-hairline">
          <div className="flex items-center justify-between gap-2">
            <div className="inline-flex items-center gap-2 text-xs font-semibold text-strong">
              <ShieldCheck
                className="w-4 h-4 text-accent shrink-0"
                aria-hidden="true"
              />
              <span>{isVi ? 'Quản trị TM-Lingo' : 'TM-Lingo Admin'}</span>
            </div>
            <button
              type="button"
              onClick={() => void onStaffSignOut()}
              title={isVi ? 'Đăng xuất quản trị' : 'Staff sign out'}
              className="lg:hidden inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-hairline text-xs font-semibold text-strong hover:bg-surface cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{isVi ? 'Thoát' : 'Sign out'}</span>
            </button>
          </div>
          <div className="text-xs text-muted space-y-0.5">
            <p className="font-semibold text-strong truncate">{roleLabel}</p>
            <p className="text-muted truncate">
              {staffUser.email ?? staffUser.displayName ?? 'Staff'}
            </p>
          </div>
        </div>

        <nav
          role="tablist"
          aria-label={isVi ? 'Phân hệ quản trị' : 'Administration modules'}
          className="flex lg:flex-col gap-1 overflow-x-auto no-scrollbar pb-1 lg:pb-0"
        >
          {tabs.map((tab) => {
            const Icon = tab.icon;
            const active = section === tab.key;
            return (
              <button
                key={tab.key}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setSection(tab.key)}
                className={`inline-flex items-center gap-2.5 px-3 py-2.5 control-h-sm rounded-xl text-sm font-semibold transition-colors whitespace-nowrap lg:w-full text-left cursor-pointer ${
                  active
                    ? 'bg-accent-soft text-accent border border-accent'
                    : 'text-muted border border-transparent hover:bg-surface hover:text-strong'
                }`}
              >
                <Icon
                  className={`w-4 h-4 shrink-0 ${
                    active ? 'text-accent' : 'text-subtle'
                  }`}
                  aria-hidden="true"
                />
                <span className="truncate">{tab.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="hidden lg:block pt-4 border-t border-hairline">
          <button
            type="button"
            onClick={() => void onStaffSignOut()}
            className="w-full inline-flex items-center justify-center gap-2 px-3.5 py-2.5 control-h-sm rounded-xl border border-hairline glass-strong text-xs font-semibold text-strong hover:bg-surface cursor-pointer"
          >
            <LogOut className="w-4 h-4" aria-hidden="true" />
            <span>{isVi ? 'Đăng xuất quản trị' : 'Staff sign out'}</span>
          </button>
        </div>
      </aside>

      {/* Main Content Pane */}
      <div className="min-w-0 space-y-6">
        <div className="border-b border-hairline pb-4 space-y-1">
          <h1 className="text-2xl sm:text-3xl font-bold text-strong">
            {activeTabMeta?.label ??
              (isVi
                ? 'Quản trị hệ thống TM-Lingo'
                : 'TM-Lingo System Administration')}
          </h1>
          <p className="text-sm text-muted leading-relaxed max-w-2xl">
            {isVi
              ? 'Soạn bài học và truyện kể, quản lý thư viện học liệu, chiến dịch thông báo, cấu hình dịch vụ AI & lưu trữ, ngôn ngữ, giọng đọc và phân quyền nhân sự.'
              : 'Author lessons and stories, manage the media library, notification campaigns, AI & storage connections, languages, voices, and staff permissions.'}
          </p>
        </div>

      {section === 'overview' && (
        <AdminDashboardOverview
          interfaceLocale={interfaceLocale}
          canManageUsers={canManageUsers}
          languages={languages}
          ageGroups={ageGroups}
          mediaAssets={mediaAssets}
          onNavigateSection={setSection}
        />
      )}

      {section === 'cms' && (
        <AdminCmsStudio
          interfaceLocale={interfaceLocale}
          canPublish={canPublishCms}
          canHardDelete={isRoot}
          languages={languages}
          ageGroups={ageGroups}
          mediaAssets={activeMedia}
          onContentPublished={onContentPublished}
          onMediaChanged={() => void onReloadMedia()}
        />
      )}

      {section === 'story-sources' && (
        <AdminStorySourcesPanel
          interfaceLocale={interfaceLocale}
          ageGroups={ageGroups}
          canPublish={canPublishCms}
          canHardDelete={isRoot}
          onSourcesUpdated={onContentPublished}
        />
      )}

      {section === 'age-groups' && (
        <AdminAgeGroupsPanel
          interfaceLocale={interfaceLocale}
          canPublish={canPublishCms}
          canHardDelete={isRoot}
          onAgeGroupsUpdated={onAgeGroupsUpdated}
        />
      )}

      {section === 'notifications' && (
        <NotificationManager
          interfaceLocale={interfaceLocale}
          canHardDelete={isRoot}
          embedded
        />
      )}

      {section === 'ai-providers' && canManageProviders && (
        <AiProvidersPanel
          interfaceLocale={interfaceLocale}
          canHardDelete={isRoot}
        />
      )}

      {section === 'storage-providers' && canManageProviders && (
        <StorageProvidersPanel
          interfaceLocale={interfaceLocale}
          canHardDelete={isRoot}
        />
      )}

      {section === 'media' && (
        <section className="rounded-2xl border border-hairline glass-strong p-6 space-y-6">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="space-y-1">
              <h2 className="text-xl font-bold text-strong">
                {messages.parent.mediaHeading}
              </h2>
              <p className="text-sm text-muted">
                {messages.parent.mediaSubtitle}{' '}
                {isVi
                  ? 'Lưu trữ giữ lại tệp để khôi phục khi cần; Xóa vĩnh viễn (chỉ quản trị cao nhất) sẽ gỡ bỏ hoàn toàn tệp.'
                  : 'Archiving keeps the file for restore; Permanent Delete (Root only) removes the file completely.'}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-3">
              <div className="inline-flex items-center gap-1 p-1 rounded-xl surface-muted-strong">
                <button
                  type="button"
                  onClick={() => setMediaView('active')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold tabular-nums cursor-pointer ${
                    mediaView === 'active'
                      ? 'glass-strong text-strong shadow-soft'
                      : 'text-muted hover:text-strong'
                  }`}
                >
                  {isVi ? 'Đang dùng' : 'Active'} ({activeMedia.length})
                </button>
                <button
                  type="button"
                  onClick={() => setMediaView('archived')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold tabular-nums cursor-pointer ${
                    mediaView === 'archived'
                      ? 'glass-strong text-strong shadow-soft'
                      : 'text-muted hover:text-strong'
                  }`}
                >
                  {isVi ? 'Đã lưu trữ' : 'Archived'} ({archivedMedia.length})
                </button>
              </div>
            </div>
          </div>

          <form
            onSubmit={handleMediaSubmit}
            className="rounded-xl border border-hairline surface-muted p-4 space-y-4"
          >
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <label className="block space-y-1.5">
                <span className="text-xs font-semibold text-strong">
                  {messages.parent.mediaTitleLabel}
                </span>
                <input
                  type="text"
                  maxLength={80}
                  value={mediaTitle}
                  onChange={(e) => setMediaTitle(e.target.value)}
                  placeholder="Red Apple flashcard"
                  className="field field-lg"
                />
              </label>
              <label className="block space-y-1.5">
                <span className="text-xs font-semibold text-strong">
                  {messages.parent.mediaFileLabel}
                </span>
                <input
                  ref={fileInputRef}
                  type="file"
                  required
                  accept="image/png,image/jpeg,image/webp,image/gif,audio/mpeg,audio/wav,audio/ogg,audio/mp4,audio/webm,.pdf,.doc,.docx,.xls,.xlsx,.ppt,.pptx,.txt,.csv,.md,.zip"
                  onChange={(e) => setMediaFile(e.target.files?.[0] ?? null)}
                  className="w-full text-xs text-muted file:mr-3 file:py-2 file:px-3 file:rounded-lg file:border-0 file:text-xs file:font-semibold file:bg-sky-50 file:text-sky-700 hover:file:bg-sky-100"
                />
              </label>
            </div>

            {mediaNotice && (
              <p className="notice notice-success">
                {mediaNotice}
              </p>
            )}
            {mediaError && (
              <p className="notice notice-warning">
                {mediaError}
              </p>
            )}

            <button
              type="submit"
              disabled={mediaBusy || !mediaFile}
              className="inline-flex items-center gap-2 px-4 py-2.5 control-h-lg rounded-xl bg-accent-solid text-white text-sm font-semibold disabled:opacity-50 cursor-pointer"
            >
              <Upload className="w-4 h-4" aria-hidden="true" />
              <span>
                {mediaBusy
                  ? messages.parent.mediaUploading
                  : messages.parent.mediaUploadButton}
              </span>
            </button>
          </form>

          <div className="flex flex-wrap items-center gap-3">
            <div className="relative flex-1 min-w-[200px]">
              <Search
                className="w-4 h-4 text-subtle absolute left-3 top-1/2 -translate-y-1/2"
                aria-hidden="true"
              />
              <input
                type="search"
                value={mediaSearch}
                onChange={(e) => setMediaSearch(e.target.value)}
                placeholder={
                  isVi
                    ? 'Tìm kiếm theo tên học liệu hoặc ngôn ngữ...'
                    : 'Search media by title or language...'
                }
                className="field field-sm field-icon"
              />
            </div>
            <Select
              value={mediaKindFilter}
              onChange={(value) =>
                setMediaKindFilter(
                  value as 'all' | 'image' | 'audio' | 'document'
                )
              }
              aria-label={isVi ? 'Lọc loại tệp' : 'Filter media kind'}
            >
              <option value="all">
                {isVi ? 'Tất cả định dạng' : 'All formats'}
              </option>
              <option value="image">{isVi ? 'Hình ảnh' : 'Images'}</option>
              <option value="audio">{isVi ? 'Âm thanh' : 'Audio'}</option>
              <option value="document">
                {isVi ? 'Tài liệu' : 'Documents'}
              </option>
            </Select>
          </div>

          {visibleMedia.length === 0 ? (
            <p className="text-sm text-muted">
              {mediaSearch.trim() || mediaKindFilter !== 'all'
                ? isVi
                  ? 'Không tìm thấy học liệu phù hợp với bộ lọc hiện tại.'
                  : 'No media assets match the current filter.'
                : mediaView === 'archived'
                  ? isVi
                    ? 'Chưa có học liệu nào trong kho lưu trữ.'
                    : 'No archived media assets.'
                  : messages.parent.mediaEmpty}
            </p>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {visibleMedia.map((asset) => {
                const isArchived = Boolean(asset.archivedAt);
                return (
                  <div
                    key={asset.id}
                    className={`rounded-xl border p-3 space-y-2.5 ${
                      isArchived
                        ? 'border-hairline surface-muted'
                        : 'border-hairline glass-strong'
                    }`}
                  >
                    {asset.kind === 'image' ? (
                      <div className="aspect-[16/10] rounded-lg overflow-hidden surface-muted border border-hairline">
                        <img
                          src={asset.publicUrl}
                          alt={asset.title}
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-cover"
                        />
                      </div>
                    ) : asset.kind === 'audio' ? (
                      <div
                        className={`rounded-lg border p-3 space-y-2.5 transition-colors ${
                          playingAssetId === asset.id
                            ? 'bg-accent-soft/70 border-accent'
                            : 'surface-muted border-hairline'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-2 text-xs font-medium text-muted min-w-0">
                            {playingAssetId === asset.id ? (
                              <Volume2
                                className="w-4 h-4 text-accent animate-pulse shrink-0"
                                aria-hidden="true"
                              />
                            ) : (
                              <Music
                                className="w-4 h-4 text-accent shrink-0"
                                aria-hidden="true"
                              />
                            )}
                            <span className="truncate">
                              Audio · {asset.locale.toUpperCase()}
                            </span>
                          </div>
                          <button
                            type="button"
                            onClick={() => void handleToggleAudioPreview(asset)}
                            aria-pressed={playingAssetId === asset.id}
                            aria-label={
                              playingAssetId === asset.id
                                ? isVi
                                  ? `Dừng nghe thử ${asset.title}`
                                  : `Stop preview for ${asset.title}`
                                : isVi
                                  ? `Nghe thử ${asset.title}`
                                  : `Preview ${asset.title}`
                            }
                            className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-semibold transition-colors shrink-0 cursor-pointer ${
                              playingAssetId === asset.id
                                ? 'bg-emerald-600 text-white hover:bg-emerald-700'
                                : loadingAssetId === asset.id
                                  ? 'bg-accent-soft text-accent'
                                  : 'bg-accent-solid text-white hover:bg-sky-700'
                            }`}
                          >
                            {loadingAssetId === asset.id ? (
                              <>
                                <Loader2
                                  className="w-3.5 h-3.5 animate-spin"
                                  aria-hidden="true"
                                />
                                <span>{isVi ? 'Đang tải' : 'Loading'}</span>
                              </>
                            ) : playingAssetId === asset.id ? (
                              <>
                                <Square
                                  className="w-3 h-3 fill-current"
                                  aria-hidden="true"
                                />
                                <span>{isVi ? 'Dừng' : 'Stop'}</span>
                              </>
                            ) : (
                              <>
                                <Play
                                  className="w-3.5 h-3.5 fill-current"
                                  aria-hidden="true"
                                />
                                <span>{isVi ? 'Nghe thử' : 'Preview'}</span>
                              </>
                            )}
                          </button>
                        </div>
                        <audio
                          controls
                          src={asset.publicUrl}
                          onPlay={stopAudioPreview}
                          className="w-full h-9"
                        />
                        {previewErrorById[asset.id] && (
                          <p
                            role="alert"
                            className="flex items-center gap-1.5 text-[11px] font-medium text-warning bg-warning-soft border border-warning rounded-md px-2 py-1"
                          >
                            <AlertCircle
                              className="w-3.5 h-3.5 shrink-0"
                              aria-hidden="true"
                            />
                            <span>{previewErrorById[asset.id]}</span>
                          </p>
                        )}
                      </div>
                    ) : (
                      <a
                        href={asset.publicUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="rounded-lg border border-hairline surface-muted p-3 flex items-center gap-2.5 hover:bg-surface transition-colors"
                      >
                        <span className="w-9 h-9 rounded-lg bg-accent-soft text-accent flex items-center justify-center shrink-0">
                          <FileText className="w-4 h-4" aria-hidden="true" />
                        </span>
                        <span className="min-w-0">
                          <span className="block text-xs font-semibold text-strong truncate">
                            {isVi ? 'Tài liệu học liệu' : 'Learning document'}
                          </span>
                          <span className="block text-[11px] text-muted truncate">
                            {asset.mimeType}
                          </span>
                        </span>
                        <ExternalLink
                          className="w-3.5 h-3.5 text-subtle ml-auto shrink-0"
                          aria-hidden="true"
                        />
                      </a>
                    )}

                    <div className="space-y-2">
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-strong truncate flex items-center gap-1.5">
                          {asset.kind === 'image' && (
                            <ImageIcon
                              className="w-3.5 h-3.5 text-subtle shrink-0"
                              aria-hidden="true"
                            />
                          )}
                          {asset.kind === 'document' && (
                            <FileText
                              className="w-3.5 h-3.5 text-subtle shrink-0"
                              aria-hidden="true"
                            />
                          )}
                          <span className="truncate">{asset.title}</span>
                        </p>
                        <p className="text-xs text-muted tabular-nums">
                          {(asset.sizeBytes / 1024).toFixed(0)} KB ·{' '}
                          {asset.locale.toUpperCase()}
                        </p>
                      </div>
                      <div className="flex justify-end pt-1 border-t border-hairline">
                        <DeleteActionsControl
                          isArchived={isArchived}
                          isVi={isVi}
                          busy={mediaActionId === asset.id}
                          canHardDelete={isRoot}
                          onDelete={(mode) => handleMediaDelete(asset.id, mode)}
                          onRestore={() => handleMediaRestore(asset.id)}
                        />
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      )}

      {section === 'languages' && (
        <AdminLanguagesPanel
          interfaceLocale={interfaceLocale}
          canHardDelete={isRoot}
          onLanguagesUpdated={onLanguagesUpdated}
        />
      )}

      {section === 'users' && canManageUsers && (
        <AdminAuditPanel
          authUser={staffUser}
          interfaceLocale={interfaceLocale}
          messages={messages}
        />
      )}
      </div>
    </div>
  );
}
