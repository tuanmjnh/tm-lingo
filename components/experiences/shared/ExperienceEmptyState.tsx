'use client';

import type { ReactNode } from 'react';
import { Compass } from 'lucide-react';
import { Button } from '@/components/tm-ui/Button';

interface ExperienceEmptyStateProps {
  title: string;
  description: string;
  actionLabel?: string;
  onAction?: () => void;
  secondaryActionLabel?: string;
  onSecondaryAction?: () => void;
  icon?: ReactNode;
}

export function ExperienceEmptyState({
  title,
  description,
  actionLabel,
  onAction,
  secondaryActionLabel,
  onSecondaryAction,
  icon,
}: ExperienceEmptyStateProps) {
  return (
    <div className="glass rounded-xl p-6 sm:p-8 text-center space-y-3 border border-hairline">
      <div className="inline-flex items-center justify-center w-10 h-10 rounded-lg surface-muted text-accent">
        {icon ?? <Compass className="w-5 h-5" aria-hidden="true" />}
      </div>
      <div className="space-y-1 max-w-md mx-auto">
        <h3 className="text-sm font-medium text-strong">{title}</h3>
        <p className="text-xs text-muted leading-relaxed">{description}</p>
      </div>
      {(actionLabel || secondaryActionLabel) && (
        <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
          {actionLabel && onAction && (
            <Button variant="primary" size="md" onClick={onAction}>
              {actionLabel}
            </Button>
          )}
          {secondaryActionLabel && onSecondaryAction && (
            <Button variant="secondary" size="md" onClick={onSecondaryAction}>
              {secondaryActionLabel}
            </Button>
          )}
        </div>
      )}
    </div>
  );
}
