'use client';

import { useEffect, useMemo, useState } from 'react';
import {
  Bell,
  Cpu,
  FolderOpen,
  Globe,
  GraduationCap,
  HardDrive,
  Layers,
  LayoutDashboard,
  LogOut,
  Rss,
  Search,
  ShieldCheck,
  Users,
} from 'lucide-react';
import type {
  AgeGroupConfig,
  AuthUserProfile,
  DeleteMode,
  LocaleConfig,
  MediaAssetRecord,
} from '@/packages/contracts/types';
import { isRootStaff } from '@/packages/contracts/permissions';
import {
  getAdminPath,
  getAdminSectionFromPathname,
  type AdminSection,
} from '@/lib/adminRoutes';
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
import { AdminMediaPanel } from '@/components/admin/AdminMediaPanel';
import { CommandPalette } from '@/components/tm-ui/CommandPalette';

export type { AdminSection } from '@/lib/adminRoutes';

interface AdminWorkspaceProps {
  staffUser: AuthUserProfile;
  iamMode: 'tm-hub' | 'local-dev';
  interfaceLocale: string;
  activeLearningLocale: string;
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

  // The admin module is derived from the URL (`/admin/<section>`) so deep
  // links, refresh and browser back/forward stay in sync with the sidebar.
  const [section, setSection] = useState<AdminSection>('overview');
  const [paletteOpen, setPaletteOpen] = useState(false);

  useEffect(() => {
    const syncSectionFromLocation = () => {
      setSection(getAdminSectionFromPathname(window.location.pathname) ?? 'overview');
    };
    syncSectionFromLocation();
    window.addEventListener('popstate', syncSectionFromLocation);
    return () => window.removeEventListener('popstate', syncSectionFromLocation);
  }, []);

  const navigateSection = (next: AdminSection) => {
    setSection(next);
    if (typeof window === 'undefined') return;
    const targetPath = getAdminPath(next);
    if (window.location.pathname !== targetPath) {
      window.history.pushState(null, '', targetPath);
    }
  };

  const activeMedia = mediaAssets.filter((a) => !a.archivedAt);

  const tabs = useMemo<
    Array<{
      key: AdminSection;
      label: string;
      icon: typeof Bell;
    }>
  >(
    () => [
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
    ],
    [isVi, canManageProviders, canManageUsers]
  );

  // A direct link to a module this staff role cannot manage falls back to Overview.
  useEffect(() => {
    if (tabs.some((tab) => tab.key === section)) return;
    setSection('overview');
    if (typeof window !== 'undefined' && window.location.pathname !== '/admin') {
      window.history.replaceState(null, '', '/admin');
    }
  }, [section, tabs]);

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

  const paletteGroups = [
    {
      label: isVi ? 'Phân hệ' : 'Modules',
      items: tabs.map((tab) => {
        const Icon = tab.icon;
        return {
          id: `section-${tab.key}`,
          label: tab.label,
          description: getAdminPath(tab.key),
          keywords: tab.key,
          icon: <Icon className="w-3.5 h-3.5" aria-hidden="true" />,
          onSelect: () => navigateSection(tab.key),
        };
      }),
    },
    {
      label: isVi ? 'Hành động' : 'Actions',
      items: [
        {
          id: 'reload-media',
          label: isVi ? 'Tải lại thư viện học liệu' : 'Reload media library',
          description: isVi
            ? 'Đồng bộ lại danh sách học liệu dùng trong CMS'
            : 'Refresh the media list used by the CMS',
          keywords: 'media reload refresh hoc lieu',
          icon: <FolderOpen className="w-3.5 h-3.5" aria-hidden="true" />,
          onSelect: () => void onReloadMedia(),
        },
      ],
    },
  ];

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
          <button
            type="button"
            onClick={() => setPaletteOpen(true)}
            className="w-full inline-flex items-center gap-2 px-2.5 py-2 rounded-lg border border-hairline text-xs font-semibold text-muted hover:text-strong hover:bg-surface cursor-pointer"
          >
            <Search className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span className="truncate">
              {isVi ? 'Tìm nhanh phân hệ…' : 'Jump to a module…'}
            </span>
            <kbd className="ml-auto rounded border border-hairline px-1 text-[10px] font-semibold text-subtle">
              ⌘K
            </kbd>
          </button>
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
                onClick={() => navigateSection(tab.key)}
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
          onNavigateSection={navigateSection}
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
        <AdminMediaPanel
          interfaceLocale={interfaceLocale}
          messages={messages}
          canHardDelete={isRoot}
          activeLearningLocale={activeLearningLocale}
          onUploadMedia={onUploadMedia}
          onDeleteMedia={onDeleteMedia}
          onRestoreMedia={onRestoreMedia}
          onBulkMediaChanged={onReloadMedia}
        />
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

      <CommandPalette
        open={paletteOpen}
        onOpenChange={setPaletteOpen}
        groups={paletteGroups}
        ariaLabel={isVi ? 'Tìm nhanh quản trị' : 'Admin command palette'}
        placeholder={
          isVi ? 'Tìm nhanh phân hệ quản trị…' : 'Jump to an admin module…'
        }
        emptyLabel={isVi ? 'Không tìm thấy kết quả' : 'No results'}
        footerHint={
          isVi ? '↑↓ di chuyển · ↵ chọn · Esc đóng' : '↑↓ to move · ↵ to select · Esc to close'
        }
        closeLabel={isVi ? 'Đóng' : 'Close'}
      />
    </div>
  );
}
