# Google OAuth Redirect & iOS PWA Multi-Platform Setup Guide

TM-Lingo uses adaptive Firebase Google OAuth:
- **Desktop browsers (top-level tab):** `signInWithPopup`
- **iOS Safari, iPadOS Safari, Android browsers, and installed standalone PWAs:** `signInWithRedirect`
- **Embedded iframes:** Blocked safely with an instruction to open TM-Lingo in a top-level tab.

To make `signInWithRedirect` reliable under Safari ITP and iOS Home Screen PWAs, TM-Lingo includes transparent same-origin reverse proxy route handlers at:
- `/__/auth/[...path]` → `https://<FIREBASE_PROJECT_ID>.firebaseapp.com/__/auth/...`
- `/__/firebase/[...path]` → `https://<FIREBASE_PROJECT_ID>.firebaseapp.com/__/firebase/...`

All proxied responses explicitly send `Cache-Control: private, no-store` and `public/push-sw.js` bypasses `/__/auth/*`, `/__/firebase/*`, `/api/v1/auth/*`, OAuth callback query parameters, and Google/Firebase identity hosts (`NetworkOnly`).

---

## 1. Environment Variables

Configure these variables on your deployment platform:

```env
NEXT_PUBLIC_FIREBASE_API_KEY=<web-api-key>
NEXT_PUBLIC_FIREBASE_PROJECT_ID=<firebase-project-id>
FIREBASE_PROJECT_ID=<firebase-project-id>

# Production custom domain serving /__/auth/*
NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN=app.yourdomain.com
FIREBASE_AUTH_DOMAIN=app.yourdomain.com

# Optional comma-separated allowlist for multi-domain deployments
# Only exact hostnames listed here receive first-party authDomain dynamically
FIREBASE_FIRST_PARTY_AUTH_HOSTS=app.yourdomain.com,www.yourdomain.com
```

> **Note:** Preview or staging hostnames not listed in `FIREBASE_FIRST_PARTY_AUTH_HOSTS` automatically stay on `NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN` or `<projectId>.firebaseapp.com` so preview deployments do not fail with `auth/unauthorized-domain`.

---

## 2. Platform-Specific Setup

### Cloudflare Workers (OpenNext)
1. Deploy normally with `pnpm run cf-build` / `wrangler deploy`.
2. Next.js App Router handlers `app/__/auth/[...path]/route.ts` and `app/__/firebase/[...path]/route.ts` run directly inside the Worker.
3. Ensure Cloudflare Cache Rules **do not** force-cache `/__/auth/*`, `/__/firebase/*`, or `/api/v1/auth/*` (the routes already emit `Cache-Control: private, no-store`).

### Vercel
1. Deploy normally with `next build`.
2. Both `/__/auth/[...path]` and `/__/firebase/[...path]` run automatically as dynamic Route Handlers on Vercel without extra `vercel.json` redirects.
3. Add the environment variables above in **Project Settings → Environment Variables**.

### Netlify
1. Deploy normally with the Next.js runtime (`@netlify/plugin-nextjs`).
2. Both `/__/auth/[...path]` and `/__/firebase/[...path]` execute as server route handlers automatically.
3. Ensure no custom `_redirects` rule intercepts `/__/*` before the Next.js handler.

### Firebase Hosting
1. Firebase Hosting serves `/__/auth/*` and `/__/firebase/*` **natively** on your connected custom domain at the edge before forwarding remaining routes to the app backend.
2. Simply set `NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN=<your-firebase-hosting-domain>` and `FIREBASE_FIRST_PARTY_AUTH_HOSTS=<your-firebase-hosting-domain>`.

---

## 3. Firebase Console & Google Cloud Checklist (Required for Production)

1. **Firebase Console → Authentication → Settings → Authorized domains:**
   - Add your production domain (e.g., `app.yourdomain.com`).
2. **Google Cloud Console → APIs & Services → Credentials → OAuth 2.0 Client ID (Web client):**
   - Under **Authorized JavaScript origins**, add `https://app.yourdomain.com`.
   - Under **Authorized redirect URIs**, add:
     `https://app.yourdomain.com/__/auth/handler`
3. **Verify proxy endpoint live:**
   - `GET https://app.yourdomain.com/__/auth/handler` should return HTTP `200` with `Cache-Control: private, no-store` (not a `302` to `firebaseapp.com`).

---

## 4. Physical iOS Device Verification Checklist

- [ ] **iPhone Safari:** Tap *Continue with Google* → completes redirect back to TM-Lingo signed in (no popup blocker error).
- [ ] **iPhone Standalone PWA (Add to Home Screen):** Launch from Home Screen → tap *Continue with Google* → completes authentication and persists session after app kill & reopen.
- [ ] **Safe Areas & Zoom:** Verify top notch/Dynamic Island, bottom Home Indicator, and landscape orientation without clipped controls or horizontal overflow.
- [ ] **Desktop Browser:** Verify top-level desktop Chrome/Edge/Safari continues to use `signInWithPopup` cleanly.
