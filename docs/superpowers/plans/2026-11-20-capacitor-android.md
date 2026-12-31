# TM-Lingo — Android Packaging Guide (Capacitor) · Phase 7

> **Goal:** Package the Next.js + PWA **TM-Lingo** web app as an Android application (APK / AAB) using **Capacitor** without maintaining a second UI codebase.

## 1. Packaging Architecture
- **Single Codebase:** The learner UI, Story Reader, Parent Panel, and IndexedDB offline queue all run from the unified Next.js application.
- **Hosted WebView Mode:** `capacitor.config.ts` points `server.url` to the production HTTPS URL (`CAPACITOR_SERVER_URL` or `APP_BASE_URL`) to reuse Next.js API Route Handlers (`/api/v1/*`), Firebase Auth, and instant CMS content updates without resubmitting to Google Play for every new lesson.
- **Offline & Asset Resilience:** `lib/offlineQueue.ts` caches opened lessons/stories in IndexedDB and automatically syncs progress once connectivity returns.

## 2. Android Build Prerequisites
- Node.js 24+ (or 20+ minimum for Capacitor CLI)
- JDK 17+
- Android Studio (Android SDK Platform 34+ & Build Tools)
- Firebase Android app SHA-1 / SHA-256 fingerprints (when enabling Google Sign-In in WebView/Custom Tabs)

## 3. Initialization & APK/AAB Build Steps

```bash
# 1. Install Capacitor CLI & Android runtime (only when building mobile)
pnpm add @capacitor/core @capacitor/android
pnpm add -D @capacitor/cli

# 2. Set the production web/backend URL
export CAPACITOR_SERVER_URL="https://app.tm-lingo.app"

# 3. Add the Android platform and sync capacitor.config.ts
npx cap add android
npx cap sync android

# 4. Open the project in Android Studio to sign a release keystore and export AAB/APK
npx cap open android
```

## 4. Child-Safety & Security Configuration on Android
1. **Firebase Auth:** Add your production domain under *Firebase Console → Authentication → Settings → Authorized domains*. `capacitor.config.ts` configures `allowNavigation` for `*.firebaseapp.com` and `accounts.google.com`.
2. **Audio & TTS:** Android WebView supports HTML5 `<audio>` for AI TTS files (MP3/WAV hosted on R2/S3/object storage) with `window.speechSynthesis` fallback.
3. **Icons & Splash:** Reuse existing PWA icons at `/public/pwa-512x512.png` and `/public/pwa-maskable-512x512.png` (10–15% safe zone for Android Adaptive Icons).
4. **Least-Privilege Permissions (COPPA/GDPR-K):** Do not request `RECORD_AUDIO`, `CAMERA`, or `ACCESS_FINE_LOCATION` in `AndroidManifest.xml`; request only `INTERNET` and `POST_NOTIFICATIONS` (when parents opt in to study reminders).
