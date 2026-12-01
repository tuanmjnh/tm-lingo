'use client';

import type { ReactNode } from 'react';
import { LayoutGrid, List, Loader2 } from 'lucide-react';
import { EmptyState } from '@/components/tm-ui/EmptyState';

export type GridListViewMode = 'list' | 'grid';

interface ViewModeToggleProps {
  value: GridListViewMode;
  onChange: (mode: GridListViewMode) => void;
  labels: { grid: string; list: string };
}

/** List/grid switch for a data list toolbar (AGENTS.md §4.1). */
export function ViewModeToggle({ value, onChange, labels }: ViewModeToggleProps) {
  return (
    <div className="inline-flex items-center gap-1 p-1 rounded-xl surface-muted-strong">
      <button
        type="button"
        aria-pressed={value === 'grid'}
        aria-label={labels.grid}
        title={labels.grid}
        onClick={() => onChange('grid')}
        className={`p-1.5 rounded-lg cursor-pointer transition-colors ${
          value === 'grid'
            ? 'glass-strong text-strong shadow-soft'
            : 'text-muted hover:text-strong'
        }`}
      >
        <LayoutGrid className="w-3.5 h-3.5" aria-hidden="true" />
      </button>
      <button
        type="button"
        aria-pressed={value === 'list'}
        aria-label={labels.list}
        title={labels.list}
        onClick={() => onChange('list')}
        className={`p-1.5 rounded-lg cursor-pointer transition-colors ${
          value === 'list'
            ? 'glass-strong text-strong shadow-soft'
            : 'text-muted hover:text-strong'
        }`}
      >
        <List className="w-3.5 h-3.5" aria-hidden="true" />
      </button>
    </div>
  );
}

interface GridListProps<T> {
  items: T[];
  keyFor: (item: T) => string;
  renderItem: (item: T, index: number) => ReactNode;
  viewMode: GridListViewMode;
  loading?: boolean;
  loadingLabel?: string;
  emptyTitle: string;
  emptyDescription?: string;
  emptyIcon?: ReactNode;
  emptyAction?: ReactNode;
  totalLabel: (count: number) => string;
  className?: string;
}

/**
 * Shared data list (AGENTS.md §4.1): list/grid container, explicit loading
 * state, shared `EmptyState` and a footer with the record count.
 */
export function GridList<T>({
  items,
  keyFor,
  renderItem,
  viewMode,
  loading = false,
  loadingLabel,
  emptyTitle,
  emptyDescription,
  emptyIcon,
  emptyAction,
  totalLabel,
  className = '',
}: GridListProps<T>) {
  if (loading) {
    return (
      <div
        role="status"
        aria-live="polite"
        className="flex items-center justify-center gap-2 py-10 text-xs text-muted"
      >
        <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
        <span>{loadingLabel ?? 'Loading…'}</span>
      </div>
    );
  }

  if (items.length === 0) {
    return (
      <EmptyState
        title={emptyTitle}
        description={emptyDescription}
        icon={emptyIcon}
        action={emptyAction}
      />
    );
  }

  return (
    <div className={`space-y-3 ${className}`}>
      <ul
        className={
          viewMode === 'grid'
            ? 'grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4'
            : 'flex flex-col gap-2'
        }
      >
        {items.map((item, index) => (
          <li key={keyFor(item)} className="min-w-0">
            {renderItem(item, index)}
          </li>
        ))}
      </ul>
      <p className="text-xs text-muted tabular-nums">{totalLabel(items.length)}</p>
    </div>
  );
}
