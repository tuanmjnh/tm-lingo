'use client';

import { useState } from 'react';
import Link from 'next/link';
import { ArrowLeft, LogIn, ShieldCheck, UserPlus } from 'lucide-react';
import { getUiMessages } from '@/lib/i18n/messages';
import { BrandLogo } from '@/components/tm-ui/BrandLogo';
import { PasswordInput } from '@/components/tm-ui/PasswordInput';

interface AdminLoginViewProps {
  staffBusy: boolean;
  staffError: string | null;
  iamMode: 'tm-auth' | 'local-dev';
  setupRequired?: boolean;
  interfaceLocale: string;
  onStaffLogin: (identifier: string, password: string) => Promise<void>;
  onStaffSetup?: (payload: {
    email: string;
    displayName?: string;
    password: string;
  }) => Promise<void>;
  onBackToLearn: () => void;
}

export function AdminLoginView({
  staffBusy,
  staffError,
  setupRequired = false,
  interfaceLocale,
  onStaffLogin,
  onStaffSetup,
  onBackToLearn,
}: AdminLoginViewProps) {
  const isVi = interfaceLocale === 'vi';
  const legalLabels = getUiMessages(interfaceLocale).footer;
  const [identifier, setIdentifier] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [localError, setLocalError] = useState<string | null>(null);

  const isSetupMode = Boolean(setupRequired && onStaffSetup);
  const displayedError = localError || staffError;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLocalError(null);

    if (isSetupMode && onStaffSetup) {
      if (!identifier.trim() || !identifier.includes('@')) {
        setLocalError(
          isVi
            ? 'Vui lòng nhập địa chỉ email quản trị hợp lệ.'
            : 'Please enter a valid admin email address.'
        );
        return;
      }
      if (password.length < 8) {
        setLocalError(
          isVi
            ? 'Mật khẩu quản trị cần tối thiểu 8 ký tự.'
            : 'Admin password must be at least 8 characters.'
        );
        return;
      }
      if (password !== confirmPassword) {
        setLocalError(
          isVi
            ? 'Mật khẩu xác nhận không khớp.'
            : 'Password confirmation does not match.'
        );
        return;
      }
      await onStaffSetup({
        email: identifier.trim(),
        displayName: displayName.trim() || undefined,
        password,
      });
      return;
    }

    if (!identifier.trim() || password.length < 4) return;
    await onStaffLogin(identifier.trim(), password);
  };

  return (
    <div className="max-w-lg mx-auto py-6 sm:py-10 space-y-6">
      <button
        type="button"
        onClick={onBackToLearn}
        className="inline-flex items-center gap-1.5 text-sm font-medium text-muted hover:text-strong dark:hover:text-strong cursor-pointer"
      >
        <ArrowLeft className="w-4 h-4" aria-hidden="true" />
        <span>{isVi ? 'Quay về trang chủ' : 'Back to home'}</span>
      </button>

      <section className="rounded-2xl border border-hairline glass p-5 sm:p-8 space-y-5 sm:space-y-6">
        <div className="space-y-3">
          <BrandLogo size="md" />
          <div className="flex items-center gap-2 text-xs font-semibold text-accent pt-1">
            <ShieldCheck className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>
              {isVi
                ? 'Cổng Quản trị & Giáo viên · TM-Auth'
                : 'Admin & Teacher Portal · TM-Auth'}
            </span>
          </div>
          <h1 className="text-xl sm:text-2xl font-bold text-strong">
            {isSetupMode
              ? isVi
                ? 'Khởi tạo tài khoản quản trị đầu tiên'
                : 'Initialize First Administrator Account'
              : isVi
                ? 'Đăng nhập quản trị hệ thống'
                : 'System Administration Sign-In'}
          </h1>
          <p className="text-sm text-muted leading-relaxed">
            {isSetupMode
              ? isVi
                ? 'Hệ thống chưa có tài khoản quản trị. Thiết lập tài khoản Root duy nhất một lần; sau khi hoàn tất, cổng khởi tạo sẽ tự động khóa lại.'
                : 'No administrator account exists yet. Claim the Root account once; setup locks automatically after completion.'
              : isVi
                ? 'Khu vực quản trị tách biệt hoàn toàn với tài khoản phụ huynh để bảo vệ an toàn dữ liệu gia đình.'
                : 'Staff sign-in is kept strictly separate from parent accounts to protect family data.'}
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {isSetupMode && (
            <label className="block space-y-1.5">
              <span className="text-xs font-semibold text-strong">
                {isVi ? 'Tên hiển thị (tùy chọn)' : 'Display name (optional)'}
              </span>
              <input
                type="text"
                maxLength={80}
                autoComplete="name"
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                placeholder={isVi ? 'Quản trị viên hệ thống' : 'System Administrator'}
                className="field"
              />
            </label>
          )}

          <label className="block space-y-1.5">
            <span className="text-xs font-semibold text-strong dark:text-slate-300">
              {isSetupMode
                ? isVi
                  ? 'Email quản trị'
                  : 'Admin email'
                : isVi
                  ? 'Email hoặc tên đăng nhập'
                  : 'Email or username'}
            </span>
            <input
              type={isSetupMode ? 'email' : 'text'}
              required
              autoComplete="username"
              autoCapitalize="none"
              spellCheck={false}
              value={identifier}
              onChange={(e) => setIdentifier(e.target.value)}
              placeholder={
                isSetupMode
                  ? 'admin@tm-lingo.app'
                  : isVi
                    ? 'admin@tm-lingo.app hoặc admin'
                    : 'admin@tm-lingo.app or admin'
              }
              className="field"
            />
          </label>

          <label className="block space-y-1.5">
            <span className="text-xs font-semibold text-strong">
              {isSetupMode
                ? isVi
                  ? 'Mật khẩu (tối thiểu 8 ký tự)'
                  : 'Password (min 8 characters)'
                : isVi
                  ? 'Mật khẩu'
                  : 'Password'}
            </span>
            <PasswordInput
              aria-label={isVi ? 'Mật khẩu' : 'Password'}
              required
              minLength={isSetupMode ? 8 : 4}
              autoComplete={isSetupMode ? 'new-password' : 'current-password'}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              showLabel={isVi ? 'Hiện mật khẩu' : 'Show password'}
              hideLabel={isVi ? 'Ẩn mật khẩu' : 'Hide password'}
            />
          </label>

          {isSetupMode && (
            <label className="block space-y-1.5">
              <span className="text-xs font-semibold text-strong">
                {isVi ? 'Xác nhận mật khẩu' : 'Confirm password'}
              </span>
              <PasswordInput
                aria-label={isVi ? 'Xác nhận mật khẩu' : 'Confirm password'}
                required
                minLength={8}
                autoComplete="new-password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                showLabel={isVi ? 'Hiện mật khẩu' : 'Show password'}
                hideLabel={isVi ? 'Ẩn mật khẩu' : 'Hide password'}
              />
            </label>
          )}

          {displayedError && (
            <p role="alert" className="notice notice-warning">
              {displayedError}
            </p>
          )}

          <button
            type="submit"
            disabled={staffBusy}
            className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 control-h rounded-xl btn-accent text-sm font-semibold disabled:opacity-50 transition-colors cursor-pointer"
          >
            {isSetupMode ? (
              <UserPlus className="w-4 h-4" aria-hidden="true" />
            ) : (
              <LogIn className="w-4 h-4" aria-hidden="true" />
            )}
            <span>
              {staffBusy
                ? isVi
                  ? 'Đang xử lý...'
                  : 'Processing...'
                : isSetupMode
                  ? isVi
                    ? 'Tạo tài khoản Root & Đăng nhập'
                    : 'Create Root Account & Sign In'
                  : isVi
                    ? 'Đăng nhập Cổng quản trị'
                    : 'Sign in to Admin Portal'}
            </span>
          </button>

          <div className="pt-3 border-t border-hairline space-y-2">
            <p className="text-xs text-muted leading-relaxed">
              {isSetupMode
                ? isVi
                  ? 'Bạn cũng có thể cấu hình ROOT_EMAIL/ROOT_PASSWORD và ADMIN_EMAIL/ADMIN_PASSWORD trong biến môi trường máy chủ để hệ thống tự đồng bộ vào MongoDB.'
                  : 'You can also configure ROOT_EMAIL/ROOT_PASSWORD and ADMIN_EMAIL/ADMIN_PASSWORD in server environment variables to sync automatically to MongoDB.'
                : isVi
                  ? 'Sử dụng tài khoản nhân sự được cấp phép (username hoặc email) để truy cập khu vực quản trị.'
                  : 'Sign in with your authorized staff account (username or email) to access the administration workspace.'}
            </p>
            <p className="text-[11px] text-subtle leading-relaxed">
              {legalLabels.legalConsentPrefix}{' '}
              <Link
                href="/terms?from=admin"
                className="text-muted underline underline-offset-2 hover:text-accent transition-colors"
              >
                {legalLabels.termsOfService}
              </Link>{' '}
              {legalLabels.legalConsentAnd}{' '}
              <Link
                href="/privacy?from=admin"
                className="text-muted underline underline-offset-2 hover:text-accent transition-colors"
              >
                {legalLabels.privacyPolicy}
              </Link>
              {legalLabels.legalConsentSuffix
                ? ` ${legalLabels.legalConsentSuffix}`
                : ''}
            </p>
          </div>
        </form>
      </section>
    </div>
  );
}
