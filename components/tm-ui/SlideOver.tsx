'use client';

import { useEffect, useId, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion } from 'motion/react';
import { X } from 'lucide-react';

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
 * Portal-based slideover: Esc + backdrop close, body scroll lock, focusable
 * dialog semantics. Reusable for any admin create/edit surface.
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

  useEffect(() => setMounted(true), []);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      document.body.style.overflow = previousOverflow;
    };
  }, [open, onClose]);

  if (!mounted) return null;

  return createPortal(
    <AnimatePresence>
      {open && (
        <div
          className="fixed inset-0 z-[60] flex justify-end"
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
            className="fixed inset-0 scrim backdrop-blur-[2px]"
          />

          <motion.aside
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
            className={`relative z-10 w-full ${WIDTH_CLASS[width]} h-full glass border-l border-hairline shadow-overlay flex flex-col`}
          >
            <div className="px-6 py-5 border-b border-hairline flex items-start justify-between gap-3">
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
                className="p-2 rounded-lg text-subtle hover:bg-surface-strong hover:text-strong transition-colors cursor-pointer shrink-0"
              >
                <X className="w-5 h-5" aria-hidden="true" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto px-6 py-6">{children}</div>

            {footer && (
              <div className="px-6 py-4 border-t border-hairline surface-muted flex flex-wrap items-center justify-end gap-2">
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
