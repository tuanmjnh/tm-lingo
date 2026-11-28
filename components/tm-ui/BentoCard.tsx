import type { ReactNode } from 'react';

/**
 * Bento grid: 12 columns on desktop, 2 on mobile (see .bento-grid in globals.css).
 * Children pick a span with .bento-span-* utilities.
 */
export function BentoGrid({
  children,
  className = '',
}: {
  children: ReactNode;
  className?: string;
}) {
  return <div className={`bento-grid ${className}`}>{children}</div>;
}

export interface BentoCardProps {
  title?: string;
  description?: string;
  actions?: ReactNode;
  children?: ReactNode;
  className?: string;
  interactive?: boolean;
}

/**
 * Bento tile on the shared flat-glass surface: hairline border, top sheen,
 * p-4 sm:p-5 padding. Layout utilities go through className on the wrapper.
 */
export function BentoCard({
  title,
  description,
  actions,
  children,
  className = '',
  interactive = false,
}: BentoCardProps) {
  const hasHeader = Boolean(title || description || actions);

  return (
    <section
      className={`glass rounded-2xl p-4 sm:p-5 ${
        interactive
          ? 'transition-colors hover:border-[var(--hairline-strong)]'
          : ''
      } ${className}`}
    >
      {hasHeader && (
        <header className="flex items-start justify-between gap-3">
          <div className="min-w-0 space-y-0.5">
            {title && (
              <h3 className="truncate text-xs font-medium text-[var(--app-fg)]">
                {title}
              </h3>
            )}
            {description && (
              <p className="text-xs leading-relaxed text-[color-mix(in_oklab,var(--app-fg)_62%,transparent)]">
                {description}
              </p>
            )}
          </div>
          {actions && <div className="flex shrink-0 items-center gap-1.5">{actions}</div>}
        </header>
      )}
      {children && <div className={hasHeader ? 'mt-3' : ''}>{children}</div>}
    </section>
  );
}

export default BentoCard;
