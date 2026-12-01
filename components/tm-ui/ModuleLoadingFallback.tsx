'use client';

interface ModuleLoadingFallbackProps {
  variant?: 'workspace' | 'panel' | 'card' | 'inline';
  label?: string;
}

/**
 * Lightweight flat-glass loading skeleton used by `next/dynamic` boundaries
 * so heavy feature views and modals load cleanly without layout jumps.
 */
export function ModuleLoadingFallback({
  variant = 'panel',
  label,
}: ModuleLoadingFallbackProps) {
  if (variant === 'inline') {
    return (
      <div
        role="status"
        aria-live="polite"
        className="surface-card rounded-xl p-4 animate-pulse space-y-2.5"
      >
        <div className="h-3.5 w-36 rounded surface-muted-strong" />
        <div className="h-8 w-full rounded-lg surface-muted" />
        {label && <span className="sr-only">{label}</span>}
      </div>
    );
  }

  if (variant === 'card') {
    return (
      <div
        role="status"
        aria-live="polite"
        className="surface-card rounded-2xl p-5 animate-pulse space-y-3"
      >
        <div className="flex items-center justify-between gap-3">
          <div className="h-4 w-44 rounded surface-muted-strong" />
          <div className="h-6 w-20 rounded-md surface-muted" />
        </div>
        <div className="h-24 w-full rounded-xl surface-muted" />
        <div className="grid grid-cols-3 gap-2.5">
          <div className="h-10 rounded-lg surface-muted" />
          <div className="h-10 rounded-lg surface-muted" />
          <div className="h-10 rounded-lg surface-muted" />
        </div>
        {label && <span className="sr-only">{label}</span>}
      </div>
    );
  }

  if (variant === 'workspace') {
    return (
      <div
        role="status"
        aria-live="polite"
        className="grid grid-cols-1 lg:grid-cols-[248px_minmax(0,1fr)] gap-6 items-start animate-pulse"
      >
        <div className="surface-card rounded-2xl p-4 space-y-3">
          <div className="h-8 w-full rounded-lg surface-muted" />
          <div className="space-y-1.5 pt-2">
            {Array.from({ length: 6 }, (_, i) => (
              <div key={i} className="h-7 w-full rounded-md surface-muted" />
            ))}
          </div>
        </div>
        <div className="space-y-4">
          <div className="space-y-2 pb-3 border-b border-hairline">
            <div className="h-5 w-48 rounded surface-muted-strong" />
            <div className="h-3.5 w-80 max-w-full rounded surface-muted" />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="surface-card rounded-2xl h-24" />
            <div className="surface-card rounded-2xl h-24" />
            <div className="surface-card rounded-2xl h-24" />
          </div>
          <div className="surface-card rounded-2xl h-56" />
        </div>
        {label && <span className="sr-only">{label}</span>}
      </div>
    );
  }

  return (
    <div
      role="status"
      aria-live="polite"
      className="surface-card rounded-2xl p-5 sm:p-6 animate-pulse space-y-4"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="space-y-2">
          <div className="h-5 w-52 rounded surface-muted-strong" />
          <div className="h-3.5 w-72 max-w-full rounded surface-muted" />
        </div>
        <div className="h-7 w-28 rounded-md surface-muted" />
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
        <div className="h-28 rounded-xl surface-muted" />
        <div className="h-28 rounded-xl surface-muted" />
        <div className="h-28 rounded-xl surface-muted hidden lg:block" />
      </div>
      <div className="h-36 rounded-xl surface-muted" />
      {label && <span className="sr-only">{label}</span>}
    </div>
  );
}

export default ModuleLoadingFallback;
