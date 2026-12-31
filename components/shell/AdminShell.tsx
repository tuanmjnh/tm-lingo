'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import dynamic from 'next/dynamic';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { ArrowLeft, Settings } from 'lucide-react';
import type {
  AgeGroupConfig,
  AuthUserProfile,
  DeleteMode,
  LocaleConfig,
  MediaAssetRecord,
} from '@/packages/contracts/types';
import { apiClient } from '@/lib/apiClient';
import {
  applyAppearanceToDocument,
  loadAppearanceSettings,
  saveAppearanceSettings,
  type AppAccentColor,
  type AppAppearanceSettings,
  type AppThemeMode,
} from '@/lib/appAppearance';
import { getUiMessages } from '@/lib/i18n/messages';
import { getAdminPath, type AdminSection } from '@/lib/adminRoutes';
import { BrandLogo } from '@/components/tm-ui/BrandLogo';
import { AppLoadingScreen } from '@/components/tm-ui/AppLoadingScreen';
import { ModuleLoadingFallback } from '@/components/tm-ui/ModuleLoadingFallback';
import { Button } from '@/components/tm-ui/Button';

const AdminWorkspace = dynamic(
  () =>
    import('@/components/admin/AdminWorkspace').then((m) => m.AdminWorkspace),
  { loading: () => <ModuleLoadingFallback variant="workspace" /> }
);
const AdminLoginView = dynamic(
  () =>
    import('@/components/admin/AdminLoginView').then((m) => m.AdminLoginView),
  { loading: () => <ModuleLoadingFallback variant="panel" /> }
);
const AdminNotificationBell = dynamic(
  () =>
    import('@/components/admin/AdminNotificationBell').then(
      (m) => m.AdminNotificationBell
    ),
  { ssr: false }
);
const AdminSettingsSlideover = dynamic(
  () =>
    import('@/components/admin/AdminSettingsSlideover').then(
      (m) => m.AdminSettingsSlideover
    ),
  { ssr: false }
);

