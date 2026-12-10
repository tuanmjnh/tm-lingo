'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { AnimatePresence, motion } from 'motion/react';
import { AlertCircle, CheckCircle2, Loader2, Mail, User, X } from 'lucide-react';
import { getUiMessages } from '@/lib/i18n/messages';
import { BrandLogo } from '@/components/tm-ui/BrandLogo';
import { PasswordInput } from '@/components/tm-ui/PasswordInput';

interface AccountAuthModalProps {
  open: boolean;
  initialMode: 'signin' | 'signup';
  interfaceLocale: string;
  busy: boolean;
  error: string | null;
  notice: string | null;
  onClose: () => void;
  onSignInGoogle: () => Promise<void>;
  onSignInEmail: (email: string, password: string) => Promise<void>;
  onSignUpEmail: (
    email: string,
    password: string,
    displayName: string
  ) => Promise<void>;
}

export function AccountAuthModal({
  open,
  initialMode,
  interfaceLocale,
  busy,
  error,
  notice,
  onClose,
  onSignInGoogle,
  onSignInEmail,
  onSignUpEmail,
}: AccountAuthModalProps) {
  const isVi = interfaceLocale === 'vi';
  const legalLabels = getUiMessages(interfaceLocale).footer;
  const [mode, setMode] = useState<'signin' | 'signup'>(initialMode);
  const [displayName, setDisplayName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  useEffect(() => {
    if (open) {
      setMode(initialMode);
    }
  }, [open, initialMode]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim() || !password) return;
    if (mode === 'signup') {
      await onSignUpEmail(email.trim(), password, displayName.trim());
    } else {
      await onSignInEmail(email.trim(), password);
    }
  };

  return (
    <AnimatePresence>
      {open && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-label={
            mode === 'signup'
              ? isVi
                ? 'Tạo tài khoản TM-Lingo'
                : 'Create TM-Lingo Account'
              : isVi
                ? 'Đăng nhập TM-Lingo'
                : 'Sign in to TM-Lingo'
          }
        >
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.16 }}
            onClick={onClose}
            className="fixed inset-0 scrim backdrop-blur-[2px]"
          />

          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: 8 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 8 }}
            transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
            className="relative z-10 w-full max-w-md max-h-[92dvh] flex flex-col rounded-2xl glass border border-hairline shadow-overlay overflow-hidden"
          >
            <div className="px-5 sm:px-6 pt-5 sm:pt-6 pb-3.5 sm:pb-4 flex items-start justify-between gap-4 shrink-0">
              <div className="space-y-1.5 min-w-0">
                <BrandLogo size="sm" />
                <h2 className="font-display text-lg sm:text-xl font-bold text-strong pt-1">
                  {mode === 'signup'
                    ? isVi
                      ? 'Tạo tài khoản học tập'
                      : 'Create your learning account'
                    : isVi
                      ? 'Chào mừng quay lại'
                      : 'Welcome back'}
                </h2>
                <p className="text-xs text-subtle">
                  {mode === 'signup'
                    ? isVi
                      ? 'Sau khi đăng ký, bạn sẽ chọn độ tuổi và thông tin học viên để mở đúng lộ trình học.'
                      : 'After signing up, select learner age and grade to unlock age-matched lessons.'
                    : isVi
                      ? 'Đăng nhập để tiếp tục lộ trình học và thư viện truyện của gia đình.'
                      : 'Sign in to continue your personalized lessons and story shelf.'}
                </p>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label={isVi ? 'Đóng' : 'Close'}
                className="p-1.5 rounded-lg text-subtle hover:text-strong hover:bg-surface-strong cursor-pointer shrink-0"
              >
                <X className="w-5 h-5" aria-hidden="true" />
              </button>
            </div>

            <div className="px-5 sm:px-6 pb-5 sm:pb-6 space-y-4 sm:space-y-5 overflow-y-auto overscroll-contain min-h-0">
              {/* Mode Switcher */}
              <div className="grid grid-cols-2 gap-1 p-1 rounded-xl surface-muted-strong">
                <button
                  type="button"
                  onClick={() => setMode('signup')}
                  className={`py-2 text-xs font-semibold rounded-lg transition-colors cursor-pointer ${
                    mode === 'signup'
                      ? 'glass text-strong shadow-soft'
                      : 'text-muted hover:text-strong'
                  }`}
                >
                  {isVi ? 'Tạo tài khoản mới' : 'Create Account'}
                </button>
                <button
                  type="button"
                  onClick={() => setMode('signin')}
                  className={`py-2 text-xs font-semibold rounded-lg transition-colors cursor-pointer ${
                    mode === 'signin'
                      ? 'glass text-strong shadow-soft'
                      : 'text-muted hover:text-strong'
                  }`}
                >
                  {isVi ? 'Đăng nhập' : 'Sign In'}
                </button>
              </div>

              {error && (
                <div className="rounded-xl border border-rose-200 dark:border-rose-900/60 bg-rose-50 dark:bg-rose-950/40 px-3.5 py-2.5 text-xs text-rose-800 dark:text-rose-200 flex items-start gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
                  <span>{error}</span>
                </div>
              )}

              {notice && (
                <div className="rounded-xl border border-emerald-200 dark:border-emerald-900/60 bg-emerald-50 dark:bg-emerald-950/40 px-3.5 py-2.5 text-xs text-emerald-800 dark:text-emerald-200 flex items-start gap-2">
                  <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
                  <span>{notice}</span>
                </div>
              )}

              {/* Google Auth Button */}
              <button
                type="button"
                disabled={busy}
                onClick={() => void onSignInGoogle()}
                className="w-full min-h-[38px] px-4 py-2.5 rounded-xl border border-hairline surface-base text-sm font-semibold text-strong hover:bg-surface transition-colors flex items-center justify-center gap-2.5 disabled:opacity-60 cursor-pointer"
              >
                {busy ? (
                  <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                ) : (
                  <span className="font-bold text-accent">G</span>
                )}
                <span>
                  {isVi ? 'Tiếp tục với tài khoản Google' : 'Continue with Google'}
                </span>
              </button>

              <div className="flex items-center gap-3 text-[11px] text-subtle">
                <div className="flex-1 h-px track-inactive" />
                <span>{isVi ? 'hoặc dùng email' : 'or with email'}</span>
                <div className="flex-1 h-px track-inactive" />
              </div>

              {/* Email Form */}
              <form onSubmit={handleSubmit} className="space-y-3.5">
                {mode === 'signup' && (
                  <label className="block space-y-1">
                    <span className="text-xs font-semibold text-muted">
                      {isVi ? 'Tên phụ huynh hoặc người học' : 'Your name'}
                    </span>
                    <div className="relative">
                      <User
                        className="w-4 h-4 text-subtle absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                        aria-hidden="true"
                      />
                      <input
                        type="text"
                        value={displayName}
                        onChange={(e) => setDisplayName(e.target.value)}
                        placeholder={isVi ? 'Ví dụ: Gia đình Minh Anh' : 'e.g. Alex Nguyen'}
                        className="w-full field-icon pr-3 field field-lg"
                      />
                    </div>
                  </label>
                )}

                <label className="block space-y-1">
                  <span className="text-xs font-semibold text-muted">
                    Email
                  </span>
                  <div className="relative">
                    <Mail
                      className="w-4 h-4 text-subtle absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                      aria-hidden="true"
                    />
                    <input
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="name@example.com"
                      className="w-full field-icon pr-3 field field-lg"
                    />
                  </div>
                </label>

                <label className="block space-y-1">
                  <span className="text-xs font-semibold text-strong">
                    {isVi ? 'Mật khẩu' : 'Password'}
                  </span>
                  <PasswordInput
                    aria-label={isVi ? 'Mật khẩu' : 'Password'}
                    required
                    minLength={6}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder={isVi ? 'Tối thiểu 6 ký tự' : 'At least 6 characters'}
                    inputSize="lg"
                    showLabel={isVi ? 'Hiện mật khẩu' : 'Show password'}
                    hideLabel={isVi ? 'Ẩn mật khẩu' : 'Hide password'}
                  />
                </label>

                <button
                  type="submit"
                  disabled={busy}
                  className="w-full min-h-[38px] mt-1 rounded-xl btn-accent text-sm font-semibold transition-colors flex items-center justify-center gap-2 disabled:opacity-60 cursor-pointer"
                >
                  {busy && (
                    <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                  )}
                  <span>
                    {mode === 'signup'
                      ? isVi
                        ? 'Tạo tài khoản & Chọn độ tuổi'
                        : 'Create account & Choose age'
                      : isVi
                        ? 'Đăng nhập'
                        : 'Sign in'}
                  </span>
                </button>
              </form>

              <p className="text-[11px] text-subtle text-center leading-relaxed pt-1 border-t border-hairline">
                {legalLabels.legalConsentPrefix}{' '}
                <Link
                  href="/terms"
                  onClick={onClose}
                  className="text-muted underline underline-offset-2 hover:text-accent transition-colors"
                >
                  {legalLabels.termsOfService}
                </Link>{' '}
                {legalLabels.legalConsentAnd}{' '}
                <Link
                  href="/privacy"
                  onClick={onClose}
                  className="text-muted underline underline-offset-2 hover:text-accent transition-colors"
                >
                  {legalLabels.privacyPolicy}
                </Link>
                {legalLabels.legalConsentSuffix ? ` ${legalLabels.legalConsentSuffix}` : ''}
              </p>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
