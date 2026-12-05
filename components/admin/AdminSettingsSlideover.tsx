'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import {
  ArrowLeft,
  Check,
  Cpu,
  Database,
  Globe,
  HardDrive,
  LogOut,
  Monitor,
  Moon,
  ShieldCheck,
  Sparkles,
  Sun,
  Users,
} from 'lucide-react';
import type { AuthUserProfile } from '@/packages/contracts/types';
import type { AdminSection } from '@/lib/adminRoutes';
import {
  ACCENT_PRESETS,
  type AppAccentColor,
  type AppAppearanceSettings,
  type AppThemeMode,
} from '@/lib/appAppearance';
import { SlideOver } from '@/components/tm-ui/SlideOver';
import { Button } from '@/components/tm-ui/Button';

interface AdminSettingsSlideoverProps {
  open: boolean;
  onClose: () => void;
  interfaceLocale: string;
  appearance: AppAppearanceSettings;
  onChangeThemeMode: (mode: AppThemeMode) => void;
  onChangeAccentColor: (accent: AppAccentColor) => void;
  onChangeReducedMotion: (reduced: boolean) => void;
  onChangeInterfaceLocale: (locale: string) => void;
  staffUser: AuthUserProfile | null;
  staffIamMode: 'tm-hub' | 'local-dev' | null;
  databaseMode?: 'mongodb' | 'in-memory';
  storageProvider?: string;
  storageBucket?: string;
  onNavigateSection: (section: AdminSection) => void;
  onExitAdmin: () => void;
  onStaffSignOut: () => Promise<void> | void;
}

const ROLE_LABELS: Record<string, { vi: string; en: string }> = {
  root_admin: { vi: 'Quản trị cấp cao', en: 'Root Admin' },
  super_admin: { vi: 'Siêu quản trị', en: 'Super Admin' },
  content_admin: { vi: 'Quản trị nội dung', en: 'Content Admin' },
  reviewer: { vi: 'Kiểm duyệt nội dung', en: 'Reviewer' },
  support: { vi: 'Hỗ trợ vận hành', en: 'Support' },
};