export function AdminShell() {
  const pathname = usePathname();
  const scrollRef = useRef<HTMLDivElement | null>(null);

  // If the URL leaves /admin (e.g. typed directly in preview bar or browser Back),
  // perform a clean hard navigation so Next.js mounts the consumer SpaClientShell.
  useEffect(() => {
    const currentPath = pathname || window.location.pathname;
    if (currentPath !== '/admin' && !currentPath.startsWith('/admin/')) {
      window.location.assign(
        new URL(`${currentPath}${window.location.search}`, window.location.origin)
          .href
      );
    }
  }, [pathname]);

  useEffect(() => {
    const handlePopState = () => {
      const currentPath = window.location.pathname;
      if (currentPath !== '/admin' && !currentPath.startsWith('/admin/')) {
        window.location.assign(
          new URL(
            `${currentPath}${window.location.search}`,
            window.location.origin
          ).href
        );
      }
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  const [appearance, setAppearance] = useState<AppAppearanceSettings>({
    themeMode: 'light',
    accentColor: 'sky',
    guestLocale: 'vi',
    reducedMotion: false,
  });
  const [settingsOpen, setSettingsOpen] = useState(false);

  // Staff Session & System Health (strictly isolated from Firebase consumer auth)
  const [staffUser, setStaffUser] = useState<AuthUserProfile | null>(null);
  const [staffChecking, setStaffChecking] = useState(true);
  const [iamMode, setIamMode] = useState<'tm-auth' | 'local-dev'>('tm-auth');
  const [setupRequired, setSetupRequired] = useState(false);
  const [databaseMode, setDatabaseMode] = useState<
    'mongodb' | 'in-memory' | undefined
  >(undefined);
  const [staffBusy, setStaffBusy] = useState(false);
  const [staffError, setStaffError] = useState<string | null>(null);

  // Admin catalog & media state
  const [languages, setLanguages] = useState<LocaleConfig[]>([]);
  const [ageGroups, setAgeGroups] = useState<AgeGroupConfig[]>([]);
  const [mediaAssets, setMediaAssets] = useState<MediaAssetRecord[]>([]);
  const [storageSummary, setStorageSummary] = useState<{
    bucket: string;
    provider: string;
  }>({ bucket: 'local-public', provider: 'local-public' });

  // Hydrate & sync document theme + accent classes
  useEffect(() => {
    const initial = loadAppearanceSettings();
    setAppearance(initial);
    applyAppearanceToDocument(initial);
  }, []);

  useEffect(() => {
    applyAppearanceToDocument(appearance);
    saveAppearanceSettings(appearance);

    if (appearance.themeMode !== 'system' || typeof window === 'undefined') {
      return;
    }
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    const handleMediaChange = () => applyAppearanceToDocument(appearance);
    mq.addEventListener('change', handleMediaChange);
    return () => mq.removeEventListener('change', handleMediaChange);
  }, [appearance]);

  const currentInterfaceLocale = appearance.guestLocale || 'vi';
  const isVi = currentInterfaceLocale.startsWith('vi');
  const messages = getUiMessages(currentInterfaceLocale);

  useEffect(() => {
    document.documentElement.lang = currentInterfaceLocale;
  }, [currentInterfaceLocale]);

  const loadLanguages = useCallback(async () => {
    try {
      const res = await apiClient.getLanguages();
      setLanguages(res.languages);
    } catch {
      // non-blocking
    }
  }, []);

  const loadAgeGroups = useCallback(async () => {
    try {
      const res = await apiClient.getAgeGroups();
      setAgeGroups(res.ageGroups);
    } catch {
      // non-blocking
    }
  }, []);

  // Bootstrap staff session, health, and catalog metadata on mount
  useEffect(() => {
    let mounted = true;

    apiClient
      .getHealth()
      .then((health) => {
        if (!mounted) return;
        setIamMode(health.iamMode);
        setDatabaseMode(health.databaseMode);
        setStorageSummary({
          bucket: health.storageBucket,
          provider: health.storageProvider,
        });
      })
      .catch(() => undefined);

    apiClient
      .getStaffMe()
      .then((res) => {
        if (!mounted) return;
        setStaffUser(res.user);
        setIamMode(res.iamMode);
        setSetupRequired(false);
      })
      .catch(() => {
        if (!mounted) return;
        setStaffUser(null);
        apiClient
          .getStaffSetupStatus()
          .then((status) => {
            if (!mounted) return;
            setSetupRequired(status.setupRequired);
            setIamMode(status.iamMode);
          })
          .catch(() => undefined);
      })
      .finally(() => {
        if (mounted) setStaffChecking(false);
      });

    void loadLanguages();
    void loadAgeGroups();

    return () => {
      mounted = false;
    };
  }, [loadLanguages, loadAgeGroups]);

  const loadAdminMedia = useCallback(async () => {
    if (!staffUser) {
      setMediaAssets([]);
      return;
    }
    try {
      const res = await apiClient.listMedia({ includeArchived: true });
      setMediaAssets(res.assets);
      setStorageSummary({ bucket: res.bucket, provider: res.provider });
    } catch {
      setMediaAssets([]);
    }
  }, [staffUser]);

  useEffect(() => {
    void loadAdminMedia();
  }, [loadAdminMedia]);

  const navigateAdminSection = useCallback((section: AdminSection) => {
    const targetPath = getAdminPath(section);
    if (typeof window !== 'undefined') {
      if (window.location.pathname !== targetPath) {
        window.history.pushState({}, '', targetPath);
      }
      window.dispatchEvent(new PopStateEvent('popstate'));
    }
    scrollRef.current?.scrollTo({ top: 0 });
  }, []);

  const leaveAdminToApp = useCallback(() => {
    setSettingsOpen(false);
    if (typeof window !== 'undefined') {
      window.location.assign(new URL('/', window.location.origin).href);
    }
  }, []);

  const handleStaffLogin = async (identifier: string, password: string) => {
    setStaffBusy(true);
    setStaffError(null);
    try {
      const res = await apiClient.staffLogin(identifier, password);
      setStaffUser(res.user);
      setIamMode(res.iamMode);
      setSetupRequired(false);
    } catch (err) {
      setStaffError(
        err instanceof Error ? err.message : 'Staff sign-in failed'
      );
    } finally {
      setStaffBusy(false);
    }
  };

  const handleStaffSetup = async (payload: {
    email: string;
    displayName?: string;
    password: string;
  }) => {
    setStaffBusy(true);
    setStaffError(null);
    try {
      const res = await apiClient.staffSetupInitialRoot(payload);
      setStaffUser(res.user);
      setIamMode(res.iamMode);
      setSetupRequired(false);
    } catch (err) {
      setStaffError(
        err instanceof Error ? err.message : 'Initial admin setup failed'
      );
      apiClient
        .getStaffSetupStatus()
        .then((status) => setSetupRequired(status.setupRequired))
        .catch(() => undefined);
    } finally {
      setStaffBusy(false);
    }
  };

  const handleStaffSignOut = async () => {
    setStaffBusy(true);
    try {
      await apiClient.staffLogout();
      setStaffUser(null);
      setMediaAssets([]);
      if (typeof window !== 'undefined' && window.location.pathname !== '/admin') {
        window.history.replaceState(null, '', '/admin');
      }
    } finally {
      setStaffBusy(false);
    }
  };

  const handleUploadMedia = async (payload: {
    file: File;
    title: string;
    locale: string;
  }) => {
    const res = await apiClient.uploadMedia(payload);
    setMediaAssets((prev) => [res.asset, ...prev]);
  };

  const handleDeleteMedia = async (assetId: string, mode: DeleteMode) => {
    await apiClient.deleteMedia(assetId, mode);
    await loadAdminMedia();
  };

  const handleRestoreMedia = async (assetId: string) => {
    await apiClient.restoreMedia(assetId);
    await loadAdminMedia();
  };

  const handleChangeThemeMode = (themeMode: AppThemeMode) => {
    setAppearance((prev) => ({ ...prev, themeMode }));
  };

  const handleChangeAccentColor = (accentColor: AppAccentColor) => {
    setAppearance((prev) => ({ ...prev, accentColor }));
  };

  const handleChangeReducedMotion = (reducedMotion: boolean) => {
    setAppearance((prev) => ({ ...prev, reducedMotion }));
  };

  const handleChangeInterfaceLocale = (locale: string) => {
    setAppearance((prev) => ({ ...prev, guestLocale: locale }));
  };

  return (
    <div
      className={`fixed inset-0 flex flex-col overflow-hidden text-[var(--app-fg)] transition-colors ${
        appearance.reducedMotion ? 'reduced-motion' : ''
      }`}
    >
      {/* Dedicated Admin Header — Completely Isolated from Learner App Navigation */}
      <header className="glass-header shrink-0 z-20 transition-colors">
        <div className="max-w-[1200px] mx-auto px-3.5 sm:px-6 lg:px-8 h-14 md:h-16 flex items-center justify-between gap-3 lg:gap-5">
          <div className="flex items-center gap-2.5 min-w-0">
            <button
              type="button"
              onClick={() => navigateAdminSection('overview')}
              aria-label={isVi ? 'TM-Lingo Quản trị' : 'TM-Lingo Admin'}
              className="inline-flex items-center shrink-0 cursor-pointer hover:opacity-90 transition-opacity"
            >
              <BrandLogo size="md" />
            </button>
            <span className="inline-flex items-center rounded-md border border-hairline surface-muted px-2 py-0.5 text-[11px] font-medium text-strong whitespace-nowrap">
              {isVi ? 'Cổng quản trị' : 'Admin Console'}
            </span>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            <Button
              variant="ghost"
              size="md"
              icon={<ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />}
              onClick={leaveAdminToApp}
            >
              <span className="hidden sm:inline">
                {isVi ? 'Về ứng dụng' : 'Learner App'}
              </span>
              <span className="sm:hidden">{isVi ? 'Ứng dụng' : 'App'}</span>
            </Button>
            {staffUser && (
              <AdminNotificationBell
                uiLocale={currentInterfaceLocale}
                staffUser={staffUser}
                onNavigateSection={navigateAdminSection}
              />
            )}
            <Button
              variant="secondary"
              size="square"
              onClick={() => setSettingsOpen(true)}
              aria-label={
                isVi
                  ? 'Mở cài đặt trang quản trị'
                  : 'Open admin console preferences'
              }
              title={isVi ? 'Cài đặt quản trị' : 'Admin preferences'}
              className="shrink-0"
            >
              <Settings className="w-4 h-4" aria-hidden="true" />
            </Button>
          </div>
        </div>
      </header>

      <div
        id="tm-app-scroll"
        ref={scrollRef}
        className="flex-1 min-h-0 overflow-y-auto overflow-x-clip overscroll-y-contain"
      >
        <main className="max-w-[1200px] w-full min-w-0 mx-auto px-3.5 sm:px-6 lg:px-8 py-5 sm:py-8 md:py-10 space-y-6 sm:space-y-8 md:space-y-10">
          {staffUser ? (
            <AdminWorkspace
              staffUser={staffUser}
              iamMode={iamMode}
              interfaceLocale={currentInterfaceLocale}
              activeLearningLocale="en"
              languages={languages}
              ageGroups={ageGroups}
              mediaAssets={mediaAssets}
              storageSummary={storageSummary}
              messages={messages}
              onUploadMedia={handleUploadMedia}
              onDeleteMedia={handleDeleteMedia}
              onRestoreMedia={handleRestoreMedia}
              onReloadMedia={loadAdminMedia}
              onStaffSignOut={handleStaffSignOut}
              onContentPublished={() => undefined}
              onLanguagesUpdated={() => void loadLanguages()}
              onAgeGroupsUpdated={() => void loadAgeGroups()}
            />
          ) : staffChecking ? (
            <AppLoadingScreen
              variant="page"
              locale={currentInterfaceLocale}
              subtitle={
                isVi
                  ? 'Đang khôi phục phiên quản trị...'
                  : 'Restoring admin session...'
              }
            />
          ) : (
            <AdminLoginView
              staffBusy={staffBusy}
              staffError={staffError}
              iamMode={iamMode}
              setupRequired={setupRequired}
              interfaceLocale={currentInterfaceLocale}
              onStaffLogin={handleStaffLogin}
              onStaffSetup={handleStaffSetup}
              onBackToLearn={leaveAdminToApp}
            />
          )}
        </main>

        <footer className="border-t border-hairline surface-base mt-10 transition-colors">
          <div className="max-w-[1200px] mx-auto px-3.5 sm:px-6 lg:px-8 py-5 flex flex-wrap items-center justify-between gap-3 text-xs text-subtle">
            <span className="inline-flex items-center gap-2">
              <BrandLogo size="sm" showWordmark={false} />
              <span>
                {isVi
                  ? 'TM-Lingo · Cổng Quản trị & Giáo viên'
                  : 'TM-Lingo · Admin & Teacher Portal'}
              </span>
            </span>
            <div className="flex flex-wrap items-center gap-4">
              <Link
                href="/privacy?from=admin"
                className="font-medium text-muted hover:text-accent transition-colors"
              >
                {messages.footer.privacyPolicy}
              </Link>
              <Link
                href="/terms?from=admin"
                className="font-medium text-muted hover:text-accent transition-colors"
              >
                {messages.footer.termsOfService}
              </Link>
            </div>
          </div>
        </footer>
      </div>

      {settingsOpen && (
        <AdminSettingsSlideover
          open={settingsOpen}
          onClose={() => setSettingsOpen(false)}
          interfaceLocale={currentInterfaceLocale}
          appearance={appearance}
          onChangeThemeMode={handleChangeThemeMode}
          onChangeAccentColor={handleChangeAccentColor}
          onChangeReducedMotion={handleChangeReducedMotion}
          onChangeInterfaceLocale={handleChangeInterfaceLocale}
          staffUser={staffUser}
          staffIamMode={iamMode}
          databaseMode={databaseMode}
          storageProvider={storageSummary.provider}
          storageBucket={storageSummary.bucket}
          onNavigateSection={navigateAdminSection}
          onExitAdmin={leaveAdminToApp}
          onStaffSignOut={handleStaffSignOut}
        />
      )}
    </div>
  );
}
