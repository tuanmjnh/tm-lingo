# TM-Lingo

**TM-Lingo** is a multilingual, age-adaptive language-learning platform built with **Next.js 16 (App Router)**, **React 19**, **Tailwind CSS v4**, **MongoDB**, and **Firebase**. It combines decoupled learning content, hybrid experience modes, an illustrated multilingual Story Reader & Audiobooks library, interactive games, parent controls, and a full self-managed Admin & AI Content Studio.

> **Core design principle:** *One learning objective — multiple languages — multiple experience modes — multiple content production workflows.*

---

## Features

### Age-Adaptive Learning Experiences (Ages 3–18)
- **Preschool (Ages 3–5 · Pre-A1):** Playful, low-density touch-friendly lessons, picture choices, listen-and-select, flashcards, match pairs, gentle audio replay, sticker book, daily goal progress ring, mascot companion, and parental gate controls.
- **Primary (Ages 6–11 · A1–A2):** Structured vocabulary units, guided listening, interactive mini-games, story companions, and parent-managed learner profiles.
- **Middle School (Ages 12–14 · B1):** Communication and critical-thinking paths, independent student accounts (`accountType: 'student'`), streak & goal tracking, and optional parent observer linking via short-lived 6-character invite codes.
- **High School (Ages 15–18 · B2–C1):** Goal-oriented workflows (School English, IELTS, TOEIC, Communication, Academic English, and additional languages), study planner, dictionary lookup, pronunciation practice, writing feedback, and roleplay sessions.

### Decoupled Multilingual Architecture
- Strictly separates **BCP-47 locale dimensions**: `interfaceLocale`, `learningLocale`, `explanationLocale`, `contentLocale`, `narrationLocale`, `voiceLocale`, `sourceLocale`, and `targetLocale`.
- Dynamic **Language Registry** and **Voice Registry** backed by server configuration—no hardcoded language lists in business logic.
- **Trusted Renderer Registry**: Database content stores schema-validated JSON only—never arbitrary executable HTML or JavaScript.
- Supported **experience modes**: `guided`, `flashcards`, `listening`, `game`, `story`, `explore`, `read_aloud`, and `speaking`.
- Built-in UI localization (`lib/i18n/messages.ts`, supporting `vi` and `en`).

### Story Reader, Audiobooks & Speech
- Bilingual/multilingual story segments with captions, translation toggle, playback speed control, voice selection, and saved reading positions.
- Multi-tier **TTS & Audio** pipeline powered by `@tuanmjnh/tm-tts`, `@mintplex-labs/piper-tts-web` (on-device neural TTS), Gemini TTS, Azure Speech, and Web Speech API fallback.
- On-device browser AI support via `@tuanmjnh/tm-chrome-ai`.

### Parent & Family Safety
- Separate **consumer authentication** via **Firebase Auth** (Google OAuth + Email/Password) and owner-isolated **Cloud Firestore** data under `/parents/{parentId}`.
- **Child privacy by design**: nicknames and avatars instead of real names, no open chat, no public leaderboards for young learners, versioned parental consents, daily learning limits, reduced-motion mode, and full data export/deletion workflows.
- **Observer Links**: Independent student accounts can generate expiring 6-character invite codes (`familyInvites`) that parents atomically claim to view strictly non-PII learning summaries (`observerLinks`).
- **Parental Gate** protecting settings and destructive actions in the family area.

### Self-Managed Admin Portal & AI Content Studio
- Separate **staff authentication** powered by standalone **`@tuanmjnh/tm-auth`** + **`@tuanmjnh/tm-core`** and backed by **MongoDB** via **`@tuanmjnh/tm-mongo`**.
- **Environment-synced Root & Admin accounts**: Configure `ROOT_*` and `ADMIN_*` environment variables to auto-sync authoritative, protected staff accounts into MongoDB on startup (`staff_accounts` + `user_roles`). Additional `teacher` and `admin` accounts are managed directly in MongoDB through the Admin UI (create, edit role/display name, reset password, lock/unlock, delete).
- **Self-managed AI Providers** (`@tuanmjnh/tm-ai-client`, `ai_connections`) and **Storage Providers** (`@tuanmjnh/tm-storage`, `storage_connections`) encrypted at rest with **AES-256-GCM** (`AI_CONFIG_SECRET`), with zero plaintext secret exposure to the client.
  - Built-in storage adapters: **S3-compatible** (Cloudflare R2, AWS S3, Backblaze B2, MinIO), **Supabase Storage**, **Cloudinary**, and **UploadThing**.
