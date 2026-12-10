'use client';

import { useState } from 'react';
import Link from 'next/link';
import { ArrowLeft, LogIn, ShieldCheck } from 'lucide-react';
import { getUiMessages } from '@/lib/i18n/messages';
import { BrandLogo } from '@/components/tm-ui/BrandLogo';
import { PasswordInput } from '@/components/tm-ui/PasswordInput';

interface AdminLoginViewProps {
  staffBusy: boolean;
  staffError: string | null;
  iamMode: 'tm-hub' | 'local-dev';
  interfaceLocale: string;
  onStaffLogin: (identifier: string, password: string) => Promise<void>;
  onBackToLearn: () => void;
}

export function AdminLoginView({
  staffBusy,
  staffError,
  iamMode,
  interfaceLocale,
  onStaffLogin,
  onBackToLearn,
}: AdminLoginViewProps) {
  const isVi = interfaceLocale === 'vi';
  const legalLabels = getUiMessages(interfaceLocale).footer;
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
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
                ? 'Cổng Quản trị & Giáo viên'
                : 'Admin & Teacher Portal'}
            </span>
          </div>
          <h1 className="text-xl sm:text-2xl font-bold text-strong">
            {isVi
              ? 'Đăng nhập quản trị hệ thống'
              : 'System Administration Sign-In'}
          </h1>
          <p className="text-sm text-muted leading-relaxed">
            {isVi
              ? 'Khu vực quản trị tách biệt hoàn toàn với tài khoản phụ huynh để bảo vệ an toàn dữ liệu gia đình.'
              : 'Staff sign-in is kept strictly separate from parent accounts to protect family data.'}
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <label className="block space-y-1.5">
            <span className="text-xs font-semibold text-strong dark:text-slate-300">
              {isVi
                ? 'Email hoặc tên đăng nhập'
                : 'Email or username'}
            </span>
            <input
              type="text"
              required
              autoComplete="username"
              autoCapitalize="none"
              spellCheck={false}
              value={identifier}
              onChange={(e) => setIdentifier(e.target.value)}
              placeholder={
                isVi
                  ? 'admin@tm-lingo.app hoặc admin'
                  : 'admin@tm-lingo.app or admin'
              }
              className="field"
            />
          </label>

          <label className="block space-y-1.5">
            <span className="text-xs font-semibold text-strong">
              {isVi ? 'Mật khẩu' : 'Password'}
            </span>
            <PasswordInput
              aria-label={isVi ? 'Mật khẩu' : 'Password'}
              required
              minLength={4}
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              showLabel={isVi ? 'Hiện mật khẩu' : 'Show password'}
              hideLabel={isVi ? 'Ẩn mật khẩu' : 'Hide password'}
            />
          </label>

          {staffError && (
            <p role="alert" className="notice notice-warning">
              {staffError}
            </p>
          )}

          <button
            type="submit"
            disabled={staffBusy}
            className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 control-h rounded-xl btn-accent text-sm font-semibold disabled:opacity-50 transition-colors cursor-pointer"
          >
            <LogIn className="w-4 h-4" aria-hidden="true" />
            <span>
              {staffBusy
                ? isVi
                  ? 'Đang xác thực...'
                  : 'Authenticating...'
                : isVi
                  ? 'Đăng nhập Cổng quản trị'
                  : 'Sign in to Admin Portal'}
            </span>
          </button>

          <div className="pt-3 border-t border-hairline space-y-2">
            <p className="text-xs text-muted leading-relaxed">
              {isVi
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
