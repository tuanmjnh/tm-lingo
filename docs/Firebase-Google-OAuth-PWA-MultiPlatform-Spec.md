# Technical Specification: Firebase Google OAuth & Multi-Platform PWA

> **Implementation Reference:** TM-Lingo implements this architecture via **Firebase Auth + same-origin reverse proxy `/__/auth/*`** combined with multi-platform PWA optimization. For live production setup steps across Cloudflare Workers, Vercel, Netlify, and Firebase Hosting, see [`Google-OAuth-PWA-MultiPlatform-Setup.md`](./Google-OAuth-PWA-MultiPlatform-Setup.md).

---

## Part 1: Multi-Platform HTML Meta Tags

Include the following metadata in the root HTML/layout (`app/layout.tsx` or `index.html`) so the PWA renders edge-to-edge with proper icons and iOS notch/Dynamic Island support:

```html
<!-- 1. Viewport optimized for PWAs & iOS Notch / Dynamic Island -->
<meta
  name="viewport"
  content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no, viewport-fit=cover"
/>

<!-- 2. Web App Manifest (Android, Desktop & iOS 16.4+) -->
<link rel="manifest" href="/manifest.json" />
<meta name="theme-color" content="#ffffff" media="(prefers-color-scheme: light)" />
<meta name="theme-color" content="#0f172a" media="(prefers-color-scheme: dark)" />

<!-- 3. Apple iOS / iPadOS PWA Meta Tags (required because WebKit does not read all manifest fields) -->
<meta name="apple-mobile-web-app-capable" content="yes" />
<meta name="mobile-web-app-capable" content="yes" />
<meta name="apple-mobile-web-app-status-bar-style" content="black-translucent" />
<meta name="apple-mobile-web-app-title" content="[APP_NAME]" />

<!-- 4. iOS Icons (use a solid background, NOT transparency) -->
<link rel="apple-touch-icon" href="/icons/apple-touch-icon-180x180.png" />
<link rel="apple-touch-icon" sizes="152x152" href="/icons/apple-touch-icon-152x152.png" />
<link rel="apple-touch-icon" sizes="167x167" href="/icons/apple-touch-icon-167x167.png" />
<link rel="apple-touch-icon" sizes="180x180" href="/icons/apple-touch-icon-180x180.png" />

<!-- 5. Desktop Favicons -->
<link rel="icon" type="image/png" sizes="32x32" href="/icons/favicon-32x32.png" />
<link rel="icon" type="image/png" sizes="16x16" href="/icons/favicon-16x16.png" />
```

---

## Part 2: Standard `manifest.json` Configuration

Ensure `public/manifest.json` locks `scope` to `"/"` so iOS does not kick OAuth redirects out to external Safari:

```json
{
  "name": "[Full App Name]",
  "short_name": "[Short Name]",
  "description": "[Brief app description]",
  "start_url": "/?source=pwa",
  "scope": "/",
  "display": "standalone",
  "orientation": "portrait",
  "background_color": "#ffffff",
  "theme_color": "#ffffff",
  "icons": [
    {
      "src": "/icons/icon-192x192.png",
      "sizes": "192x192",
      "type": "image/png",
      "purpose": "any"
    },
    {
      "src": "/icons/icon-512x512.png",
      "sizes": "512x512",
      "type": "image/png",
      "purpose": "any"
    },
    {
      "src": "/icons/icon-maskable-512x512.png",
      "sizes": "512x512",
      "type": "image/png",
      "purpose": "maskable"
    }
  ]
}
```

### Icon Checklist
1. Ensure all referenced icon files exist under `public/icons/` (or matching paths) to prevent 404 responses.
2. `apple-touch-icon-180x180.png` must use a **solid background** (no transparency).

---

## Part 3: CSS Safe Areas & Native-Like PWA Styling

Add safe-area utilities in global styles so fixed headers and bottom navigation never collide with notches, Dynamic Island, or the Home Indicator:

```css
:root {
  --sat: env(safe-area-inset-top, 0px);
  --sar: env(safe-area-inset-right, 0px);
  --sab: env(safe-area-inset-bottom, 0px);
  --sal: env(safe-area-inset-left, 0px);
}

/* Disable rubber-band overscroll bounce */
html, body {
  overscroll-behavior-y: none;
  -webkit-tap-highlight-color: transparent;
}

/* Top fixed/sticky header */
.pwa-header {
  padding-top: max(12px, env(safe-area-inset-top));
}

/* Bottom navigation bar */
.pwa-bottom-nav {
  padding-bottom: max(12px, env(safe-area-inset-bottom));
}
```

---

## Part 4: Firebase Google Auth Bypassing iOS Safari ITP

### 1. Core Principles
- **Desktop browsers:** Use `signInWithPopup` for a smooth no-reload sign-in experience.
- **iOS / iPadOS / Android / Standalone PWAs:** Use `signInWithRedirect` + `getRedirectResult` (WebKit blocks popups inside standalone PWAs and Google blocks iframes/popovers).
- **Handling Safari iOS 16.1+ ITP:** Safari blocks third-party storage/cookies from `<project-id>.firebaseapp.com`. Always configure a same-origin reverse proxy for `/__/auth/*` (and `/__/firebase/*`) and resolve Firebase `authDomain` to the active app host on trusted first-party domains.

### 2. Reverse Proxy Setup

- **Vercel (`vercel.json`):**
  ```json
  {
    "rewrites": [
      {
        "source": "/__/auth/:path*",
        "destination": "https://[FIREBASE_PROJECT_ID].firebaseapp.com/__/auth/:path*"
      }
    ]
  }
  ```
  *(Place `/__/auth/:path*` **above** any SPA catch-all rewrite.)*