export const AdminSettingsSlideover: React.FC<AdminSettingsSlideoverProps> = ({
  open,
  onClose,
  interfaceLocale,
  appearance,
  onChangeThemeMode,
  onChangeAccentColor,
  onChangeReducedMotion,
  onChangeInterfaceLocale,
  staffUser,
  staffIamMode,
  databaseMode,
  storageProvider,
  storageBucket,
  onNavigateSection,
  onExitAdmin,
  onStaffSignOut,
}) => {
  const isVi = interfaceLocale.startsWith('vi');
  const [signingOut, setSigningOut] = useState(false);

  const handleSignOut = async () => {
    setSigningOut(true);
    try {
      await onStaffSignOut();
      onClose();
    } finally {
      setSigningOut(false);
    }
  };

  const jumpTo = (section: AdminSection) => {
    onNavigateSection(section);
    onClose();
  };

  const roleText = staffUser
    ? ROLE_LABELS[staffUser.role]?.[isVi ? 'vi' : 'en'] || staffUser.role
    : '';

  const isInMemoryDb = databaseMode === 'in-memory';

  return (
    <SlideOver
      open={open}
      onClose={onClose}
      title={isVi ? 'Cài đặt quản trị' : 'Admin Preferences'}
      description={
        isVi
          ? 'Phiên làm việc nội bộ, giao diện bảng điều khiển và lối tắt hệ thống.'
          : 'Staff session, console appearance, and system environment controls.'
      }
      closeLabel={isVi ? 'Đóng' : 'Close'}
      width="md"
      footer={
        <div className="flex w-full items-center justify-between gap-2">
          <Button
            variant="ghost"
            size="md"
            icon={<ArrowLeft className="w-3.5 h-3.5" />}
            onClick={() => {
              onExitAdmin();
              onClose();
            }}
          >
            {isVi ? 'Về ứng dụng học viên' : 'Back to Learner App'}
          </Button>
          <Button variant="secondary" size="md" onClick={onClose}>
            {isVi ? 'Xong' : 'Done'}
          </Button>
        </div>
      }
    >
      <div className="space-y-5">
        {/* 1. Staff Session Card */}
        <section className="space-y-2.5">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-subtle">
            {isVi ? 'Tài khoản quản trị' : 'Staff Session'}
          </p>
          {staffUser ? (
            <div className="rounded-xl border border-hairline surface-muted p-3.5 space-y-3">
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="w-9 h-9 rounded-lg bg-accent-soft text-accent flex items-center justify-center shrink-0">
                    <ShieldCheck className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-strong truncate">
                      {staffUser.displayName || staffUser.email || 'Admin'}
                    </p>
                    {staffUser.email && (
                      <p className="text-[11px] text-muted truncate">
                        {staffUser.email}
                      </p>
                    )}
                  </div>
                </div>
                <span className="shrink-0 rounded-md border border-hairline px-2 py-0.5 text-[10px] font-medium text-accent bg-accent-soft">
                  {roleText}
                </span>
              </div>

              <div className="flex items-center justify-between gap-2 pt-2 border-t border-hairline text-[11px]">
                <span className="text-muted">
                  IAM:{' '}
                  <strong className="font-medium text-strong">
                    {staffIamMode === 'tm-hub' ? 'TM-Hub SSO' : 'Local Dev'}
                  </strong>
                </span>
                <Button
                  variant="danger"
                  size="sm"
                  disabled={signingOut}
                  icon={<LogOut className="w-3.5 h-3.5" />}
                  onClick={() => void handleSignOut()}
                >
                  {signingOut
                    ? isVi
                      ? 'Đang thoát...'
                      : 'Signing out...'
                    : isVi
                      ? 'Đăng xuất'
                      : 'Sign out'}
                </Button>
              </div>
            </div>
          ) : (
            <div className="rounded-xl border border-hairline surface-muted px-3.5 py-3 text-xs text-muted">
              {isVi
                ? 'Chưa đăng nhập tài khoản quản trị viên.'
                : 'No active staff session.'}
            </div>
          )}
        </section>

        {/* 2. System Environment Snapshot */}
        <section className="space-y-2.5">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-subtle">
            {isVi ? 'Môi trường vận hành' : 'Runtime Environment'}
          </p>
          <div className="rounded-xl border border-hairline surface-muted divide-y divide-hairline text-xs">
            <div className="flex items-center justify-between gap-3 px-3.5 py-2.5">
              <span className="inline-flex items-center gap-2 text-muted">
                <Database className="w-3.5 h-3.5" />
                {isVi ? 'Cơ sở dữ liệu CMS' : 'CMS Database'}
              </span>
              <span
                className={`font-medium tabular-nums ${
                  isInMemoryDb ? 'text-warning' : 'text-success'
                }`}
              >
                {databaseMode === 'mongodb'
                  ? 'MongoDB'
                  : databaseMode === 'in-memory'
                    ? isVi
                      ? 'In-Memory (tạm thời)'
                      : 'In-Memory (volatile)'
                    : '—'}
              </span>
            </div>
            <div className="flex items-center justify-between gap-3 px-3.5 py-2.5">
              <span className="inline-flex items-center gap-2 text-muted">
                <HardDrive className="w-3.5 h-3.5" />
                {isVi ? 'Kho học liệu' : 'Media Storage'}
              </span>
              <span className="font-medium text-strong truncate max-w-[180px]">
                {storageProvider
                  ? `${storageProvider}${storageBucket ? ` · ${storageBucket}` : ''}`
                  : '—'}
              </span>
            </div>
          </div>
          {isInMemoryDb && (
            <p className="notice notice-warning text-[11px]">
              {isVi
                ? 'CMS đang chạy bộ nhớ tạm (chưa cấu hình MONGODB_URI). Thay đổi sẽ mất khi khởi động lại server.'
                : 'CMS is running in-memory (MONGODB_URI not configured). Changes reset on restart.'}
            </p>
          )}
        </section>

        {/* 3. Admin Console Language */}
        <section className="space-y-2">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-subtle">
            {isVi ? 'Ngôn ngữ giao diện quản trị' : 'Console Language'}
          </p>
          <div className="grid grid-cols-2 gap-2">
            {[
              { code: 'vi', label: 'Tiếng Việt' },
              { code: 'en', label: 'English' },
            ].map((item) => {
              const active =
                (item.code === 'vi' && isVi) || (item.code === 'en' && !isVi);
              return (
                <button
                  key={item.code}
                  type="button"
                  onClick={() => onChangeInterfaceLocale(item.code)}
                  className={`flex items-center justify-between rounded-lg border px-3 py-2 text-xs font-medium transition-colors cursor-pointer ${
                    active
                      ? 'surface-selected text-strong'
                      : 'border-hairline surface-muted text-muted hover:text-strong'
                  }`}
                >
                  <span>{item.label}</span>
                  {active && <Check className="w-3.5 h-3.5 text-accent" />}
                </button>
              );
            })}
          </div>
        </section>

        {/* 4. Appearance (Theme, Accent, Reduced Motion) */}
        <section className="space-y-3">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-subtle">
            {isVi ? 'Hiển thị & màu nhấn' : 'Appearance & Accent'}
          </p>

          <div className="grid grid-cols-3 gap-2">
            {(
              [
                {
                  id: 'system' as AppThemeMode,
                  label: isVi ? 'Hệ thống' : 'System',
                  icon: <Monitor className="w-3.5 h-3.5" />,
                },
                {
                  id: 'light' as AppThemeMode,
                  label: isVi ? 'Sáng' : 'Light',
                  icon: <Sun className="w-3.5 h-3.5" />,
                },
                {
                  id: 'dark' as AppThemeMode,
                  label: isVi ? 'Tối' : 'Dark',
                  icon: <Moon className="w-3.5 h-3.5" />,
                },
              ] as const
            ).map((opt) => {
              const active = appearance.themeMode === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => onChangeThemeMode(opt.id)}
                  className={`inline-flex items-center justify-center gap-1.5 rounded-lg border px-2.5 py-2 text-xs font-medium transition-colors cursor-pointer ${
                    active
                      ? 'surface-selected text-strong'
                      : 'border-hairline surface-muted text-muted hover:text-strong'
                  }`}
                >
                  {opt.icon}
                  <span>{opt.label}</span>
                </button>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {ACCENT_PRESETS.map((preset) => {
              const active = appearance.accentColor === preset.id;
              return (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => onChangeAccentColor(preset.id)}
                  title={isVi ? preset.labelVi : preset.labelEn}
                  aria-label={isVi ? preset.labelVi : preset.labelEn}
                  className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-[11px] font-medium transition-colors cursor-pointer ${
                    active
                      ? 'surface-selected text-strong'
                      : 'border-hairline surface-muted text-muted hover:text-strong'
                  }`}
                >
                  <span
                    className="w-2.5 h-2.5 rounded-full shrink-0"
                    style={{ backgroundColor: preset.swatchHex }}
                  />
                  <span>{isVi ? preset.labelVi : preset.labelEn}</span>
                </button>
              );
            })}
          </div>

          <label className="flex items-center justify-between gap-3 rounded-xl border border-hairline surface-muted px-3.5 py-2.5 cursor-pointer">
            <span className="inline-flex items-center gap-2 text-xs text-strong">
              <Sparkles className="w-3.5 h-3.5 text-muted" />
              {isVi ? 'Giảm hiệu ứng chuyển động' : 'Reduce console animations'}
            </span>
            <input
              type="checkbox"
              checked={appearance.reducedMotion}
              onChange={(e) => onChangeReducedMotion(e.target.checked)}
              className="h-4 w-4 accent-current"
            />
          </label>
        </section>

        {/* 5. Quick System Shortcuts */}
        {staffUser && (
          <section className="space-y-2">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-subtle">
              {isVi ? 'Cấu hình nhanh hệ thống' : 'Quick System Links'}
            </p>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => jumpTo('ai-providers')}
                className="flex items-center gap-2 rounded-lg border border-hairline surface-muted px-3 py-2 text-xs font-medium text-strong hover:bg-surface cursor-pointer text-left"
              >
                <Cpu className="w-3.5 h-3.5 text-accent shrink-0" />
                <span className="truncate">
                  {isVi ? 'Nguồn AI' : 'AI Providers'}
                </span>
              </button>
              <button
                type="button"
                onClick={() => jumpTo('storage-providers')}
                className="flex items-center gap-2 rounded-lg border border-hairline surface-muted px-3 py-2 text-xs font-medium text-strong hover:bg-surface cursor-pointer text-left"
              >
                <HardDrive className="w-3.5 h-3.5 text-accent shrink-0" />
                <span className="truncate">
                  {isVi ? 'Kho lưu trữ' : 'Storage'}
                </span>
              </button>
              <button
                type="button"
                onClick={() => jumpTo('languages')}
                className="flex items-center gap-2 rounded-lg border border-hairline surface-muted px-3 py-2 text-xs font-medium text-strong hover:bg-surface cursor-pointer text-left"
              >
                <Globe className="w-3.5 h-3.5 text-accent shrink-0" />
                <span className="truncate">
                  {isVi ? 'Ngôn ngữ & Giọng đọc' : 'Languages & Voices'}
                </span>
              </button>
              <button
                type="button"
                onClick={() => jumpTo('users')}
                className="flex items-center gap-2 rounded-lg border border-hairline surface-muted px-3 py-2 text-xs font-medium text-strong hover:bg-surface cursor-pointer text-left"
              >
                <Users className="w-3.5 h-3.5 text-accent shrink-0" />
                <span className="truncate">
                  {isVi ? 'Nhân sự & Nhật ký' : 'Staff & Audit'}
                </span>
              </button>
            </div>
          </section>
        )}

        {/* 6. Legal & Compliance */}
        <section className="space-y-2 pt-2 border-t border-hairline">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-subtle">
            {isVi ? 'Pháp lý & Bảo mật' : 'Legal & Privacy'}
          </p>
          <div className="grid grid-cols-2 gap-2">
            <Link
              href="/privacy?from=admin"
              onClick={onClose}
              className="flex items-center justify-center rounded-lg border border-hairline surface-muted px-3 py-2 text-xs font-medium text-muted hover:text-accent hover:bg-surface transition-colors"
            >
              {isVi ? 'Chính sách bảo mật' : 'Privacy Policy'}
            </Link>
            <Link
              href="/terms?from=admin"
              onClick={onClose}
              className="flex items-center justify-center rounded-lg border border-hairline surface-muted px-3 py-2 text-xs font-medium text-muted hover:text-accent hover:bg-surface transition-colors"
            >
              {isVi ? 'Điều khoản sử dụng' : 'Terms of Service'}
            </Link>
          </div>
        </section>
      </div>
    </SlideOver>
  );
};
