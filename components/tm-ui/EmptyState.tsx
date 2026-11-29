'use client';

import type { ReactNode } from 'react';

interface EmptyStateProps {
  title: string;
  description?: string;
  icon?: ReactNode;
  action?: ReactNode;
}

/** Shared empty state for admin/CMS lists. */
export function EmptyState({ title, description, icon, action }: EmptyStateProps) {
  return (
    <div className="rounded-xl border border-dashed border-hairline p-6 text-center space-y-2">
      {icon && (
        <div className="mx-auto w-10 h-10 rounded-xl surface-muted-strong text-subtle flex items-center justify-center">
          {icon}
        </div>
      )}
      <p className="text-sm font-semibold text-strong">{title}</p>
      {description && (
        <p className="text-xs text-muted leading-relaxed max-w-md mx-auto">
          {description}
        </p>
      )}
      {action && <div className="pt-1 flex justify-center">{action}</div>}
    </div>
  );
}