- **Media Library**: Supports `image` (PNG/JPEG/WEBP/GIF, ≤10 MB), `audio` (MP3/WAV/OGG/WEBM/M4A, ≤10 MB), and `document` (PDF/DOCX/XLSX/PPTX/DOC/TXT/CSV/MD/ZIP, ≤25 MB).
- **AI Content Studio**: Quick and Advanced production pipelines generating Zod-validated drafts with provenance tracking, human/safety review, and immutable `publication_snapshots` (never auto-published).
- **Family Web Push Notifications**: W3C Web Push campaigns using VAPID keys stored in MongoDB.

### PWA, Offline Resilience & Android
- Installable **Progressive Web App (PWA)** with `public/manifest.json`, Service Worker (`public/push-sw.js`), iOS safe-area handling, and platform-aware install prompts.
- **Adaptive Firebase Google OAuth**: `signInWithPopup` on desktop browsers and `signInWithRedirect` on iOS/iPadOS/Android/standalone PWAs, backed by same-origin `/__/auth/*` and `/__/firebase/*` reverse proxies to stay compatible with Safari ITP.
- **Offline Queue** (`lib/offlineQueue.ts`) using IndexedDB to persist progress updates while offline and sync automatically on reconnect.
- **Android Packaging** ready via **Capacitor** (`capacitor.config.ts`) in hosted WebView mode using a single codebase.

---

## Tech Stack

| Layer | Technologies |
| --- | --- |
| **Framework & UI** | Next.js 16 (App Router), React 19, TypeScript 5.9, Tailwind CSS v4, Motion, Lucide React, Three.js |
| **Consumer Auth & Data** | Firebase Auth, Cloud Firestore (strict `firestore.rules`) |
| **Staff Auth & Primary DB** | `@tuanmjnh/tm-auth`, `@tuanmjnh/tm-core`, `@tuanmjnh/tm-mongo`, MongoDB, Mongoose 9 |
| **AI, Speech & Media** | `@tuanmjnh/tm-ai-client`, `@tuanmjnh/tm-chrome-ai`, `@tuanmjnh/tm-tts`, `@tuanmjnh/tm-storage`, `@google/genai`, `@mintplex-labs/piper-tts-web`, `@aws-sdk/client-s3`, UploadThing |
| **Validation & Security** | Zod 4, `jose`, salted `scrypt` + timing-safe comparison, AES-256-GCM secret vault, HttpOnly cookies, CSRF checks |
| **Notifications & Offline** | `web-push` (VAPID), IndexedDB offline queue, Service Worker |
| **Deployment** | Cloudflare Workers (`@opennextjs/cloudflare` + `wrangler`), Vercel, Netlify, Android (`capacitor.config.ts`) |
| **Runtime** | Node.js `>=24.0.0`, pnpm 11+ (single `pnpm-lock.yaml` lockfile) |

---

## Project Structure

All source files live at the repository root (no `src/` directory). The `@/*` path alias resolves to the root directory.

