let activeOverlayLocks = 0;

/**
 * Ref-counted scroll lock for modals and slideovers.
 * Freezes the dedicated `#tm-app-scroll` container via `html[data-overlay-open='true']`
 * so background content can never scroll while an overlay is open, even on iOS/iPadOS
 * touch devices or when switching sequentially between stacked overlays.
 */
export function acquireOverlayScrollLock(): () => void {
  if (typeof document === 'undefined') return () => {};
  activeOverlayLocks += 1;
  document.documentElement.setAttribute('data-overlay-open', 'true');

  let released = false;
  return () => {
    if (released) return;
    released = true;
    activeOverlayLocks = Math.max(0, activeOverlayLocks - 1);
    if (activeOverlayLocks === 0) {
      document.documentElement.removeAttribute('data-overlay-open');
    }
  };
}
