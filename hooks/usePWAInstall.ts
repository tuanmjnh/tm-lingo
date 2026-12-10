'use client';

import { useCallback, useEffect, useState } from 'react';
import { getPlatformInfo } from '@/lib/platform';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>;
}

const DISMISS_STORAGE_KEY = 'tm_lingo_pwa_install_dismissed_v1';
const DISMISS_TTL_MS = 7 * 24 * 60 * 60 * 1000;

function readDismissed(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    const raw = window.localStorage.getItem(DISMISS_STORAGE_KEY);
    if (!raw) return false;
    const ts = Number(raw);
    if (!Number.isFinite(ts) || Date.now() - ts > DISMISS_TTL_MS) {
      window.localStorage.removeItem(DISMISS_STORAGE_KEY);
      return false;
    }
    return true;
  } catch {
    return false;
  }
}

export function usePWAInstall() {
  const [deferredPrompt, setDeferredPrompt] =
    useState<BeforeInstallPromptEvent | null>(null);
  const [isInstalled, setIsInstalled] = useState(false);
  const [isIOS, setIsIOS] = useState(false);
  const [isMacSafari, setIsMacSafari] = useState(false);
  const [isInIframe, setIsInIframe] = useState(false);
  const [dismissed, setDismissed] = useState(false);

  useEffect(() => {
    const info = getPlatformInfo();
    setIsInstalled(info.isStandalone);
    setIsInIframe(info.isEmbedded);
    setIsIOS(info.isIOS);
    setDismissed(readDismissed());

    const ua = window.navigator.userAgent.toLowerCase();
    const isSafariEngine =
      /safari/.test(ua) &&
      !/chrome|crios|crmo|fxios|edg|edgios|opr|opera|android|firefox/.test(ua);
    setIsMacSafari(!info.isIOS && isSafariEngine && /macintosh|mac os x/.test(ua));

    const handleBeforeInstallPrompt = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
    };

    const handleAppInstalled = () => {
      setIsInstalled(true);
      setDeferredPrompt(null);
    };

    window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
    window.addEventListener('appinstalled', handleAppInstalled);

    return () => {
      window.removeEventListener(
        'beforeinstallprompt',
        handleBeforeInstallPrompt
      );
      window.removeEventListener('appinstalled', handleAppInstalled);
    };
  }, []);

  const install = async () => {
    if (!deferredPrompt) return false;
    await deferredPrompt.prompt();
    const { outcome } = await deferredPrompt.userChoice;
    if (outcome === 'accepted') {
      setIsInstalled(true);
      setDeferredPrompt(null);
      return true;
    }
    return false;
  };

  const dismiss = useCallback(() => {
    setDismissed(true);
    try {
      window.localStorage.setItem(DISMISS_STORAGE_KEY, String(Date.now()));
    } catch {
      // ignore storage errors
    }
  }, []);

  return {
    isInstallable: Boolean(deferredPrompt),
    isInstalled,
    isIOS,
    isMacSafari,
    isSafari: isIOS || isMacSafari,
    isInIframe,
    dismissed,
    dismiss,
    install,
  };
}