```text
tm-lingo/
├─ app/                     # Next.js App Router pages, layouts, globals.css & Route Handlers
│  ├─ admin/                # Admin & AI Content Studio portal
│  ├─ audiobooks/           # Audiobook library view
│  ├─ games/                # Interactive learning games
│  ├─ home/                 # Adaptive family/learner home dashboard
│  ├─ learn/                # Lesson player & curriculum discovery
│  ├─ parents/              # Parent control panel & observer dashboard
│  ├─ privacy/ & terms/     # Legal & privacy pages
│  ├─ stories/              # Multilingual Story Reader
│  └─ api/v1/               # Server-only REST API Route Handlers
├─ components/
│  ├─ tm-ui/                # Shared flat-glass UI primitives (Button, BentoCard, Modal, SlideOver, GridList, Select, ActionMenu, PasswordInput, ...)
│  ├─ shell/                # App shells (SPA & Admin)
│  ├─ experiences/renderers/# Trusted activity & lesson renderers
│  └─ <feature>/            # Domain UI (admin, games, home, lesson-player, notifications, parent, story-reader, student)
├─ hooks/                   # Shared React hooks
├─ lib/                     # Client-safe utilities, API client, Firebase/Firestore helpers, offline queue, audio, i18n
├─ server/                  # Server-only modules (never imported by client code)
│  ├─ auth/                 # firebaseAuth.ts, firebaseProxy.ts, guards.ts, staffAuth.ts
│  ├─ config/env.ts         # Environment variable parsing & runtime summary
│  ├─ db/mongo.ts           # Pooled MongoDB connection manager (@tuanmjnh/tm-mongo)
│  ├─ data/                 # Repositories & curriculum builders
│  ├─ modules/              # Domain logic (storage, etc.)
│  ├─ providers/            # aiManager.ts, storageManager.ts, providerCatalog.ts, registry.ts
│  ├─ security/             # Encryption, validation & security helpers
│  └─ services/             # Dictionary, roleplay, story source & TTS services
├─ packages/contracts/      # Shared TypeScript DTOs & RBAC permission definitions
├─ scripts/                 # Boundary checker, SVG generator & verification scripts
├─ public/                  # Static assets, manifest.json, service worker & icons
├─ docs/                    # Architecture specs, setup guides & implementation plans
├─ .github/workflows/ci.yml # GitHub Actions CI pipeline
├─ AGENTS.md                # Mandatory engineering conventions & AI agent rules
├─ security_spec.md         # Firestore security specification & adversarial tests
├─ firestore.rules          # Cloud Firestore security rules
└─ pnpm-workspace.yaml      # pnpm 11+ workspace & build allowlist config
```

---

## Getting Started

### Prerequisites
- **Node.js** `>=24.0.0`
- **pnpm** `11+` (recommended; this repository tracks a single `pnpm-lock.yaml` lockfile)
- **MongoDB** database (local or Atlas) — if omitted, the server falls back to an ephemeral in-memory mode for development (`/api/v1/health` reports `databaseMode: "in-memory"`)
- **Firebase project** with Authentication (Google Sign-In and optional Email/Password) and Cloud Firestore

### Installation

```bash
git clone https://github.com/tuanmjnh/tm-lingo.git
cd tm-lingo
pnpm install
```

### Environment Variables

Copy `.env.example` to `.env.local` and fill in the values you need:

```bash
cp .env.example .env.local
```

Key configuration groups (see [`.env.example`](.env.example) for the complete list):

| Group | Variables | Purpose |
| --- | --- | --- |
| **App & Runtime** | `APP_BASE_URL`, `CAPACITOR_SERVER_URL`, `NEXT_PUBLIC_APP_NAME`, `NEXT_PUBLIC_DEFAULT_INTERFACE_LOCALE`, `NEXT_PUBLIC_DEFAULT_LEARNING_LOCALE` | Base URLs, defaults, and Capacitor target URL |
| **Firebase (Consumer)** | `NEXT_PUBLIC_FIREBASE_*`, `FIREBASE_PROJECT_ID`, `FIREBASE_AUTH_DOMAIN`, `FIREBASE_FIRST_PARTY_AUTH_HOSTS`, `NEXT_PUBLIC_FIREBASE_USE_DEFAULT_AUTH_DOMAIN` | Parent/student auth, Firestore, and `/__/auth/*` reverse proxy |
| **UX Feature Flags** | `NEXT_PUBLIC_MIDDLE_SCHOOL_UX_ENABLED`, `NEXT_PUBLIC_HIGH_SCHOOL_UX_ENABLED` | Safe rollback toggles for Middle/High School workspaces (default `true`) |
| **MongoDB** | `MONGODB_URI`, `MONGODB_DATABASE` | Primary database for CMS, staff accounts, media metadata & notifications |
| **Secrets (Server-only)** | `AI_CONFIG_SECRET`, `AUTH_JWT_SECRET`, `SESSION_SECRET` | AES-256-GCM vault encryption & session signing (`openssl rand -base64 32`) |
| **Staff Auth (`tm-auth`)** | `AUTH_PROVIDER=tm-auth`, `NEXT_PUBLIC_AUTH_PROVIDER=tm-auth`, `ROOT_EMAIL`, `ROOT_USERNAME`, `ROOT_PASSWORD`, `ROOT_DISPLAY_NAME`, `ADMIN_EMAIL`, `ADMIN_USERNAME`, `ADMIN_PASSWORD`, `ADMIN_DISPLAY_NAME` | Standalone staff auth; `ROOT_*` and `ADMIN_*` auto-sync to MongoDB on startup and stay protected |
| **AI & Speech (Fallbacks)** | `GEMINI_API_KEY`, `GEMINI_TEXT_MODEL`, `GEMINI_IMAGE_MODEL`, `GEMINI_TTS_MODEL`, `AZURE_SPEECH_KEY`, `AZURE_SPEECH_REGION` | Optional fallbacks when `ai_connections` in MongoDB is empty |
| **Object Storage (Fallbacks)** | `OBJECT_STORAGE_*`, `SUPABASE_*`, `CLOUDINARY_*`, `B2_*`, `UPLOADTHING_TOKEN` | S3/R2 defaults and one-click Quick-Connect provider credentials |
| **Web Push (VAPID)** | `VAPID_SUBJECT`, `VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY` | W3C Web Push reminders for parent devices |

