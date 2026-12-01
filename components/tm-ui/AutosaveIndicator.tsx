'use client';

import { AlertCircle, Check, Clock, Loader2 } from 'lucide-react';
import type { AutosaveStatus } from '@/hooks/useCmsAutosave';

interface AutosaveIndicatorProps {
  status: AutosaveStatus;
  lastSavedAt: Date | null;
  error?: string | null;
  isVi: boolean;
}

function formatTime(date: Date, isVi: boolean): string {
  return date.toLocaleTimeString(isVi ? 'vi-VN' : 'en-US', {
    hour: '2-digit',
    minute: '2-digit',
  });
}

/** Autosave state badge for CMS editors (idle renders nothing). */
export function AutosaveIndicator({
  status,
  lastSavedAt,
  error,
  isVi,
}: AutosaveIndicatorProps) {
  if (status === 'idle') return null;

  const base = 'inline-flex items-center gap-1.5 text-[11px] font-semibold whitespace-nowrap';

  if (status === 'saving') {
    return (
      <span role="status" aria-live="polite" className={`${base} text-muted`}>
        <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
        {isVi ? 'Đang lưu…' : 'Saving…'}
      </span>
    );
  }

  if (status === 'dirty') {
    return (
      <span
        role="status"
        aria-live="polite"
        title={isVi ? 'Tự động lưu sau khi bạn ngừng gõ' : 'Autosaves once you stop typing'}
        className={`${base} text-muted`}
      >
        <Clock className="w-3.5 h-3.5" aria-hidden="true" />
        {isVi ? 'Chờ lưu…' : 'Unsaved changes'}
      </span>
    );
  }

  if (status === 'error') {
    return (
      <span
        role="alert"
        title={error ?? undefined}
        className={`${base} text-danger`}
      >
        <AlertCircle className="w-3.5 h-3.5" aria-hidden="true" />
        {isVi ? 'Lỗi tự động lưu' : 'Autosave failed'}
      </span>
    );
  }

  return (
    <span role="status" aria-live="polite" className={`${base} text-success`}>
      <Check className="w-3.5 h-3.5" aria-hidden="true" />
      {lastSavedAt
        ? isVi
          ? `Đã lưu lúc ${formatTime(lastSavedAt, true)}`
          : `Saved at ${formatTime(lastSavedAt, false)}`
        : isVi
          ? 'Đã lưu'
          : 'Saved'}
    </span>
  );
}
