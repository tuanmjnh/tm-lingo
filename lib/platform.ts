export interface PlatformDetectionSignals {
  userAgent: string;
  platform: string;
  maxTouchPoints: number;
  matchMediaStandalone: boolean;
  navigatorStandalone: boolean;
  androidAppReferrer?: boolean;
  isEmbedded: boolean;
}

export interface PlatformInfo {
  isIOS: boolean;
  isIPadOS: boolean;
  isAndroid: boolean;
  isMobile: boolean;
  isStandalone: boolean;
  isEmbedded: boolean;
  shouldUseRedirectAuth: boolean;
}

export const NEUTRAL_PLATFORM_INFO: PlatformInfo = {
  isIOS: false,
  isIPadOS: false,
  isAndroid: false,
  isMobile: false,
  isStandalone: false,
  isEmbedded: false,
  shouldUseRedirectAuth: false,
};

/**
 * Pure platform detector used both at runtime and in unit tests.
 * Correctly identifies iPhone/iPod/iPad, iPadOS desktop-class Safari
 * (MacIntel + maxTouchPoints > 1), Android, standalone PWA, and embedded iframes.
 */
export function detectPlatformFromSignals(
  signals: PlatformDetectionSignals
): PlatformInfo {
  const ua = signals.userAgent || '';
  const platform = signals.platform || '';
  const maxTouchPoints = Number.isFinite(signals.maxTouchPoints)
    ? signals.maxTouchPoints
    : 0;

  const isIPadOS =
    (/Macintosh|MacIntel/i.test(platform) || /Macintosh/i.test(ua)) &&
    maxTouchPoints > 1;
  const isIOS = /iPhone|iPad|iPod/i.test(ua) || isIPadOS;
  const isAndroid = /Android/i.test(ua);
  const isMobile =
    isIOS ||
    isAndroid ||
    /Mobi|Mobile|Tablet|Silk|Kindle|Opera Mini|IEMobile/i.test(ua);
  const isStandalone = Boolean(
    signals.matchMediaStandalone ||
      signals.navigatorStandalone ||
      signals.androidAppReferrer
  );
  const isEmbedded = Boolean(signals.isEmbedded);

  // Mobile browsers and installed PWAs reliably break OAuth popups (especially iOS Safari/PWA)
  const shouldUseRedirectAuth = isIOS || isAndroid || isMobile || isStandalone;

  return {
    isIOS,
    isIPadOS,
    isAndroid,
    isMobile,
    isStandalone,
    isEmbedded,
    shouldUseRedirectAuth,
  };
}

/**
 * SSR-safe runtime platform detector. Never touches window/navigator during SSR.
 */
export function getPlatformInfo(): PlatformInfo {
  if (typeof window === 'undefined' || typeof navigator === 'undefined') {
    return NEUTRAL_PLATFORM_INFO;
  }

  let matchMediaStandalone = false;
  try {
    matchMediaStandalone =
      typeof window.matchMedia === 'function' &&
      (window.matchMedia('(display-mode: standalone)').matches ||
        window.matchMedia('(display-mode: fullscreen)').matches);
  } catch {
    matchMediaStandalone = false;
  }

  const nav = navigator as Navigator & { standalone?: boolean };
  const navigatorStandalone = Boolean(nav.standalone);

  let isEmbedded = false;
  try {
    isEmbedded = window.self !== window.top;
  } catch {
    // Cross-origin frame access throws SecurityError -> definitely embedded
    isEmbedded = true;
  }

  const androidAppReferrer =
    typeof document !== 'undefined' &&
    typeof document.referrer === 'string' &&
    document.referrer.includes('android-app://');

  return detectPlatformFromSignals({
    userAgent: navigator.userAgent || '',
    platform: navigator.platform || '',
    maxTouchPoints: navigator.maxTouchPoints || 0,
    matchMediaStandalone,
    navigatorStandalone,
    androidAppReferrer,
    isEmbedded,
  });
}

/**
 * Validates and sanitizes an optional post-auth return path so open redirects
 * to external origins or protocol-relative URLs are impossible.
 */
export function sanitizeSameOriginReturnPath(
  candidate: string | null | undefined
): string {
  if (!candidate || typeof candidate !== 'string') return '/';
  const trimmed = candidate.trim();
  if (
    !trimmed.startsWith('/') ||
    trimmed.startsWith('//') ||
    trimmed.includes('://') ||
    trimmed.includes('\\')
  ) {
    return '/';
  }
  return trimmed.slice(0, 240);
}