> **Never commit `.env`, `.env.local`, or `firebase-applet-config.json`.** All Firebase configuration is loaded strictly from environment variables.

### Running Locally

```bash
pnpm run dev:local   # Starts Next.js dev server at http://127.0.0.1:5001
# or
pnpm run dev         # Starts Next.js dev server at http://0.0.0.0:3000
```

Visit `/api/v1/health` to verify MongoDB connectivity, authentication mode (`iamMode: "tm-auth"`), and configured provider flags without exposing secrets.

---

## Staff Accounts (`ROOT_*` & `ADMIN_*`)

TM-Lingo manages staff accounts directly in **MongoDB** (`staff_accounts` and `user_roles`) using standalone `@tuanmjnh/tm-auth`:

1. Set `ROOT_EMAIL` / `ROOT_PASSWORD` (optional `ROOT_USERNAME`, `ROOT_DISPLAY_NAME`) and/or `ADMIN_EMAIL` / `ADMIN_PASSWORD` (optional `ADMIN_USERNAME`, `ADMIN_DISPLAY_NAME`) in your environment.
2. On startup, `syncEnvStaffAccountsToMongo()` upserts them with salted `scrypt` password hashes. `process.env` is always authoritative—environment-managed accounts are marked `ENV` in the Admin UI and cannot be deleted or demoted via API/UI.
3. If neither `ROOT_PASSWORD` nor `ADMIN_PASSWORD` is configured and no staff accounts exist yet, the Admin login screen offers a one-time atomic first-run setup.
4. Additional `teacher` and `admin` staff accounts are created and managed directly in **Admin → Staff & Audit Logs** (role updates, password reset, lock/unlock, delete). Locking an account or resetting its password immediately revokes all active sessions.

---

## Verification & Scripts

| Command | Description |
| --- | --- |
| `pnpm run dev` | Start development server on `0.0.0.0:3000` |
| `pnpm run dev:local` | Start development server on `127.0.0.1:5001` |
| `pnpm run typecheck` | Run TypeScript type checking (`tsc --noEmit`) |
| `pnpm run lint` | Run ESLint across code and `firestore.rules` |
| `pnpm run check:boundary` | Verify strict client/server import and secret boundaries |
| `pnpm run check` | Run `typecheck`, `lint`, and `check:boundary` together |
| `pnpm run build` | Build production Next.js app |
| `pnpm run start` | Run production Next.js server |
| `pnpm run cf-build` | Build for Cloudflare Workers via OpenNext |
| `pnpm run preview` | Preview Cloudflare Worker locally |
| `pnpm run deploy` | Deploy to Cloudflare Workers via Wrangler |

### Single-Lockfile Convention (`pnpm-lock.yaml`)

- **Only `pnpm-lock.yaml` is committed.** `package-lock.json`, `bun.lock`, `bun.lockb`, and `yarn.lock` are gitignored.
- Whenever `package.json` changes, synchronize `pnpm-lock.yaml` via `pnpm install` (or `pnpm install --lockfile-only`) in the same commit.
- If an external tool modifies `package.json` using npm/bun, run `pnpm install` locally and commit both `package.json` and `pnpm-lock.yaml` before pushing—CI runs `pnpm install --frozen-lockfile`.
- Do not add a fixed `"packageManager"` field to `package.json` or pnpm-specific settings to `.npmrc`; keep pnpm 11+ settings in `pnpm-workspace.yaml`.

