'use client';

import { useEffect, useId, useRef, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion } from 'motion/react';
import { X } from 'lucide-react';
import { acquireOverlayScrollLock } from '@/lib/overlayScrollLock';

type SlideOverWidth = 'sm' | 'md' | 'lg';

interface SlideOverProps {
  open: boolean;
  onClose: () => void;
  title: string;
  description?: string;
  closeLabel?: string;
  width?: SlideOverWidth;
  children: ReactNode;
  footer?: ReactNode;
}

const WIDTH_CLASS: Record<SlideOverWidth, string> = {
  sm: 'max-w-sm',
  md: 'max-w-md',
  lg: 'max-w-2xl',
};

/**
 * Portal-based slideover: Esc + backdrop close, ref-counted shell scroll lock,
 * focusable dialog semantics. Reusable for any admin create/edit surface.
 */
export function SlideOver({
  open,
  onClose,
  title,
  description,
  closeLabel = 'Close',
  width = 'md',
  children,
  footer,
}: SlideOverProps) {
  const [mounted, setMounted] = useState(false);
  const titleId = useId();
  const descriptionId = useId();
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  useEffect(() => setMounted(true), []);

  useEffect(() => {
    if (!open) return;
    const releaseScrollLock = acquireOverlayScrollLock();
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onCloseRef.current();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      releaseScrollLock();
    };
  }, [open]);

  if (!mounted) return null;

  return createPortal(
    <AnimatePresence>
      {open && (
        <div
          className="fixed inset-0 z-[70] flex justify-end overflow-hidden"
          role="dialog"
          aria-modal="true"
          aria-labelledby={titleId}
          aria-describedby={description ? descriptionId : undefined}
        >
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.16 }}
            onClick={onClose}
            className="fixed inset-0 scrim backdrop-blur-[2px] touch-none"
          />

          <motion.aside
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
            className={`relative z-10 w-full ${WIDTH_CLASS[width]} h-full max-h-full glass-strong border-l border-hairline shadow-overlay flex flex-col overflow-hidden`}
          >
            <div className="px-5 sm:px-6 py-4 sm:py-5 border-b border-hairline flex items-start justify-between gap-3 shrink-0">
              <div className="space-y-1 min-w-0">
                <h2 id={titleId} className="font-display text-lg font-bold text-strong">
                  {title}
                </h2>
                {description && (
                  <p id={descriptionId} className="text-xs text-muted leading-relaxed">
                    {description}
                  </p>
                )}
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label={closeLabel}
                className="inline-flex items-center justify-center w-8 h-8 rounded-lg text-subtle hover:bg-surface-strong hover:text-strong transition-colors cursor-pointer shrink-0"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>

            <div className="tm-scroll-pane flex-1 min-h-0 overflow-y-auto overscroll-y-contain touch-pan-y px-5 sm:px-6 py-5 sm:py-6">
              {children}
            </div>

            {footer && (
              <div className="shrink-0 px-5 sm:px-6 pt-4 pb-[calc(1rem+env(safe-area-inset-bottom))] border-t border-hairline surface-muted flex flex-wrap items-center justify-end gap-2">
                {footer}
              </div>
            )}
          </motion.aside>
        </div>
      )}
    </AnimatePresence>,
    document.body
  );
}
