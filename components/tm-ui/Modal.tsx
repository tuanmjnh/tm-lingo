'use client';

import { useEffect, useId, useRef, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion } from 'motion/react';
import { X } from 'lucide-react';
import { acquireOverlayScrollLock } from '@/lib/overlayScrollLock';

interface ModalProps {
  open: boolean;
  title: string;
  description?: string;
  closeLabel?: string;
  /** Max-width utility class for the panel (default max-w-lg). */
  sizeClassName?: string;
  /** Sticky action row at the bottom of the panel. */
  footer?: ReactNode;
  /** Blocks Esc/backdrop closing while a request is in flight. */
  busy?: boolean;
  onClose: () => void;
  children?: ReactNode;
}

/** Portal modal dialog; Esc/backdrop close unless a request is in flight. */
export function Modal({
  open,
  title,
  description,
  closeLabel = 'Close',
  sizeClassName = 'max-w-lg',
  footer,
  busy = false,
  onClose,
  children,
}: ModalProps) {
  const [mounted, setMounted] = useState(false);
  const titleId = useId();

  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;
  const busyRef = useRef(busy);
  busyRef.current = busy;

  useEffect(() => setMounted(true), []);

  useEffect(() => {
    if (!open) return;
    const releaseScrollLock = acquireOverlayScrollLock();
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !busyRef.current) onCloseRef.current();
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
          className="fixed inset-0 z-[70] flex items-center justify-center p-3 sm:p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby={titleId}
        >
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.14 }}
            onClick={() => {
              if (!busy) onClose();
            }}
            className="fixed inset-0 scrim backdrop-blur-[2px]"
          />
          <motion.div
            initial={{ opacity: 0, y: 8, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 8, scale: 0.98 }}
            transition={{ duration: 0.16 }}
            className={`relative z-10 w-full ${sizeClassName} surface-base rounded-2xl border border-hairline shadow-overlay flex flex-col max-h-[85dvh]`}
          >
            <div className="flex items-start justify-between gap-3 p-5 pb-3">
              <div className="space-y-1 min-w-0">
                <h2 id={titleId} className="text-base font-bold text-strong">
                  {title}
                </h2>
                {description && (
                  <p className="text-xs text-muted leading-relaxed">{description}</p>
                )}
              </div>
              <button
                type="button"
                onClick={onClose}
                disabled={busy}
                aria-label={closeLabel}
                className="p-1.5 rounded-lg text-subtle hover:bg-surface-strong cursor-pointer disabled:opacity-50"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>

            <div className="tm-scroll-pane px-5 pb-4 overflow-y-auto overscroll-y-contain touch-pan-y min-h-0">{children}</div>

            {footer && (
              <div className="flex flex-wrap items-center justify-end gap-2 border-t border-hairline px-5 py-3">
                {footer}
              </div>
            )}
          </motion.div>
        </div>
      )}
    </AnimatePresence>,
    document.body
  );
}

export default Modal;
