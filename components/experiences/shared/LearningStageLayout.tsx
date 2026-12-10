'use client';

import { useEffect, type ReactNode } from 'react';

interface LearningStageLayoutProps {
  header: ReactNode;
  children: ReactNode;
  footer?: ReactNode;
  focusMode?: boolean;
  compact?: boolean;
  className?: string;
  onPrevShortcut?: () => void;
  onNextShortcut?: () => void;
  enableKeyboardNav?: boolean;
}

/**
 * Shared 3-row learning stage layout (Header | Scrollable Canvas | Action Footer).
 * Adapts to 100dvh in Focus Mode and bounded viewport height in embedded mode so
 * standard activities keep controls reachable without forcing full-page scroll.
 */
export function LearningStageLayout({
  header,
  children,
  footer,
  focusMode = false,
  compact = false,
  className = '',
  onPrevShortcut,
  onNextShortcut,
  enableKeyboardNav = false,
}: LearningStageLayoutProps) {
  useEffect(() => {
    if (!enableKeyboardNav) return;
    const onKeyDown = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable)
      ) {
        return;
      }
      if (event.altKey && event.key === 'ArrowRight' && onNextShortcut) {
        event.preventDefault();
        onNextShortcut();
      } else if (event.altKey && event.key === 'ArrowLeft' && onPrevShortcut) {
        event.preventDefault();
        onPrevShortcut();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [enableKeyboardNav, onPrevShortcut, onNextShortcut]);

  return (
    <section
      className={`learning-stage ${
        focusMode ? 'learning-stage--fullscreen' : ''
      } w-full max-w-full min-w-0 rounded-2xl border border-hairline glass overflow-hidden ${className}`}
    >
      <div
        className={`learning-stage__header min-w-0 max-w-full border-b border-hairline ${
          compact ? 'px-3.5 py-2.5 sm:px-5 sm:py-3' : 'px-3.5 py-3 sm:px-6 sm:py-4'
        }`}
      >
        {header}
      </div>

      <div
        className={`learning-stage__canvas tm-scroll-pane min-w-0 max-w-full ${
          compact ? 'p-3.5 sm:p-5 space-y-4' : 'p-3.5 sm:p-6 lg:p-7 space-y-4 sm:space-y-5'
        }`}
      >
        {children}
      </div>

      {footer && (
        <div
          className={`learning-stage__footer min-w-0 max-w-full border-t border-hairline ${
            compact ? 'px-3.5 py-2.5 sm:px-5 sm:py-3' : 'px-3.5 py-3 sm:px-6 sm:py-3.5'
          }`}
        >
          {footer}
        </div>
      )}
    </section>
  );
}