---

## Deployment

- **Cloudflare Workers (OpenNext):** Run `pnpm run cf-build` and `pnpm run deploy`. Ensure Cloudflare Cache Rules do **not** cache `/__/auth/*`, `/__/firebase/*`, or `/api/v1/auth/*`.
- **Vercel / Netlify:** Deploy using standard `next build` (`vercel.json` and `netlify.toml` are included). Dynamic route handlers and `/__/auth/*` rewrites work out of the box.
- **Firebase Hosting / Google OAuth:** Add your production domain to *Firebase Console → Authentication → Authorized domains* and register `https://<your-domain>/__/auth/handler` in *Google Cloud Console → OAuth 2.0 Client ID → Authorized redirect URIs*. See [`docs/Google-OAuth-PWA-MultiPlatform-Setup.md`](docs/Google-OAuth-PWA-MultiPlatform-Setup.md).
- **Android (Capacitor):** Configure `CAPACITOR_SERVER_URL` and follow [`docs/superpowers/plans/2026-11-20-capacitor-android.md`](docs/superpowers/plans/2026-11-20-capacitor-android.md).

---

## Security Highlights

- **Strict Client/Server Separation:** Enforced by `scripts/check-client-boundary.mjs`. Client code never imports `@/server/*`, database drivers, or server secrets.
- **Isolated Auth Domains:** Firebase consumer tokens can never access `/api/v1/admin/*`; staff auth uses HttpOnly session cookies, CSRF validation, and RBAC permission checks (`packages/contracts/permissions.ts`).
- **Firestore Security Rules:** Owner-only private trees, atomic invite claiming for observer links, strict field allowlists, and regex-validated IDs. See [`security_spec.md`](security_spec.md).
- **Encrypted Secret Vault:** AI and storage credentials are encrypted with AES-256-GCM (`AI_CONFIG_SECRET`) and never returned in API responses.
- **Answer Key Protection:** Activity answer keys stay server-side and are evaluated via `POST /api/v1/activities/:activityId/answer`.
- **Private Responses:** Personalized responses emit `Cache-Control: private, no-store`.

---

## Documentation Index

- [`AGENTS.md`](AGENTS.md) — Mandatory repository architecture, UI design system, and coding rules
- [`security_spec.md`](security_spec.md) — Firestore security invariants and adversarial test cases
- [`docs/TM-Lingo-Architecture-v2.0.md`](docs/TM-Lingo-Architecture-v2.0.md) — Core v2.0 product and technical architecture
- [`docs/TM-Lingo-Architecture-v1.1.md`](docs/TM-Lingo-Architecture-v1.1.md) — Archived v1.1 architecture baseline
- [`docs/Google-OAuth-PWA-MultiPlatform-Setup.md`](docs/Google-OAuth-PWA-MultiPlatform-Setup.md) — Production setup guide for adaptive Google OAuth & iOS PWAs
- [`docs/Firebase-Google-OAuth-PWA-MultiPlatform-Spec.md`](docs/Firebase-Google-OAuth-PWA-MultiPlatform-Spec.md) — Technical specification for Firebase Google OAuth & multi-platform PWA
- [`docs/TM-Lingo-Middle-High-School-UX-and-Google-OAuth-PWA-Implementation-Plan-v1.0.md`](docs/TM-Lingo-Middle-High-School-UX-and-Google-OAuth-PWA-Implementation-Plan-v1.0.md) — Middle & High School UX profiles and OAuth/PWA plan
- [`docs/superpowers/plans/2026-11-20-nextjs-migration.md`](docs/superpowers/plans/2026-11-20-nextjs-migration.md) — Historical Next.js migration plan
- [`docs/superpowers/plans/2026-11-20-tm-hub-integration.md`](docs/superpowers/plans/2026-11-20-tm-hub-integration.md) — Historical v2.0 integration plan (TM-Hub IAM subsequently replaced by standalone `@tuanmjnh/tm-auth`)
- [`docs/superpowers/plans/2026-11-20-capacitor-android.md`](docs/superpowers/plans/2026-11-20-capacitor-android.md) — Android packaging guide (Capacitor)
