'use client';

import {
  type ReactNode,
  useCallback,
  useEffect,
  useRef,
  useState,
} from 'react';
import { createPortal } from 'react-dom';
import {
  ArrowLeft,
  Expand,
  Gamepad2,
  Maximize2,
  Minimize2,
  Shrink,
  X,
} from 'lucide-react';
import { acquireOverlayScrollLock } from '@/lib/overlayScrollLock';

interface GameStageOverlayProps {
  title: string;
  backLabel: string;
  fullscreenEnterLabel: string;
  fullscreenExitLabel: string;
  focusStageLabel: string;
  inlineStageLabel: string;
  fullBleed?: boolean;
  onClose: () => void;
  children: ReactNode;
}

/**
 * Responsive game stage wrapper that launches mini-games in a full-viewport
 * portal arena (`100dvh`, safe-area aware, background scroll locked) so mobile,
 * tablet, and laptop devices never clip gameplay behind headers, bottom nav,
 * or outer page scrollbars. Also supports native browser Fullscreen API with
 * graceful fallback on iOS Safari.
 */
export function GameStageOverlay({
  title,
  backLabel,
  fullscreenEnterLabel,
  fullscreenExitLabel,
  focusStageLabel,
  inlineStageLabel,
  fullBleed = false,
  onClose,
  children,
}: GameStageOverlayProps) {
  const [mounted, setMounted] = useState(false);
  const [focusOverlay, setFocusOverlay] = useState(true);
  const [isNativeFullscreen, setIsNativeFullscreen] = useState(false);
  const [canNativeFullscreen, setCanNativeFullscreen] = useState(false);
  const stageRootRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    setMounted(true);
    setCanNativeFullscreen(
      typeof document !== 'undefined' &&
        Boolean(document.documentElement?.requestFullscreen)
    );
  }, []);

  // Lock background page scroll while the full-viewport focus overlay is active
  useEffect(() => {
    if (!focusOverlay) return;
    const release = acquireOverlayScrollLock();
    return () => release();
  }, [focusOverlay]);

  // Sync native browser Fullscreen state
  useEffect(() => {
    if (typeof document === 'undefined') return;
    const onFsChange = () => {
      setIsNativeFullscreen(Boolean(document.fullscreenElement));
    };
    document.addEventListener('fullscreenchange', onFsChange);
    return () => {
      document.removeEventListener('fullscreenchange', onFsChange);
    };
  }, []);

  // Exit native fullscreen cleanly if unmounting while native fullscreen is active
  useEffect(() => {
    return () => {
      if (typeof document !== 'undefined' && document.fullscreenElement) {
        document.exitFullscreen().catch(() => {});
      }
    };
  }, []);

  const handleToggleNativeFullscreen = useCallback(async () => {
    if (typeof document === 'undefined') return;
    try {
      if (document.fullscreenElement) {
        await document.exitFullscreen();
      } else {
        const target = stageRootRef.current ?? document.documentElement;
        if (target?.requestFullscreen) {
          await target.requestFullscreen();
        }
      }
    } catch {
      // iOS Safari or iframe permissions may disallow native Fullscreen API;
      // the 100dvh portal overlay already covers the full viewport cleanly.
    }
  }, []);

  const handleExitGame = useCallback(() => {
    if (typeof document !== 'undefined' && document.fullscreenElement) {
      document.exitFullscreen().catch(() => {});
    }
    onClose();
  }, [onClose]);

  useEffect(() => {
    if (!focusOverlay) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      // If native fullscreen is active, let the browser exit native fullscreen first
      if (typeof document !== 'undefined' && document.fullscreenElement) return;
      event.preventDefault();
      handleExitGame();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [focusOverlay, handleExitGame]);

  // Inline embedded mode (if user intentionally minimizes overlay back into page)
  if (!focusOverlay || !mounted) {
    return (
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <button
            type="button"
            onClick={handleExitGame}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 min-h-[34px] rounded-xl border border-hairline surface-base text-xs font-semibold text-muted hover:bg-surface cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
            <span>{backLabel}</span>
          </button>

          <div className="flex items-center gap-2">
            <p className="inline-flex items-center gap-1.5 text-xs font-semibold text-subtle">
              <Gamepad2 className="w-3.5 h-3.5 text-accent" aria-hidden="true" />
              <span className="truncate max-w-[180px] sm:max-w-none">{title}</span>
            </p>
            <button
              type="button"
              onClick={() => setFocusOverlay(true)}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 min-h-[34px] rounded-xl border border-hairline surface-base text-xs font-semibold text-strong hover:border-accent hover:bg-accent-soft cursor-pointer"
              aria-label={focusStageLabel}
              title={focusStageLabel}
            >
              <Maximize2 className="w-3.5 h-3.5 text-accent" aria-hidden="true" />
              <span className="hidden sm:inline">{focusStageLabel}</span>
            </button>
          </div>
        </div>

        <div className={fullBleed ? 'h-[520px] flex flex-col' : ''}>{children}</div>
      </div>
    );
  }

  return createPortal(
    <div
      ref={stageRootRef}
      role="dialog"
      aria-modal="true"
      aria-label={title}
      className="fixed inset-0 z-[70] h-[100dvh] w-screen flex flex-col overflow-hidden bg-[var(--app-bg)] text-strong"
      style={{
        paddingTop: 'env(safe-area-inset-top)',
        paddingBottom: 'env(safe-area-inset-bottom)',
        paddingLeft: 'env(safe-area-inset-left)',
        paddingRight: 'env(safe-area-inset-right)',
      }}
    >
      {/* Compact fixed top HUD bar */}
      <header className="h-12 sm:h-13 shrink-0 px-3 sm:px-5 border-b border-hairline glass-header flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <button
            type="button"
            onClick={handleExitGame}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 min-h-[32px] rounded-lg border border-hairline surface-base text-xs font-semibold text-muted hover:text-strong hover:bg-surface cursor-pointer shrink-0"
          >
            <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
            <span className="hidden sm:inline">{backLabel}</span>
          </button>
          <div className="inline-flex items-center gap-1.5 min-w-0">
            <Gamepad2
              className="w-4 h-4 text-accent shrink-0"
              aria-hidden="true"
            />
            <h2 className="text-xs sm:text-sm font-bold text-strong truncate">
              {title}
            </h2>
          </div>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          {canNativeFullscreen && (
            <button
              type="button"
              onClick={handleToggleNativeFullscreen}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 min-h-[32px] rounded-lg border border-hairline surface-base text-xs font-semibold text-muted hover:text-strong hover:bg-surface cursor-pointer"
              title={
                isNativeFullscreen ? fullscreenExitLabel : fullscreenEnterLabel
              }
              aria-label={
                isNativeFullscreen ? fullscreenExitLabel : fullscreenEnterLabel
              }
            >
              {isNativeFullscreen ? (
                <Shrink className="w-3.5 h-3.5 text-accent" aria-hidden="true" />
              ) : (
                <Expand className="w-3.5 h-3.5 text-accent" aria-hidden="true" />
              )}
              <span className="hidden md:inline">
                {isNativeFullscreen ? fullscreenExitLabel : fullscreenEnterLabel}
              </span>
            </button>
          )}

          {!isNativeFullscreen && (
            <button
              type="button"
              onClick={() => setFocusOverlay(false)}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 min-h-[32px] rounded-lg border border-hairline surface-base text-xs font-semibold text-muted hover:text-strong hover:bg-surface cursor-pointer"
              title={inlineStageLabel}
              aria-label={inlineStageLabel}
            >
              <Minimize2 className="w-3.5 h-3.5" aria-hidden="true" />
              <span className="hidden lg:inline">{inlineStageLabel}</span>
            </button>
          )}

          <button
            type="button"
            onClick={handleExitGame}
            className="inline-flex items-center justify-center w-8 h-8 rounded-lg border border-hairline surface-base text-muted hover:text-strong hover:bg-surface cursor-pointer"
            aria-label={backLabel}
            title={backLabel}
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>
      </header>

      {/* Playable stage body — zero-scroll full-bleed for arcade/3D, safe-scroll centered for puzzle games */}
      {fullBleed ? (
        <main className="flex-1 min-h-0 flex flex-col overflow-hidden p-2.5 sm:p-4">
          <div className="flex-1 min-h-0 w-full max-w-5xl mx-auto flex flex-col">
            {children}
          </div>
        </main>
      ) : (
        <main className="flex-1 min-h-0 overflow-y-auto overscroll-contain px-3 sm:px-6 py-3 sm:py-5">
          <div className="w-full max-w-4xl mx-auto pb-4">{children}</div>
        </main>
      )}
    </div>,
    document.body
  );
}