- **Next.js (`next.config.mjs`):**
  ```javascript
  async rewrites() {
    return [
      {
        source: '/__/auth/:path*',
        destination: 'https://[FIREBASE_PROJECT_ID].firebaseapp.com/__/auth/:path*',
      },
      {
        source: '/__/firebase/:path*',
        destination: 'https://[FIREBASE_PROJECT_ID].firebaseapp.com/__/firebase/:path*',
      },
    ];
  }
  ```

### 3. Dynamic `authDomain` in `firebase.ts`

```typescript
import { initializeApp, getApps, getApp } from 'firebase/app';
import { getAuth } from 'firebase/auth';

const defaultAuthDomain = process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN;

// On trusted production custom domains, point authDomain to the current host
// to leverage the same-origin /__/auth/* reverse proxy and avoid iOS Safari ITP blocks.
const resolvedAuthDomain =
  typeof window !== 'undefined' && window.location.hostname !== 'localhost'
    ? window.location.host
    : defaultAuthDomain;

const firebaseConfig = {
  apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY,
  authDomain: resolvedAuthDomain,
  projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
  storageBucket: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
  appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID,
};

const app = !getApps().length ? initializeApp(firebaseConfig) : getApp();
export const auth = getAuth(app);
```

### 4. Platform Detection Utility (`lib/platform.ts`)

```typescript
export interface PlatformInfo {
  isIOS: boolean;
  isAndroid: boolean;
  isMobile: boolean;
  isStandalone: boolean;
  shouldUseRedirectAuth: boolean;
}

export function getPlatformInfo(): PlatformInfo {
  if (typeof window === 'undefined') {
    return {
      isIOS: false,
      isAndroid: false,
      isMobile: false,
      isStandalone: false,
      shouldUseRedirectAuth: false,
    };
  }

  const ua = window.navigator.userAgent || '';

  // Detect iOS (including iPadOS 13+ reporting MacIntel with touch points)
  const isIOS =
    /iPad|iPhone|iPod/.test(ua) ||
    (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);

  const isAndroid = /Android/i.test(ua);
  const isMobile = isIOS || isAndroid || /Mobi|Android/i.test(ua);

  // Detect installed Home Screen / standalone PWA mode
  const isStandalone =
    window.matchMedia('(display-mode: standalone)').matches ||
    (window.navigator as { standalone?: boolean }).standalone === true ||
    document.referrer.includes('android-app://');

  const shouldUseRedirectAuth = isIOS || isStandalone || isMobile;

  return {
    isIOS,
    isAndroid,
    isMobile,
    isStandalone,
    shouldUseRedirectAuth,
  };
}
```

### 5. Adaptive Sign-In & Redirect Result Handling (`lib/firebaseAuth.ts`)

```typescript
import {
  GoogleAuthProvider,
  signInWithPopup,
  signInWithRedirect,
  getRedirectResult,
  User,
} from 'firebase/auth';
import { auth } from './firebase';
import { getPlatformInfo } from './platform';

const provider = new GoogleAuthProvider();
provider.setCustomParameters({ prompt: 'select_account' });

/**
 * Triggers Google Sign-In:
 * - Redirect flow on iOS, mobile browsers, and standalone PWAs.
 * - Popup flow on desktop browsers.
 */
export async function loginWithGoogle(): Promise<User | null> {
  const { shouldUseRedirectAuth } = getPlatformInfo();

  if (shouldUseRedirectAuth) {
    sessionStorage.setItem('google_auth_redirecting', 'true');
    await signInWithRedirect(auth, provider);
    return null;
  }
  const result = await signInWithPopup(auth, provider);
  return result.user;
}

/**
 * Must be called once on app startup (inside a root useEffect)
 * to finalize user state after returning from Google OAuth redirect.
 */
export async function handleGoogleRedirectResult(): Promise<User | null> {
  try {
    const result = await getRedirectResult(auth);
    sessionStorage.removeItem('google_auth_redirecting');
    return result?.user || null;
  } catch (error) {
    sessionStorage.removeItem('google_auth_redirecting');
    console.error('[Firebase Auth] Failed to handle Google redirect result:', error);
    throw error;
  }
}

export function isRedirectingAuth(): boolean {
  if (typeof window === 'undefined') return false;
  return sessionStorage.getItem('google_auth_redirecting') === 'true';
}
```

---

## Part 5: Service Worker & OS-Aware PWA Install Prompt

### 1. Service Worker Rule (`public/push-sw.js`)
- **NEVER** cache `/__/auth/*`, `/__/firebase/*`, `/api/v1/auth/*`, or `accounts.google.com`. Always bypass them as `NetworkOnly` to avoid corrupting OAuth state.

### 2. Platform-Specific Install UI
- **Android / Desktop:** Listen for `beforeinstallprompt` and surface an **Install App** button.
- **iOS (Safari / Chrome on iOS):** When `isIOS && !isStandalone`, show a 2-step guide:
  1. Tap the **Share** icon in the browser toolbar.
  2. Choose **Add to Home Screen**.

---

## Part 6: Required Console Configuration

1. **Firebase Console:** Go to **Authentication → Settings → Authorized domains** and add your production domain (e.g., `app.yourdomain.com`).
2. **Google Cloud Console:** Go to **APIs & Services → Credentials → OAuth 2.0 Client IDs (Web client)** and add `https://app.yourdomain.com/__/auth/handler` under **Authorized redirect URIs**.
