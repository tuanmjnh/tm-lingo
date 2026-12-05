'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion } from 'motion/react';
import {
  AlertCircle,
  Check,
  Cpu,
  Download,
  Globe,
  HardDrive,
  Info,
  Loader2,
  LogIn,
  LogOut,
  Monitor,
  Moon,
  Palette,
  RefreshCw,
  Settings,
  SlidersHorizontal,
  Sparkles,
  Sun,
  Trash2,
  UserPlus,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import type { AllModelsStatusReport } from '@tuanmjnh/tm-chrome-ai';
import type {
  AuthUserProfile,
  LocaleConfig,
} from '@/packages/contracts/types';
import {
  ACCENT_PRESETS,
  type AppAccentColor,
  type AppAppearanceSettings,
  type AppThemeMode,
} from '@/lib/appAppearance';
import {
  isSoundEffectsMuted,
  playSuccessChime,
  setSoundEffectsMuted,
} from '@/lib/audio/soundEffects';
import {
  downloadChromeAiTask,
  formatChromeAiError,
  getChromeAiAllModelsStatus,
  getChromeAiTaskLabel,
  getChromeAiTaskMeta,
  isChromeLocalAiPreferred,
  MANAGED_CHROME_AI_TASKS,
  releaseChromeAiSessions,
  setChromeLocalAiPreferred,
  type ManagedChromeAiTask,
} from '@/lib/chromeLocalAi';
import {
  clearOfflineCacheBucket,
  formatStorageBytes,
  getOfflineStorageReport,
  subscribeOfflineCacheStatus,
  type OfflineStorageReport,
} from '@/lib/swPrecache';
import { getUiMessages } from '@/lib/i18n/messages';
import { acquireOverlayScrollLock } from '@/lib/overlayScrollLock';
import { Button } from '@/components/tm-ui/Button';

interface SettingsSlideoverProps {
  open: boolean;
  onClose: () => void;
  interfaceLocale: string;
  uiLocales: LocaleConfig[];
  appearance: AppAppearanceSettings;
  onChangeThemeMode: (mode: AppThemeMode) => void;
  onChangeAccentColor: (accent: AppAccentColor) => void;
  onChangeReducedMotion: (reduced: boolean) => void;
  onChangeInterfaceLocale: (locale: string) => void;
  parentUser: AuthUserProfile | null;
  onOpenAuth: (mode: 'signin' | 'signup') => void;
  onSignOut: () => void;
  onOpenOfflineManager?: () => void;
}

export function SettingsSlideover({
  open,
  onClose,
  interfaceLocale,
  uiLocales,
  appearance,
  onChangeThemeMode,
  onChangeAccentColor,
  onChangeReducedMotion,
  onChangeInterfaceLocale,
  parentUser,
  onOpenAuth,
  onSignOut,
  onOpenOfflineManager,
}: SettingsSlideoverProps) {
  const isVi = interfaceLocale === 'vi';
  const uiMessages = getUiMessages(interfaceLocale);
  const offlineMessages = uiMessages.offline;
  const chromeAiMessages = uiMessages.chromeAi;
  const [mounted, setMounted] = useState(false);
  const [sfxMuted, setSfxMuted] = useState(false);
  const [storageReport, setStorageReport] =
    useState<OfflineStorageReport | null>(null);
  const [clearingRuntime, setClearingRuntime] = useState(false);
  const [chromeAiPreferred, setChromeAiPreferred] = useState(true);
  const [chromeAiModels, setChromeAiModels] =
    useState<AllModelsStatusReport | null>(null);
  const [chromeAiChecking, setChromeAiChecking] = useState(false);
  const [downloadingTask, setDownloadingTask] =
    useState<ManagedChromeAiTask | null>(null);
  const [downloadPercent, setDownloadPercent] = useState<number>(0);
  const [chromeAiError, setChromeAiError] = useState<string | null>(null);
  const [chromeAiNotice, setChromeAiNotice] = useState<string | null>(null);

  useEffect(() => {
    setMounted(true);
  }, []);

  const refreshChromeAiModels = async () => {
    setChromeAiChecking(true);
    try {
      const report = await getChromeAiAllModelsStatus();
      setChromeAiModels(report);
    } finally {
      setChromeAiChecking(false);
    }
  };

  useEffect(() => {
    if (!open) return;
    setSfxMuted(isSoundEffectsMuted());
    setChromeAiPreferred(isChromeLocalAiPreferred());
    setChromeAiError(null);
    setChromeAiNotice(null);
    let active = true;
    const loadStats = () => {
      void getOfflineStorageReport().then((rep) => {
        if (active) setStorageReport(rep);
      });
    };
    loadStats();
    setChromeAiChecking(true);
    void getChromeAiAllModelsStatus().then((rep) => {
      if (active) {
        setChromeAiModels(rep);
        setChromeAiChecking(false);
      }
    });
    const unsub = subscribeOfflineCacheStatus(loadStats);
    return () => {
      active = false;
      unsub();
    };
  }, [open]);

  const handleToggleChromeAi = () => {
    const next = !chromeAiPreferred;
    setChromeAiPreferred(next);
    setChromeLocalAiPreferred(next);
    if (!next) {
      releaseChromeAiSessions();
    }
  };

  const handleDownloadChromeAiTask = async (task: ManagedChromeAiTask) => {
    if (downloadingTask) return;
    setDownloadingTask(task);
    setDownloadPercent(0);
    setChromeAiError(null);
    setChromeAiNotice(null);
    try {
      const result = await downloadChromeAiTask(task, (pct) =>
        setDownloadPercent(pct)
      );
      if (result.ok) {
        setChromeAiNotice(chromeAiMessages.downloadSuccessNotice);
      } else {
        const meta = getChromeAiTaskMeta(task);
        setChromeAiError(
          formatChromeAiError(result.error, interfaceLocale, meta.apiName)
        );
      }
      await refreshChromeAiModels();
    } finally {
      setDownloadingTask(null);
      setDownloadPercent(0);
    }
  };

  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  // Lock background #tm-app-scroll and listen for Escape while slideover is open
  useEffect(() => {
    if (!open) return;
    const releaseScrollLock = acquireOverlayScrollLock();

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onCloseRef.current();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      releaseScrollLock();
    };
  }, [open]);

  const availableLocales =
    uiLocales.length > 0
      ? uiLocales
      : [
          { locale: 'vi', nativeName: 'Tiếng Việt', displayName: 'Vietnamese' },
          { locale: 'en', nativeName: 'English', displayName: 'English' },
        ];

  const themeOptions: Array<{
    key: AppThemeMode;
    label: string;
    icon: typeof Sun;
  }> = [
    { key: 'light', label: isVi ? 'Sáng' : 'Light', icon: Sun },
    { key: 'dark', label: isVi ? 'Tối' : 'Dark', icon: Moon },
    { key: 'system', label: isVi ? 'Hệ thống' : 'System', icon: Monitor },
  ];

  const activeAccentPreset = ACCENT_PRESETS.find(
    (p) => p.id === appearance.accentColor
  );

  const handleToggleSfx = () => {
    const next = !sfxMuted;
    setSfxMuted(next);
    setSoundEffectsMuted(next);
    if (!next) playSuccessChime();
  };

  const storagePercent =
    storageReport?.percentUsed !== null &&
    storageReport?.percentUsed !== undefined
      ? Math.max(
          storageReport.totalCachedBytes > 0 ? 3 : 0,
          Math.min(100, storageReport.percentUsed)
        )
      : storageReport && storageReport.totalCachedBytes > 0
        ? Math.min(
            100,
            Math.max(
              5,
              Math.round(
                (storageReport.totalCachedBytes / (50 * 1024 * 1024)) * 100
              )
            )
          )
        : 0;

  const userInitial = (
    parentUser?.displayName ||
    parentUser?.email ||
    'U'
  )
    .trim()
    .charAt(0)
    .toUpperCase();

  if (!mounted || typeof document === 'undefined') return null;

  return createPortal(
    <AnimatePresence>
      {open && (
        <div
          className="fixed inset-0 z-[70] flex justify-end overflow-hidden"
          role="dialog"
          aria-modal="true"
          aria-label={isVi ? 'Cài đặt giao diện & ứng dụng' : 'App Settings'}
        >
          {/* Scrim Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.16 }}
            onClick={onClose}
            className="fixed inset-0 scrim backdrop-blur-[2px] touch-none"
            aria-hidden="true"
          />

          {/* Slideover Drawer */}
          <motion.aside
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
            className="relative z-10 w-full max-w-md h-full max-h-full glass-strong border-l border-hairline shadow-overlay flex flex-col overflow-hidden"
          >
            {/* Header */}
            <div className="px-5 py-4 border-b border-hairline flex items-center justify-between gap-3 shrink-0">
              <div className="flex items-center gap-3 min-w-0">
                <span className="inline-flex items-center justify-center w-8 h-8 rounded-lg bg-accent-soft text-accent shrink-0">
                  <Settings className="w-4 h-4" aria-hidden="true" />
                </span>
                <div className="min-w-0">
                  <h2 className="font-display text-sm sm:text-base font-semibold text-strong truncate">
                    {isVi ? 'Cài đặt ứng dụng' : 'App Settings'}
                  </h2>
                  <p className="text-[11px] text-subtle truncate">
                    {isVi
                      ? 'Giao diện, ngôn ngữ, âm thanh & bộ nhớ'
                      : 'Appearance, language, audio & storage'}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label={isVi ? 'Đóng cài đặt' : 'Close settings'}
                className="inline-flex items-center justify-center w-8 h-8 rounded-lg text-subtle hover:bg-surface-strong hover:text-strong transition-colors shrink-0 cursor-pointer"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>

            {/* Independently Scrollable Body */}
            <div className="tm-scroll-pane flex-1 min-h-0 overflow-y-auto overscroll-y-contain touch-pan-y px-5 pt-4 pb-6 space-y-4">
              {/* 1. Appearance (Light / Dark / System) */}
              <section className="rounded-2xl border border-hairline surface-muted p-3.5 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-strong inline-flex items-center gap-2">
                    <Sun className="w-3.5 h-3.5 text-accent" aria-hidden="true" />
                    <span>{isVi ? 'Chế độ giao diện' : 'Appearance'}</span>
                  </span>
                  <span className="text-[11px] text-subtle">
                    {appearance.themeMode === 'dark'
                      ? isVi
                        ? 'Nền tối dịu mắt'
                        : 'Dark surface'
                      : appearance.themeMode === 'system'
                        ? isVi
                          ? 'Theo thiết bị'
                          : 'Matches device'
                        : isVi
                          ? 'Nền sáng tiêu chuẩn'
                          : 'Light surface'}
                  </span>
                </div>

                <div
                  className="grid grid-cols-3 gap-1 p-1 rounded-xl surface-muted-strong border border-hairline"
                  role="radiogroup"
                  aria-label={isVi ? 'Chọn chế độ sáng tối' : 'Choose color theme'}
                >
                  {themeOptions.map(({ key, label, icon: Icon }) => {
                    const active = appearance.themeMode === key;
                    return (
                      <button
                        key={key}
                        type="button"
                        role="radio"
                        aria-checked={active}
                        onClick={() => onChangeThemeMode(key)}
                        className={`flex items-center justify-center gap-1.5 py-2 px-2 rounded-lg text-xs font-medium border transition-colors whitespace-nowrap cursor-pointer ${
                          active
                            ? 'glass-strong border-hairline text-strong shadow-soft'
                            : 'border-transparent text-muted hover:text-strong'
                        }`}
                      >
                        <Icon
                          className={`w-3.5 h-3.5 shrink-0 ${active ? 'text-accent' : ''}`}
                          aria-hidden="true"
                        />
                        <span>{label}</span>
                      </button>
                    );
                  })}
                </div>
              </section>

              {/* 2. App Accent Color */}
              <section className="rounded-2xl border border-hairline surface-muted p-3.5 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-strong inline-flex items-center gap-2">
                    <Palette className="w-3.5 h-3.5 text-accent" aria-hidden="true" />
                    <span>{isVi ? 'Màu sắc chủ đạo' : 'Accent Color'}</span>
                  </span>
                  {activeAccentPreset && (
                    <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md bg-accent-soft text-accent text-[11px] font-medium">
                      <span
                        className="w-2 h-2 rounded-full shrink-0"
                        style={{ backgroundColor: activeAccentPreset.swatchHex }}
                        aria-hidden="true"
                      />
                      <span>
                        {isVi
                          ? activeAccentPreset.labelVi
                          : activeAccentPreset.labelEn}
                      </span>
                    </span>
                  )}
                </div>

                <div className="grid grid-cols-5 gap-2">
                  {ACCENT_PRESETS.map((preset) => {
                    const selected = appearance.accentColor === preset.id;
                    const shortLabelMap: Record<
                      AppAccentColor,
                      { vi: string; en: string }
                    > = {
                      sky: { vi: 'Xanh', en: 'Sky' },
                      emerald: { vi: 'Ngọc', en: 'Emerald' },
                      indigo: { vi: 'Chàm', en: 'Indigo' },
                      amber: { vi: 'Vàng', en: 'Amber' },
                      rose: { vi: 'Hồng', en: 'Rose' },
                    };
                    const shortLabel = isVi
                      ? shortLabelMap[preset.id].vi
                      : shortLabelMap[preset.id].en;
                    return (
                      <button
                        key={preset.id}
                        type="button"
                        onClick={() => onChangeAccentColor(preset.id)}
                        aria-label={isVi ? preset.labelVi : preset.labelEn}
                        aria-pressed={selected}
                        title={isVi ? preset.labelVi : preset.labelEn}
                        className={`group flex flex-col items-center gap-1.5 py-2 px-1 rounded-xl border transition-colors cursor-pointer ${
                          selected
                            ? 'surface-selected bg-accent-soft text-strong'
                            : 'border-hairline glass text-muted hover:border-hairline-strong hover:text-strong'
                        }`}
                      >
                        <span
                          className="w-7 h-7 rounded-full flex items-center justify-center text-white shadow-soft transition-transform group-hover:scale-105"
                          style={{ backgroundColor: preset.swatchHex }}
                        >
                          {selected && (
                            <Check
                              className="w-3.5 h-3.5 stroke-[2.5]"
                              aria-hidden="true"
                            />
                          )}
                        </span>
                        <span className="text-[10px] font-medium truncate max-w-full leading-none">
                          {shortLabel}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </section>

              {/* 3. Interface Language */}
              <section className="rounded-2xl border border-hairline surface-muted p-3.5 space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-strong inline-flex items-center gap-2">
                    <Globe className="w-3.5 h-3.5 text-accent" aria-hidden="true" />
                    <span>
                      {isVi ? 'Ngôn ngữ giao diện' : 'Interface Language'}
                    </span>
                  </span>
                  <span className="text-[11px] uppercase text-subtle font-medium">
                    {interfaceLocale}
                  </span>
                </div>

                <div className="rounded-xl border border-hairline glass overflow-hidden divide-y divide-hairline">
                  {availableLocales.map((loc) => {
                    const selected = interfaceLocale === loc.locale;
                    return (
                      <button
                        key={loc.locale}
                        type="button"
                        onClick={() => onChangeInterfaceLocale(loc.locale)}
                        aria-pressed={selected}
                        className={`w-full flex items-center justify-between gap-3 px-3.5 py-2.5 text-left transition-colors cursor-pointer ${
                          selected
                            ? 'bg-accent-soft text-strong'
                            : 'text-muted hover:bg-surface hover:text-strong'
                        }`}
                      >
                        <div className="min-w-0">
                          <p
                            className={`text-xs truncate ${
                              selected ? 'font-semibold text-strong' : 'font-medium'
                            }`}
                          >
                            {loc.nativeName}
                          </p>
                          <p className="text-[11px] text-subtle truncate">
                            {loc.displayName}
                          </p>
                        </div>
                        <span className="inline-flex items-center gap-2 shrink-0">
                          <span className="text-[10px] uppercase tracking-wide text-subtle font-medium">
                            {loc.locale}
                          </span>
                          <span
                            className={`w-5 h-5 rounded-full inline-flex items-center justify-center border transition-colors ${
                              selected
                                ? 'bg-accent-solid border-accent text-white'
                                : 'border-hairline-strong'
                            }`}
                            aria-hidden="true"
                          >
                            {selected && (
                              <Check className="w-3 h-3 stroke-[2.5]" />
                            )}
                          </span>
                        </span>
                      </button>
                    );
                  })}
                </div>
              </section>

              {/* 4. Audio & Comfort */}
              <section className="rounded-2xl border border-hairline surface-muted p-3.5 space-y-2.5">
                <div className="flex items-center gap-2">
                  <SlidersHorizontal
                    className="w-3.5 h-3.5 text-accent"
                    aria-hidden="true"
                  />
                  <span className="text-xs font-semibold text-strong">
                    {isVi ? 'Âm thanh & Trải nghiệm' : 'Audio & Comfort'}
                  </span>
                </div>

                <div className="rounded-xl border border-hairline glass overflow-hidden divide-y divide-hairline">
                  <button
                    type="button"
                    role="switch"
                    aria-checked={!sfxMuted}
                    onClick={handleToggleSfx}
                    className="w-full flex items-center justify-between gap-3 px-3.5 py-3 text-left hover:bg-surface transition-colors cursor-pointer"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span
                        className={`w-8 h-8 rounded-lg inline-flex items-center justify-center shrink-0 ${
                          sfxMuted
                            ? 'surface-muted-strong text-subtle'
                            : 'bg-accent-soft text-accent'
                        }`}
                      >
                        {sfxMuted ? (
                          <VolumeX className="w-4 h-4" aria-hidden="true" />
                        ) : (
                          <Volume2 className="w-4 h-4" aria-hidden="true" />
                        )}
                      </span>
                      <div className="min-w-0">
                        <p className="text-xs font-medium text-strong truncate">
                          {isVi
                            ? 'Âm thanh tương tác'
                            : 'Interactive sound effects'}
                        </p>
                        <p className="text-[11px] text-subtle truncate">
                          {isVi
                            ? 'Chuông khen thưởng khi hoàn thành bài'
                            : 'Reward chimes during lessons'}
                        </p>
                      </div>
                    </div>
                    <span
                      className={`relative inline-flex h-5 w-9 shrink-0 items-center rounded-full transition-colors ${
                        !sfxMuted ? 'bg-accent-solid' : 'track-inactive'
                      }`}
                      aria-hidden="true"
                    >
                      <span
                        className={`inline-block h-3.5 w-3.5 rounded-full bg-white shadow-soft transition-transform ${
                          !sfxMuted ? 'translate-x-[18px]' : 'translate-x-[3px]'
                        }`}
                      />
                    </span>
                  </button>

                  <button
                    type="button"
                    role="switch"
                    aria-checked={appearance.reducedMotion}
                    onClick={() =>
                      onChangeReducedMotion(!appearance.reducedMotion)
                    }
                    className="w-full flex items-center justify-between gap-3 px-3.5 py-3 text-left hover:bg-surface transition-colors cursor-pointer"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span
                        className={`w-8 h-8 rounded-lg inline-flex items-center justify-center shrink-0 ${
                          appearance.reducedMotion
                            ? 'bg-accent-soft text-accent'
                            : 'surface-muted-strong text-subtle'
                        }`}
                      >
                        <Sparkles className="w-4 h-4" aria-hidden="true" />
                      </span>
                      <div className="min-w-0">
                        <p className="text-xs font-medium text-strong truncate">
                          {isVi ? 'Giảm hiệu ứng chuyển động' : 'Reduce motion'}
                        </p>
                        <p className="text-[11px] text-subtle truncate">
                          {isVi
                            ? 'Hạn chế hiệu ứng động để dịu mắt hơn'
                            : 'Minimize animations for visual comfort'}
                        </p>
                      </div>
                    </div>
                    <span
                      className={`relative inline-flex h-5 w-9 shrink-0 items-center rounded-full transition-colors ${
                        appearance.reducedMotion
                          ? 'bg-accent-solid'
                          : 'track-inactive'
                      }`}
                      aria-hidden="true"
                    >
                      <span
                        className={`inline-block h-3.5 w-3.5 rounded-full bg-white shadow-soft transition-transform ${
                          appearance.reducedMotion
                            ? 'translate-x-[18px]'
                            : 'translate-x-[3px]'
                        }`}
                      />
                    </span>
                  </button>
                </div>
              </section>

              {/* 5. Offline Packs & Cache Storage Quota */}
              <section className="rounded-2xl border border-hairline surface-muted p-3.5 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-strong inline-flex items-center gap-2">
                    <HardDrive
                      className="w-3.5 h-3.5 text-accent"
                      aria-hidden="true"
                    />
                    <span>{offlineMessages.sectionTitle}</span>
                  </span>
                  <span className="text-[11px] font-medium text-strong tabular-nums">
                    {formatStorageBytes(storageReport?.totalCachedBytes ?? 0)}
                  </span>
                </div>

                <div className="rounded-xl border border-hairline glass p-3 space-y-2.5">
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="text-muted font-medium">
                      {storageReport?.packs.length ?? 0}{' '}
                      {offlineMessages.packsUnit}
                    </span>
                    <span className="text-[11px] text-subtle tabular-nums">
                      {storageReport?.quotaBytes &&
                      storageReport.percentUsed !== null
                        ? `${storageReport.percentUsed}% · ${formatStorageBytes(storageReport.quotaBytes)}`
                        : `${storageReport?.totalCachedEntries ?? 0} ${offlineMessages.itemsUnit}`}
                    </span>
                  </div>

                  <div className="h-1.5 w-full rounded-full surface-muted-strong overflow-hidden">
                    <div
                      className="h-full rounded-full bg-accent-solid transition-all duration-300"
                      style={{ width: `${storagePercent}%` }}
                    />
                  </div>

                  <p className="text-[11px] text-subtle leading-relaxed">
                    {offlineMessages.sectionSubtitle}
                  </p>

                  <div className="flex flex-wrap items-center gap-2 pt-0.5">
                    {onOpenOfflineManager && (
                      <Button
                        variant="secondary"
                        size="md"
                        className="flex-1"
                        icon={
                          <Download className="w-3.5 h-3.5" aria-hidden="true" />
                        }
                        onClick={onOpenOfflineManager}
                      >
                        {offlineMessages.managePacksButton}
                      </Button>
                    )}
                    <Button
                      variant="ghost"
                      size="md"
                      disabled={
                        clearingRuntime ||
                        (storageReport?.runtimeMedia.entries ?? 0) === 0
                      }
                      icon={
                        <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                      }
                      onClick={() => {
                        setClearingRuntime(true);
                        void clearOfflineCacheBucket('runtimeMedia')
                          .then(() => getOfflineStorageReport())
                          .then(setStorageReport)
                          .finally(() => setClearingRuntime(false));
                      }}
                    >
                      {offlineMessages.quickClearButton}
                    </Button>
                  </div>
                </div>
              </section>

              {/* 6. Chrome Built-in AI (On-device Local-first — v0.3.0) */}
              <section className="rounded-2xl border border-hairline surface-muted p-3.5 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-strong inline-flex items-center gap-2">
                    <Cpu className="w-3.5 h-3.5 text-accent" aria-hidden="true" />
                    <span>{chromeAiMessages.sectionTitle}</span>
                  </span>
                  <Button
                    variant="ghost"
                    size="sm"
                    disabled={chromeAiChecking}
                    onClick={() => void refreshChromeAiModels()}
                    icon={
                      <RefreshCw
                        className={`w-3 h-3 ${chromeAiChecking ? 'animate-spin' : ''}`}
                        aria-hidden="true"
                      />
                    }
                  >
                    {chromeAiMessages.checkButton}
                  </Button>
                </div>

                <div className="rounded-xl border border-hairline glass overflow-hidden divide-y divide-hairline">
                  <button
                    type="button"
                    role="switch"
                    aria-checked={chromeAiPreferred}
                    onClick={handleToggleChromeAi}
                    className="w-full flex items-center justify-between gap-3 px-3.5 py-3 text-left hover:bg-surface transition-colors cursor-pointer"
                  >
                    <div className="min-w-0">
                      <p className="text-xs font-medium text-strong">
                        {chromeAiMessages.preferTitle}
                      </p>
                      <p className="text-[11px] text-subtle">
                        {chromeAiMessages.preferSubtitle}
                      </p>
                    </div>
                    <span
                      className={`relative inline-flex h-5 w-9 shrink-0 items-center rounded-full transition-colors ${
                        chromeAiPreferred ? 'bg-accent-solid' : 'track-inactive'
                      }`}
                      aria-hidden="true"
                    >
                      <span
                        className={`inline-block h-3.5 w-3.5 rounded-full bg-white shadow-soft transition-transform ${
                          chromeAiPreferred ? 'translate-x-[18px]' : 'translate-x-[3px]'
                        }`}
                      />
                    </span>
                  </button>

                  <div className="px-3.5 py-3 space-y-2.5">
                    {chromeAiError && (
                      <div className="notice notice-warning flex items-start gap-2 text-[11px] leading-relaxed">
                        <AlertCircle
                          className="w-3.5 h-3.5 shrink-0 mt-0.5"
                          aria-hidden="true"
                        />
                        <span>{chromeAiError}</span>
                      </div>
                    )}

                    {chromeAiNotice && !chromeAiError && (
                      <div className="notice notice-success flex items-start gap-2 text-[11px] leading-relaxed">
                        <Check
                          className="w-3.5 h-3.5 shrink-0 mt-0.5"
                          aria-hidden="true"
                        />
                        <span>{chromeAiNotice}</span>
                      </div>
                    )}

                    {chromeAiChecking && !chromeAiModels ? (
                      <div className="flex items-center gap-2 text-xs text-muted">
                        <Loader2
                          className="w-3.5 h-3.5 animate-spin text-accent"
                          aria-hidden="true"
                        />
                        <span>{chromeAiMessages.checkingLabel}</span>
                      </div>
                    ) : chromeAiModels ? (
                      <div className="space-y-3">
                        {!chromeAiModels.models.some((m) => m.supported) && (
                          <div className="notice flex items-start gap-2 text-[11px] leading-relaxed">
                            <Info
                              className="w-3.5 h-3.5 shrink-0 mt-0.5 text-subtle"
                              aria-hidden="true"
                            />
                            <span className="text-muted">
                              {chromeAiMessages.browserUnsupportedNote}
                            </span>
                          </div>
                        )}
                        <div className="divide-y divide-hairline">
                          {MANAGED_CHROME_AI_TASKS.map((taskKey) => {
                            const entry = chromeAiModels.byId[taskKey];
                            const labels = getChromeAiTaskLabel(
                              taskKey,
                              interfaceLocale
                            );
                            const isDownloadingThis = downloadingTask === taskKey;
                            const categoryLabel =
                              entry?.modelCategory === 'foundation'
                                ? chromeAiMessages.categoryFoundation
                                : chromeAiMessages.categorySmallExpert;
                            const langs = entry?.supportedLanguages?.length
                              ? entry.supportedLanguages.join(', ')
                              : '';

                            return (
                              <div
                                key={taskKey}
                                className="py-2.5 first:pt-0 last:pb-0 space-y-1"
                              >
                                <div className="flex items-start justify-between gap-2.5 text-xs">
                                  <div className="min-w-0 space-y-0.5">
                                    <p className="font-medium text-strong truncate">
                                      {labels.title}
                                    </p>
                                    <p className="text-[11px] text-muted leading-snug">
                                      {labels.subtitle}
                                    </p>
                                  </div>
                                  <div className="shrink-0 pt-0.5">
                                    {isDownloadingThis ? (
                                      <span className="inline-flex items-center gap-1 text-[11px] font-medium text-accent tabular-nums">
                                        <Loader2
                                          className="w-3 h-3 animate-spin"
                                          aria-hidden="true"
                                        />
                                        {downloadPercent}%
                                      </span>
                                    ) : entry?.ready ? (
                                      <span className="inline-flex items-center gap-1 text-[11px] font-medium text-success">
                                        <Check
                                          className="w-3 h-3"
                                          aria-hidden="true"
                                        />
                                        {chromeAiMessages.readyBadge}
                                      </span>
                                    ) : entry?.needsDownload ? (
                                      <Button
                                        variant="secondary"
                                        size="sm"
                                        disabled={Boolean(downloadingTask)}
                                        onClick={() =>
                                          void handleDownloadChromeAiTask(taskKey)
                                        }
                                        icon={
                                          <Download
                                            className="w-3 h-3"
                                            aria-hidden="true"
                                          />
                                        }
                                      >
                                        {chromeAiMessages.downloadButton}
                                      </Button>
                                    ) : entry?.downloading ? (
                                      <span className="text-[11px] text-accent">
                                        {chromeAiMessages.downloadingLabel}
                                      </span>
                                    ) : entry?.supported ? (
                                      <span className="text-[11px] text-subtle">
                                        {chromeAiMessages.unavailableBadge}
                                      </span>
                                    ) : (
                                      <span className="text-[11px] text-subtle">
                                        {chromeAiMessages.unsupportedBadge}
                                      </span>
                                    )}
                                  </div>
                                </div>

                                <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[10px] text-subtle">
                                  <span className="font-medium text-muted">
                                    {categoryLabel}
                                  </span>
                                  {entry?.estimatedSize && (
                                    <span className="tabular-nums">
                                      · {entry.estimatedSize}
                                    </span>
                                  )}
                                  {entry?.internalModelName && (
                                    <span className="font-mono truncate max-w-[180px]">
                                      · {entry.internalModelName}
                                    </span>
                                  )}
                                  {langs && (
                                    <span>
                                      · {chromeAiMessages.languagesLabel}: {langs}
                                    </span>
                                  )}
                                </div>

                                {labels.note && (
                                  <p className="text-[11px] text-subtle leading-relaxed">
                                    {labels.note}
                                  </p>
                                )}
                              </div>
                            );
                          })}
                        </div>

                        {chromeAiModels.systemModels.length > 0 && (
                          <div className="pt-2.5 border-t border-hairline space-y-1.5">
                            <p className="text-[11px] font-medium text-muted inline-flex items-center gap-1.5">
                              <Info className="w-3 h-3 text-subtle" aria-hidden="true" />
                              <span>{chromeAiMessages.systemModelsHeading}</span>
                            </p>
                            {chromeAiModels.systemModels.map((sysModel) => {
                              const sysCopy =
                                chromeAiMessages.systemModelNotes[sysModel.id];
                              return (
                                <div
                                  key={sysModel.id}
                                  className="rounded-lg border border-hairline surface-muted px-2.5 py-2 space-y-0.5 text-[11px]"
                                >
                                  <div className="flex items-center justify-between gap-2">
                                    <span className="font-medium text-strong">
                                      {sysCopy?.title ?? sysModel.apiName}
                                    </span>
                                    <span className="text-[10px] text-subtle tabular-nums shrink-0">
                                      {chromeAiMessages.categorySystemReserved} ·{' '}
                                      {sysModel.estimatedSize}
                                    </span>
                                  </div>
                                  <p className="text-[10px] font-mono text-subtle">
                                    {sysModel.internalModelName}
                                  </p>
                                  <p className="text-subtle leading-relaxed">
                                    {sysCopy?.note ?? sysModel.purpose}
                                  </p>
                                </div>
                              );
                            })}
                          </div>
                        )}
                      </div>
                    ) : (
                      <p className="text-[11px] text-subtle leading-relaxed">
                        {chromeAiMessages.browserUnsupportedNote}
                      </p>
                    )}
                  </div>
                </div>
              </section>
            </div>

            {/* Footer Account Actions (Safe-Area Aware) */}
            <div className="shrink-0 px-5 pt-3.5 pb-[calc(0.875rem+env(safe-area-inset-bottom))] border-t border-hairline surface-muted">
              {parentUser ? (
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span className="w-8 h-8 rounded-full bg-accent-soft text-accent text-xs font-semibold inline-flex items-center justify-center shrink-0">
                      {userInitial}
                    </span>
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-strong truncate">
                        {parentUser.displayName || parentUser.email}
                      </p>
                      {parentUser.email && (
                        <p className="text-[11px] text-subtle truncate">
                          {parentUser.email}
                        </p>
                      )}
                    </div>
                  </div>
                  <Button
                    variant="secondary"
                    size="md"
                    icon={<LogOut className="w-3.5 h-3.5" aria-hidden="true" />}
                    onClick={() => {
                      onClose();
                      onSignOut();
                    }}
                  >
                    {isVi ? 'Đăng xuất' : 'Sign out'}
                  </Button>
                </div>
              ) : (
                <div className="grid grid-cols-2 gap-2">
                  <Button
                    variant="secondary"
                    size="lg"
                    block
                    icon={<LogIn className="w-3.5 h-3.5" aria-hidden="true" />}
                    onClick={() => {
                      onClose();
                      onOpenAuth('signin');
                    }}
                  >
                    {isVi ? 'Đăng nhập' : 'Sign in'}
                  </Button>
                  <Button
                    variant="primary"
                    size="lg"
                    block
                    icon={
                      <UserPlus className="w-3.5 h-3.5" aria-hidden="true" />
                    }
                    onClick={() => {
                      onClose();
                      onOpenAuth('signup');
                    }}
                  >
                    {isVi ? 'Tạo tài khoản' : 'Create account'}
                  </Button>
                </div>
              )}
              <div className="mt-3 pt-2.5 border-t border-hairline flex items-center justify-center gap-4 text-[11px] text-subtle">
                <Link
                  href="/privacy"
                  onClick={onClose}
                  className="hover:text-accent transition-colors"
                >
                  {isVi ? 'Chính sách bảo mật' : 'Privacy Policy'}
                </Link>
                <span aria-hidden="true">·</span>
                <Link
                  href="/terms"
                  onClick={onClose}
                  className="hover:text-accent transition-colors"
                >
                  {isVi ? 'Điều khoản sử dụng' : 'Terms of Service'}
                </Link>
              </div>
            </div>
          </motion.aside>
        </div>
      )}
    </AnimatePresence>,
    document.body
  );
}
