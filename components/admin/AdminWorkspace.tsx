'use client';

import { useEffect, useMemo, useState } from 'react';
import {
  Bell,
  ChevronRight,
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
import dynamic from 'next/dynamic';
import type { UiMessages } from '@/lib/i18n/messages';
import { CommandPalette } from '@/components/tm-ui/CommandPalette';
import { Button } from '@/components/tm-ui/Button';
import { ModuleLoadingFallback } from '@/components/tm-ui/ModuleLoadingFallback';

const AdminDashboardOverview = dynamic(
  () =>
    import('@/components/admin/AdminDashboardOverview').then(
      (m) => m.AdminDashboardOverview
    ),
  { loading: () => <ModuleLoadingFallback variant="panel" /> }
);
const AdminCmsStudio = dynamic(
  () =>
    import('@/components/admin/AdminCmsStudio').then((m) => m.AdminCmsStudio),
  { loading: () => <ModuleLoadingFallback variant="panel" /> }
);
const AdminStorySourcesPanel = dynamic(
  () =>
    import('@/components/admin/AdminStorySourcesPanel').then(
      (m) => m.AdminStorySourcesPanel
    ),
  { loading: () => <ModuleLoadingFallback variant="panel" /> }
);
const AdminAgeGroupsPanel = dynamic(
  () =>
    import('@/components/admin/AdminAgeGroupsPanel').then(
      (m) => m.AdminAgeGroupsPanel
    ),
  { loading: () => <ModuleLoadingFallback variant="panel" /> }
);
const NotificationManager = dynamic(
  () =>
    import('@/components/notifications/NotificationManager').then(
      (m) => m.NotificationManager
    ),
  { loading: () => <ModuleLoadingFallback variant="panel" /> }
);
const AiProvidersPanel = dynamic(
  () =>
    import('@/components/admin/providers/AiProvidersPanel').then(
      (m) => m.AiProvidersPanel
    ),
  { loading: () => <ModuleLoadingFallback variant="panel" /> }
);
const StorageProvidersPanel = dynamic(
  () =>
    import('@/components/admin/providers/StorageProvidersPanel').then(
      (m) => m.StorageProvidersPanel
    ),
  { loading: () => <ModuleLoadingFallback variant="panel" /> }
);
const AdminMediaPanel = dynamic(
  () =>
    import('@/components/admin/AdminMediaPanel').then((m) => m.AdminMediaPanel),
  { loading: () => <ModuleLoadingFallback variant="panel" /> }
);
const AdminLanguagesPanel = dynamic(
  () =>
    import('@/components/admin/AdminLanguagesPanel').then(
      (m) => m.AdminLanguagesPanel
    ),
  { loading: () => <ModuleLoadingFallback variant="panel" /> }
);
const AdminAuditPanel = dynamic(
  () =>
    import('@/components/admin/AdminAuditPanel').then((m) => m.AdminAuditPanel),
  { loading: () => <ModuleLoadingFallback variant="panel" /> }
);

export type { AdminSection } from '@/lib/adminRoutes';

interface AdminWorkspaceProps {
  staffUser: AuthUserProfile;
  iamMode: 'tm-auth' | 'local-dev';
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

interface AdminTabMeta {
  key: AdminSection;
  group: 'overview' | 'content' | 'operations' | 'system';
  label: string;
  description: string;
  icon: typeof Bell;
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

  const [section, setSection] = useState<AdminSection>('overview');
  const [paletteOpen, setPaletteOpen] = useState(false);

  useEffect(() => {
    const syncSectionFromLocation = () => {
      setSection(
        getAdminSectionFromPathname(window.location.pathname) ?? 'overview'
      );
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

  const tabs = useMemo<AdminTabMeta[]>(
    () => [
      {
        key: 'overview',
        group: 'overview',
        label: isVi ? 'Tổng quan' : 'Overview',
        description: isVi
          ? 'Theo dõi tình trạng học liệu, nội dung chờ duyệt, độ phủ K-12 và nhật ký vận hành.'
          : 'Live snapshot of packages, stories, K-12 coverage, pending reviews, and staff activity.',
        icon: LayoutDashboard,
      },
      {
        key: 'cms',
        group: 'content',
        label: isVi ? 'Nội dung & AI' : 'Content Studio',
        description: isVi
          ? 'Biên soạn gói bài học và truyện song ngữ, tạo giọng đọc AI, kiểm duyệt an toàn và xuất bản.'
          : 'Author learning packages and bilingual stories, synthesize narration, run safety checks, and publish.',
        icon: Layers,
      },
      {
        key: 'story-sources',
        group: 'content',
        label: isVi ? 'Nguồn truyện' : 'Story Sources',
        description: isVi
          ? 'Quản lý kho truyện mở (Gutendex, OPDS, RSS, JSON) để nhập trực tiếp vào thư viện truyện.'
          : 'Configure external story catalogs (Gutendex, OPDS, RSS, JSON) for one-click import.',
        icon: Rss,
      },
      {
        key: 'age-groups',
        group: 'content',
        label: isVi ? 'Nhóm tuổi (K-12)' : 'Age Groups (K-12)',
        description: isVi
          ? 'Thiết lập độ tuổi, khung CEFR và giao diện thích ứng từ Mầm non đến Lớp 12.'
          : 'Configure age bands, CEFR ranges, and adaptive UI profiles from Pre-K through Grade 12.',
        icon: GraduationCap,
      },
      {
        key: 'media',
        group: 'content',
        label: isVi ? 'Thư viện học liệu' : 'Media Library',
        description: isVi
          ? 'Quản lý hình ảnh minh hoạ, tệp âm thanh phát âm và tài liệu học tập dùng trong CMS.'
          : 'Upload and organize images, pronunciation audio, and teaching documents for the CMS.',
        icon: FolderOpen,
      },
      {
        key: 'notifications',
        group: 'operations',
        label: isVi ? 'Chiến dịch thông báo' : 'Notifications',
        description: isVi
          ? 'Soạn và gửi nhắc lịch học tập hoặc cập nhật truyện mới tới phụ huynh và học viên.'
          : 'Compose and dispatch learning reminders and new story releases to subscribed devices.',
        icon: Bell,
      },
      {
        key: 'languages',
        group: 'operations',
        label: isVi ? 'Ngôn ngữ & Giọng đọc' : 'Languages & Voices',
        description: isVi
          ? 'Cấu hình ngôn ngữ học tập, kiểm tra nguồn TTS (Gemini, Azure, Cloud, Web Speech) và hồ sơ giọng đọc.'
          : 'Manage active locales, audit TTS voice engines (Gemini, Azure, Cloud, Web Speech), and voice profiles.',
        icon: Globe,
      },
      ...(canManageProviders
        ? [
            {
              key: 'ai-providers' as const,
              group: 'system' as const,
              label: isVi ? 'Kết nối AI' : 'AI Providers',
              description: isVi
                ? 'Kết nối Google AI, OpenAI, Anthropic hoặc cổng tương thích OpenAI và chọn model mặc định.'
                : 'Connect Google AI, OpenAI, Anthropic, or OpenAI-compatible gateways and select default models.',
              icon: Cpu,
            },
            {
              key: 'storage-providers' as const,
              group: 'system' as const,
              label: isVi ? 'Lưu trữ học liệu' : 'Media Storage',
              description: isVi
                ? 'Cấu hình kho lưu trữ đối tượng (R2, S3, Supabase, Cloudinary, UploadThing) cho thư viện học liệu.'
                : 'Configure object storage backends (R2, S3, Supabase, Cloudinary, UploadThing) for media assets.',
              icon: HardDrive,
            },
          ]
        : []),
      ...(canManageUsers
        ? [
            {
              key: 'users' as const,
              group: 'system' as const,
              label: isVi ? 'Nhân sự & Nhật ký' : 'Staff & Activity',
              description: isVi
                ? 'Phân quyền vai trò quản trị (TM-Hub IAM) và tra cứu lịch sử thao tác hệ thống.'
                : 'Manage staff roles (TM-Hub IAM) and inspect chronological audit logs.',
              icon: Users,
            },
          ]
        : []),
    ],
    [isVi, canManageProviders, canManageUsers]
  );

  const navGroups = useMemo(
    () => [
      {
        id: 'overview' as const,
        label: isVi ? 'Tổng quan' : 'Overview',
        items: tabs.filter((t) => t.group === 'overview'),
      },
      {
        id: 'content' as const,
        label: isVi ? 'Nội dung & Học liệu' : 'Content & Media',
        items: tabs.filter((t) => t.group === 'content'),
      },
      {
        id: 'operations' as const,
        label: isVi ? 'Vận hành & Giọng đọc' : 'Operations & Voice',
        items: tabs.filter((t) => t.group === 'operations'),
      },
      {
        id: 'system' as const,
        label: isVi ? 'Hệ thống' : 'System',
        items: tabs.filter((t) => t.group === 'system'),
      },
    ].filter((g) => g.items.length > 0),
    [tabs, isVi]
  );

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
      : 'Root Admin'
    : staffUser.role === 'admin'
      ? isVi
        ? 'Quản trị viên'
        : 'Administrator'
      : isVi
        ? 'Giáo viên'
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
    <div className="grid grid-cols-1 lg:grid-cols-[248px_minmax(0,1fr)] gap-5 lg:gap-6 items-start w-full min-w-0">
      {/* Desktop Sticky Sidebar (248px) & Mobile Horizontal Strip */}
      <aside className="min-w-0 w-full lg:sticky lg:top-4 rounded-2xl border border-hairline glass-strong p-3.5 space-y-3.5">
        <div className="pb-3 border-b border-hairline">
          <button
            type="button"
            onClick={() => setPaletteOpen(true)}
            className="w-full inline-flex items-center gap-2 px-2.5 py-1.5 rounded-lg border border-hairline surface-muted text-xs text-muted hover:text-strong hover:bg-surface cursor-pointer transition-colors"
          >
            <Search className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span className="truncate">
              {isVi ? 'Tìm nhanh phân hệ…' : 'Jump to module…'}
            </span>
            <kbd className="ml-auto rounded border border-hairline px-1 text-[10px] font-medium text-subtle">
              ⌘K
            </kbd>
          </button>
        </div>

        {/* Mobile & tablet horizontal tabs */}
        <nav
          role="tablist"
          aria-label={isVi ? 'Phân hệ quản trị' : 'Administration modules'}
          className="flex lg:hidden gap-1.5 overflow-x-auto no-scrollbar scroll-smooth -mx-1 px-1 pb-0.5"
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
                className={`inline-flex items-center gap-1.5 min-h-[36px] px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                  active
                    ? 'surface-selected text-strong'
                    : 'text-muted border border-transparent hover:bg-surface hover:text-strong'
                }`}
              >
                <Icon
                  className={`w-3.5 h-3.5 shrink-0 ${
                    active ? 'text-accent' : 'text-subtle'
                  }`}
                  aria-hidden="true"
                />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </nav>

        {/* Desktop grouped navigation */}
        <nav
          role="tablist"
          aria-label={isVi ? 'Phân hệ quản trị' : 'Administration modules'}
          className="hidden lg:block space-y-4"
        >
          {navGroups.map((group) => (
            <div key={group.id} className="space-y-1">
              <p className="px-2 text-[10px] font-semibold uppercase tracking-wider text-subtle">
                {group.label}
              </p>
              <div className="space-y-0.5">
                {group.items.map((tab) => {
                  const Icon = tab.icon;
                  const active = section === tab.key;
                  return (
                    <button
                      key={tab.key}
                      type="button"
                      role="tab"
                      aria-selected={active}
                      onClick={() => navigateSection(tab.key)}
                      className={`w-full inline-flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-xs font-medium transition-colors text-left cursor-pointer ${
                        active
                          ? 'surface-selected text-strong'
                          : 'text-muted border border-transparent hover:bg-surface hover:text-strong'
                      }`}
                    >
                      <Icon
                        className={`w-3.5 h-3.5 shrink-0 ${
                          active ? 'text-accent' : 'text-subtle'
                        }`}
                        aria-hidden="true"
                      />
                      <span className="truncate">{tab.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </nav>

        {/* Account Info directly above the single Sign Out action */}
        <div className="pt-3 border-t border-hairline space-y-2.5">
          <div className="flex items-start justify-between gap-2 px-1">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-8 h-8 rounded-lg bg-accent-soft text-accent flex items-center justify-center shrink-0">
                <ShieldCheck className="w-4 h-4" aria-hidden="true" />
              </div>
              <div className="min-w-0">
                <p className="text-xs font-semibold text-strong truncate">
                  {staffUser.displayName || roleLabel}
                </p>
                <p className="text-[11px] text-muted truncate">
                  {staffUser.email ?? roleLabel}
                </p>
                {staffUser.displayName && (
                  <p className="text-[10px] font-medium text-accent truncate">
                    {roleLabel}
                  </p>
                )}
              </div>
            </div>
            <span className="mt-0.5 rounded-md border border-hairline surface-muted px-1.5 py-0.5 text-[10px] font-medium text-subtle shrink-0">
              {iamMode === 'tm-auth' ? 'TM-Auth' : 'Local'}
            </span>
          </div>

          <Button
            variant="ghost"
            size="md"
            block
            icon={<LogOut className="w-3.5 h-3.5" />}
            onClick={() => void onStaffSignOut()}
          >
            {isVi ? 'Đăng xuất quản trị' : 'Staff sign out'}
          </Button>
        </div>
      </aside>

      {/* Main Content Pane */}
      <div className="min-w-0 space-y-5">
        <header className="border-b border-hairline pb-4 space-y-1.5">
          <div className="flex items-center gap-1.5 text-[11px] font-medium text-subtle">
            <button
              type="button"
              onClick={() => navigateSection('overview')}
              className="hover:text-strong transition-colors cursor-pointer"
            >
              {isVi ? 'Quản trị' : 'Admin'}
            </button>
            <ChevronRight className="w-3 h-3" aria-hidden="true" />
            <span className="text-muted">{activeTabMeta?.label}</span>
          </div>
          <h1 className="text-lg sm:text-xl font-semibold text-strong tracking-tight">
            {activeTabMeta?.label ??
              (isVi ? 'Quản trị hệ thống TM-Lingo' : 'TM-Lingo Administration')}
          </h1>
          <p className="text-xs sm:text-sm text-muted leading-relaxed max-w-2xl">
            {activeTabMeta?.description}
          </p>
        </header>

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
          isVi
            ? '↑↓ di chuyển · ↵ chọn · Esc đóng'
            : '↑↓ to move · ↵ to select · Esc to close'
        }
        closeLabel={isVi ? 'Đóng' : 'Close'}
      />
    </div>
  );
}
