# TM-Lingo — Official Product & Technical Architecture (v2.0)

**Version:** 2.0  
**Last Updated:** 2026-11-20  
**Status:** Architecture Baseline (supersedes `TM-Lingo-Architecture-v1.1.md`)  
**Official Project Name:** `TM-Lingo` (`appId: "tm-lingo"` in the TM Platform ecosystem)  
**Positioning:** Multilingual language-learning platform for children & youth  
**Initial Target Age:** Ages 3–5 (expanded in subsequent releases to ages 6–18)  
**First Learning Language:** English (`en`)  
**Initial Interface & Explanation Language:** Vietnamese (`vi`, with English `en` support)

> **Post-v2.0 Evolution Note:** This baseline originally referenced Next.js 15 and `@tuanmjnh/tm-hub-client`. The live repository now runs **Next.js 16 (App Router)**, standalone **`@tuanmjnh/tm-auth` + `@tuanmjnh/tm-core`** backed by **`@tuanmjnh/tm-mongo`** (with `ROOT_*` / `ADMIN_*` environment-synced staff accounts), and **Cloud Firestore** for consumer parent/student profiles. Refer to [`README.md`](../README.md) and [`AGENTS.md`](../AGENTS.md) for the current runtime implementation.

---

## 0. Summary of Changes from v1.1 to v2.0

Version 2.0 aligned the architecture with the unified **Next.js App Router** codebase, separated **Parent identity (Firebase Auth)** from **Staff identity (IAM)**, gave **TM-Lingo 100% ownership over AI Providers (`@tuanmjnh/tm-ai-client`) and Storage Providers (R2/S3-compatible)**, and consolidated the MongoDB model from 29 relational-style collections down to 12 document-first collections.

| Area | v1.1 (Archived Baseline) | v2.0 (Baseline) |
| --- | --- | --- |
| Web & API Framework | Vite SPA + separate Express server | Unified **Next.js App Router** (Client UI + Domain Route Handlers `/api/v1/*`) |
| Parent Auth (`parent`) | Custom session / experimental Supabase Auth | **Firebase Auth** (Google OAuth + optional Email/Password), server-side ID token verification |
| Staff Auth (`admin` / `teacher` / `editor`) | Local seed accounts | Dedicated IAM / RBAC (originally `@tuanmjnh/tm-hub-client`, now standalone `@tuanmjnh/tm-auth` + MongoDB) via HttpOnly BFF cookies |
| AI Provider Management | Direct env keys or external relay | **100% self-managed**: `@tuanmjnh/tm-ai-client` (`createMongoAIConfigStore`) + AES-256-GCM (`AI_CONFIG_SECRET`) + env fallback |
| Storage Provider Management | Supabase Storage / single object store | **100% self-managed**: MongoDB `storage_connections` (AES-256-GCM) + pluggable storage adapters (**Cloudflare R2** default / S3 / Supabase / Cloudinary / UploadThing) |
| Notifications & Web Push | Unclear boundary with Hub | **Parents:** 100% internal to TM-Lingo (MongoDB + W3C Web Push VAPID) |
| Primary CMS Database | 29 MongoDB collections (SQL-normalized) | **12 core MongoDB collections** (document-first, fetch a lesson/story in a single query) |
| Admin & CMS UI | General recommendation | Dedicated **Admin & Content Studio UI** inside TM-Lingo tailored for education workflows |

---

## 1. Vision & Immutable Product Principles

### 1.1 Vision

TM-Lingo helps children aged 3–5 encounter, explore, and grow in multiple languages through short lessons, hand-crafted illustrations, clear audio, gentle matching games, and multilingual stories.

> **One learning objective — multiple languages — multiple experience modes — multiple content production workflows.**

Never duplicate an entire course just to add a new language. Never hardcode English (`en`) or Vietnamese (`vi`) into schemas, components, routes, or business logic.

### 1.2 Learning Design for Ages 3–5

- Individual activities last 1–3 minutes; micro-lessons run 5–8 minutes with pause-and-resume checkpoints.
- Large touch targets (minimum `44×44px`), unlimited audio replay, and high-contrast visuals.
- No penalties, public leaderboards, high-pressure streaks, or complex text input for young learners.
- `reduced-motion` support and parent-controlled daily learning limits.
- MVP keeps child voice recording off by default and avoids punitive pronunciation scoring.

---

## 2. Multilingual Model (Locale Independence)

TM-Lingo strictly separates the following language dimensions using **BCP-47** tags (`vi`, `en`, `en-US`, `ja`, `ko`, `fr`, `es`):

| Locale Field | Purpose |
| --- | --- |
| `interfaceLocale` | Application UI language (changing it never changes the learning language) |
| `learningLocale` | Language the child is actively learning in the current lesson |
| `explanationLocale` | Language used for hints and explanations for children and parents |
| `contentLocale` | Actual locale of a specific content variant |
| `narrationLocale` | Story narration / read-aloud language in the Story Reader |
| `voiceLocale` | Locale actually supported by a Voice Profile |
| `sourceLocale` / `targetLocale` | Source and destination locales in AI Studio authoring/adaptation workflows |

### Language Registry & Fallback Rules

- Never hardcode language lists in UI components; load them from `language_configs`.
- Each locale declares independent capability flags: `uiEnabled`, `learningEnabled`, `explanationEnabled`, `ttsEnabled`, `speechRecognitionEnabled`, `contentStatus` (`ready | beta | planned`), and `fallbackLocale`.
- Transparent fallback order: exact `contentLocale` match → configured `fallbackLocale` → `explanationLocale` (explanation fields only) → explicit unsupported state (never silently show the wrong language).
- Clearly distinguish 5 localization types: `translation`, `adaptation`, `transliteration`, `pronunciationGuide`, and `explanation`.

---

## 3. Content Architecture: Decoupling Learning Content from Experience

Three independent layers remain the core of TM-Lingo:

1. **Learning Content:** Learning objectives, vocabulary `concepts`, multilingual translations/adaptations, story scripts, prompts, and server-protected answer keys.
2. **Experience Composition:** How content is sequenced into activities, steps, and checkpoints.
3. **Experience Preset:** Presentation style (`guided`, `flashcards`, `listening`, `game`, `story`, `explore`, `read_aloud`, `speaking`), visual density, audio guidance, and `reduced-motion` compatibility.

### Trusted Renderer Registry

The database stores only renderer type identifiers and Zod-validated JSON data—**never arbitrary HTML or JavaScript from MongoDB or AI outputs**. Built-in, tested renderers include:

- `VocabularyCardRenderer`
- `PictureChoiceRenderer`
- `ListenAndSelectRenderer`
- `MatchPairRenderer`
- `StorySegmentRenderer`
- `FlashcardRenderer`
- `RepeatAfterMeRenderer`

---

## 4. High-Level Architecture & System Boundaries

TM-Lingo operates as a highly autonomous application (`appId: "tm-lingo"`):

```text
┌────────────────────────────────────────────────────────────────────────────┐
│                     TM-Lingo Clients (Next.js / PWA)                       │
│                                                                            │
│   ┌──────────────────────────────────┐  ┌──────────────────────────────┐   │
│   │  Learner & Parent Area           │  │  TM-Lingo Admin & Studio UI  │   │
│   │  Learn · Stories · Parent Panel  │  │  Curriculum · Stories · AI   │   │
│   │  Family Inbox & Web Push (Bell)  │  │  AI & Storage Providers UI   │   │
│   └────────────────┬─────────────────┘  │  Notifications · Staff/Audit │   │
│                    │ Firebase ID Token  └──────────────┬───────────────┘   │
└────────────────────┼───────────────────────────────────┼───────────────────┘
                     │                                   │ Staff Session
                     ▼                                   ▼ (HttpOnly Cookie)
┌────────────────────────────────────────────────────────────────────────────┐
│              TM-Lingo Next.js Domain Route Handlers (/api/v1/*)            │
│                                                                            │
│  ┌──────────────────────────────┐    ┌──────────────────────────────────┐  │
│  │  withParentAuth Guard        │    │  withStaffCapability Guard       │  │
│  │  Verify Firebase ID Token    │    │  Verify Staff JWT / Session +    │  │
│  │  → fixed role = 'parent'     │    │  RBAC capabilities               │  │
│  └──────────────┬───────────────┘    └────────────────┬─────────────────┘  │
│                 │ (401)                               │ (401 / 403)        │
│  ┌──────────────▼─────────────────────────────────────▼─────────────────┐  │
│  │  Domain Modules: Learners · Languages · Packages · Stories · Progress│  │
│  │  Family Push (VAPID) · Publishing Snapshots · Review Workflow        │  │
│  └──────────┬──────────────────────┬───────────────────────┬────────────┘  │
│             │                      │                       │               │
│             │         ┌────────────▼────────────┐ ┌────────▼────────────┐  │
│             │         │  App-Local AI Manager   │ │ App-Local Storage   │  │
│             │         │  @tuanmjnh/tm-ai-client │ │ StorageConfigStore  │  │
│             │         │  AES-256-GCM + Fallback │ │ AES-256-GCM + R2/S3 │  │
│             │         └────────────┬────────────┘ └────────┬────────────┘  │
└─────────────┼──────────────────────┼───────────────────────┼───────────────┘
              │                      │                       │
              ▼                      ▼                       ▼
┌───────────────────────────┐  ┌───────────────────┐  ┌──────────────────────┐
│    MongoDB (12 Core Cols) │  │ Direct Providers  │  │ Staff IAM / Audit    │
│  Primary Data + Vaults    │  │ (100% Autonomous) │  │ (Standalone tm-auth  │
│                           │  │                   │  │  on MongoDB in live  │
│  1. accounts (+consents)  │  │ · Gemini / OpenAI │  │  codebase)           │
│  2. learner_profiles      │  │   / Anthropic     │  │                      │
│  3. language_configs      │  │ · Cloudflare R2 / │  │ · Staff Auth (IAM)   │
│  4. learning_packages     │  │   S3-Compatible   │  │ · Roles & RBAC       │
│  5. stories (+locales)    │  └───────────────────┘  │ · Staff Users        │
│  6. learning_assets       │                         │ · Audit Logs         │
│  7. learning_progress     │                         └──────────────────────┘
│  8. ai_connections        │
│  9. storage_connections   │
│ 10. generation_jobs       │
│ 11. publication_snapshots │
│ 12. notification_campaigns│
│     & push_subscriptions  │
└───────────────────────────┘
```

### 4.1 Responsibility Matrix (Non-Overlapping)

| Component | Exclusive Responsibility | Out of Scope |
| --- | --- | --- |
| **TM-Lingo (Next.js + MongoDB)** | All learner/parent UI, dedicated Admin/Studio UI, learning data, self-managed AI & Storage Providers, family Web Push | Does not expose secrets to clients |
| **Firebase Auth** | Parent & independent student authentication (Google OAuth, optional Email/Password) and ID token issuance | Never grants Admin/Teacher staff roles |
| **Staff IAM (`@tuanmjnh/tm-auth`, replacing TM-Hub)** | Staff authentication, RBAC capabilities for `tm-lingo`, staff user management, and audit logs | Never stores parent/learner family accounts |
| **Object Storage (Cloudflare R2 / S3 / etc.)** | Stores illustrations, audio narration, and documents (zero egress on R2) | Large binary assets are never stored in MongoDB |

---

## 5. Dual Authentication Architecture & RBAC

### 5.1 Consumer Domain (`parent` / `student`) — Firebase Auth

- **Client:** Uses `firebase/auth` with adaptive `signInWithPopup` (desktop) and `signInWithRedirect` (mobile/iOS/standalone PWA) plus same-origin `/__/auth/*` reverse proxy. Optional Email/Password sign-in is supported when enabled in Firebase Console.
- **Server (`withParentAuth`):**
  - Reads `Authorization: Bearer <firebaseIdToken>`.
  - Verifies RS256 signatures (`verifyIdToken(token)` against `projectId`, no Firebase Admin IAM privileges required).
  - Binds `role = 'parent'` and `parentAccountId = decoded.uid`. Firebase tokens can **never** access `/api/v1/admin/*` or `/api/v1/studio/*`.
  - Syncs minimal account metadata into MongoDB `accounts` keyed by `firebaseUid`.
  - Returns `401 Unauthorized` when missing or invalid on protected routes; guest mode applies only to explicitly public trial routes.

### 5.2 Staff Domain (`root` / `admin` / `teacher` / `content_editor` / `reviewer` / `publisher`)

- **BFF Session Pattern (Next.js Server):**
  - Admin login submits credentials to `POST /api/v1/admin/auth/login`.
  - Tokens/sessions are stored strictly in **`HttpOnly, SameSite=Lax, Secure`** cookies (never `localStorage`).
- **Server Guard (`withStaffCapability(requiredCap)`):**
  - Reads the staff session cookie, verifies it server-side, returns `401 Unauthorized` when unauthenticated, and returns `403 Forbidden` when missing the required capability.
- **Capability Catalog for `tm-lingo`:**
  - `tm-lingo.content.read` / `tm-lingo.content.write` — author lessons, vocabulary, and stories (`teacher`, `content_editor`, `admin`).
  - `tm-lingo.content.review` / `tm-lingo.content.publish` — review and publish snapshots (`reviewer`, `publisher`, `admin`).
  - `tm-lingo.media.write` — upload and manage media assets (`teacher`, `content_editor`, `admin`).
  - `tm-lingo.notifications.manage` — manage family reminder campaigns (`teacher`, `admin`).
  - `tm-lingo.providers.manage` — configure AI and Storage providers (`admin`).
  - `users.read` / `users.write` / `logs.read` — staff management and audit log access (`admin`, `root`).

---

## 6. Self-Managed AI Providers & Storage Providers (App-Local)

TM-Lingo owns the entire lifecycle of provider configuration, credential encryption, connection testing, and runtime execution inside its own Next.js server and MongoDB database.

### 6.1 Unified Encryption (Single Master Key)

- Uses one server-only master key: **`AI_CONFIG_SECRET`** (32-byte base64 string).
- Reuses `secretBox` (**AES-256-GCM**: `sealSecret` / `openSecret`) from `@tuanmjnh/tm-ai-client` for both `ai_connections` and `storage_connections`.
- **Key security rules:**
  - Never store API keys or secret keys in plaintext inside MongoDB.
  - Admin API responses return metadata and boolean flags (`hasKey: true` / `hasCredentials: true`) only—never plaintext secrets.
  - **Safe env fallback:** When `ai_connections` or `storage_connections` has no active record, the runtime falls back to env defaults (`GEMINI_API_KEY`, `OBJECT_STORAGE_*`).

### 6.2 Self-Managed AI Providers (`@tuanmjnh/tm-ai-client`)

- Uses **`createMongoAIConfigStore(db, ownerId)`** (`ownerId = "tm-lingo-system"`) persisted in `ai_connections`.
- Vendor-neutral interfaces:
  - `TextGenerationProvider` / `StructuredGenerationProvider`: Gemini, OpenAI-compatible, Anthropic.
  - `ImageGenerationProvider`: lesson and story illustration generation.
  - `TtsProvider`: multilingual speech synthesis aligned with the Voice Registry.
  - `SafetyReviewProvider`: child-safety checks before entering the editorial review queue.
- **Admin → AI Providers** UI supports adding/editing/deleting connections, write-only API key rotation, **Test Connection**, model catalog sync, and default model selection per task (`text`, `structured`, `image`, `tts`).

### 6.3 Self-Managed Storage Providers (`storage_connections`)

- Stores connection metadata in MongoDB `storage_connections`:
  - `provider`: dynamically defined in `providerCatalog.ts` / `registry.ts` (`s3`, `supabase`, `cloudinary`, `uploadthing`, plus custom definitions).
  - `bucket`, `endpoint`, `region`, `publicBaseUrl`, `pathPrefix`.
  - `credentialsCipher`: AES-256-GCM encrypted credentials.
  - `isDefault`, `enabled`, `status`, `lastTestedAt`.
- **Admin → Storage Providers** supports adding/editing/deleting connections, testing connectivity, setting the active default provider, and monitoring asset counts/sizes in `learning_assets`.
- Uploads validate MIME allowlists and file size limits server-side before forwarding to the active storage adapter.

---

## 7. MongoDB Data Model (12 Document-First Collections)

Consolidating v1.1's 29 normalized collections into **12 core collections** allows loading an entire lesson or story in a **single query** while keeping `schemaVersion`, `status`, `createdAt`, and `updatedAt` on every document:

| # | Collection | Purpose & Embedded Structure | Primary Index |
| --- | --- | --- | --- |
| 1 | `accounts` | Parent accounts keyed by `firebaseUid`, minimal contact info + embedded `consents[]` | unique `{ firebaseUid: 1 }` |
| 2 | `learner_profiles` | Child profiles (nickname, age, avatarTone) + embedded `preferences` (independent locales, `reducedMotion`, `dailyMinutesLimit`, `audioSpeed`) | `{ parentAccountId: 1, status: 1 }` |
| 3 | `language_configs` | Language Registry (BCP-47, capability flags, `fallbackLocale`) + embedded `voices[]` | unique `{ locale: 1 }` |
| 4 | `learning_packages` | Multilingual learning packages: `topicId`, `ageBand`, `concepts`, `lessons[]`, `activities[]`, `experienceBindings`, `status` | `{ status: 1, topicId: 1 }` |
| 5 | `stories` | Multilingual stories + embedded `localizations` (`title`, `segments[]`, `narrationAssets`, explanations), `status` | `{ status: 1, ageBands: 1 }` |
| 6 | `learning_assets` | Media metadata: `storageConnectionId`, `objectKey`, `publicUrl`, `kind`, `locale`, `title`, `sizeBytes`, uploader ID | `{ kind: 1, locale: 1, createdAt: -1 }` |
| 7 | `learning_progress` | Progress per learner + resource + `learningLocale` + `mode` (checkpoints, completed activities, `storyPositions`) | unique `{ learnerId: 1, resourceType: 1, resourceId: 1, locale: 1 }` |
| 8 | `ai_connections` | AI provider connections & model catalogs (`apiKeyCipher` AES-256-GCM) | `{ ownerId: 1, provider: 1 }` |
| 9 | `storage_connections` | Storage connections (`credentialsCipher` AES-256-GCM, `isDefault`, `lastTestedAt`) | `{ isDefault: -1, enabled: 1 }` |
| 10 | `generation_jobs` | AI Content Studio jobs: brief, stages, `artifacts[]`, `provenance`, `reviewStatus` | `{ status: 1, createdAt: -1 }` |
| 11 | `publication_snapshots` | Immutable snapshots of approved/published packages & stories served to learners | unique `{ contentType: 1, contentId: 1, version: 1 }` |
| 12 | `notification_campaigns` & `push_subscriptions` | Family Web Push reminder campaigns, delivery logs, and VAPID subscriptions keyed by `parentAccountId` | `{ status: 1, updatedAt: -1 }` · unique `{ endpoint: 1 }` |

> *Answer-key security note:* Activity `answerKey` values in `learning_packages` / `publication_snapshots` are never returned in learner payloads; evaluation runs server-side at `POST /api/v1/activities/:activityId/answer`.

---

## 8. Next.js API Architecture (Domain Route Handlers)

Replaces the legacy catch-all handler with dedicated **Domain Route Handlers** under `app/api/v1/`, guarded consistently by `withParentAuth` and `withStaffCapability`.

### 8.1 Public & Consumer Routes (Learners & Parents)

| Method & Route | Auth Guard | Description |
| --- | --- | --- |
| `GET /api/v1/health` | Public | Database connectivity and Auth/Storage/AI/Push readiness flags (no secrets) |
| `GET /api/v1/languages` | Public | Enabled locales and capabilities from Language Registry |
| `GET /api/v1/voices` | Public | Available voices filtered by `?locale=` |
| `GET /api/v1/packages` · `GET /api/v1/lessons/:id` | Public / Guest | Fetch packages & resolved lessons from `publication_snapshots` (answer keys stripped) |
| `POST /api/v1/activities/:id/answer` | Public / Parent | Server-side activity answer evaluation |
| `GET /api/v1/stories` · `GET /api/v1/stories/:id` | Public / Parent | Multilingual story list & detail with reading positions |
| `GET/POST /api/v1/learners` · `PATCH /api/v1/learners/:id/preferences` | Optional / `withParentAuth` | Manage learner profiles and independent locale preferences (ownership enforced) |
| `GET /api/v1/progress` · `POST /api/v1/lessons/:id/progress` | Optional / `withParentAuth` | Read and persist learning progress checkpoints |
| `POST /api/v1/stories/:id/position` | Optional / `withParentAuth` | Persist story reading position |
| `GET /api/v1/notifications/inbox` | `withParentAuth` (`401`) | Read-only family notification inbox |
| `GET /api/v1/notifications/vapid-public-key` · `POST /api/v1/notifications/subscribe` | Public / `withParentAuth` | Register Web Push subscriptions |
| `POST /api/v1/parent/data-export` · `POST /api/v1/parent/data-deletion` | `withParentAuth` (`401`) | Full child data export and deletion workflows |

### 8.2 Staff Admin & Content Studio Routes

| Method & Route | Required Capability | Description |
| --- | --- | --- |
| `POST /api/v1/admin/auth/login` · `POST /logout` · `GET /me` | Public (login) / Staff Session | Staff login/logout/session introspection via HttpOnly cookies |
| `GET/POST /api/v1/admin/staff/users` · `PATCH/DELETE /:userId` · `GET /audit-logs` | `users.read` / `users.write` / `logs.read` | MongoDB-backed staff management (with `ENV` protection) and audit logs |
| `GET/POST/PATCH/DELETE /api/v1/admin/providers/ai` · `POST /test` | `tm-lingo.providers.manage` | Self-managed AI connections & model catalog (`ai_connections`) |
| `GET/POST/PATCH/DELETE /api/v1/admin/providers/storage` · `POST /test` | `tm-lingo.providers.manage` | Self-managed Storage connections (`storage_connections`) |
| `GET /api/v1/admin/media` · `POST /upload` · `DELETE /:assetId` | `tm-lingo.media.write` | Upload/delete images, audio & documents via active storage provider |
| `GET/POST/PATCH /api/v1/admin/packages` · `POST /:id/publish` | `tm-lingo.content.write` / `publish` | Manage learning packages and publish immutable `publication_snapshots` |
| `GET/POST/PATCH /api/v1/admin/stories` · `POST /:id/publish` | `tm-lingo.content.write` / `publish` | Manage multilingual stories and narration segments |
| `POST /api/v1/studio/quick-jobs` · `GET /jobs/:id` · `POST /jobs/:id/review` | `tm-lingo.content.write` / `review` | AI Content Studio (always outputs `draft` status) |
| `GET/POST/PATCH/DELETE /api/v1/admin/notifications/campaigns` · `POST /:id/send` | `tm-lingo.notifications.manage` | Manage and dispatch family Web Push campaigns |

---

## 9. AI Content Studio & Review Workflow

Both Quick and Advanced production modes share the same pipeline and enforce **no auto-publish**:

```text
Brief (Topic · Age Band · learningLocale · explanationLocale)
  → Select AI Connection/Model from ai_connections (MongoDB)
  → Generate Zod-validated structure (Curriculum / Concepts / Story / Activities)
  → Generate or attach illustrations & audio stored in Storage Provider
  → DRAFT status (Preview in Lesson Player & Story Reader)
  → Human Review (language quality, age appropriateness, child safety)
  → Approval → Immutable Publication Snapshot (served to learners)
```

Every AI artifact records `provenance`: `sourceLocale`, `targetLocale`, `operationType` (`origin | translate | adapt`), `connectionId`, `provider`, `model`, `promptVersion`, and `reviewStatus`.

---

## 10. Child Privacy, Security & PWA / Android

### 10.1 Child Privacy & Security Baseline

- Child profiles store `nickname` + `avatarTone` only—no real names, GPS location, targeted ads, or open chat.
- Parental consents are versioned by purpose in `accounts.consents[]`, with full data export and deletion support.
- No child data is sent to AI training pipelines; AI Studio sends editorial prompts only.
- Strict separation between `withParentAuth` and `withStaffCapability`; privileged admin actions emit audit log records.
- Media uploads enforce server-side MIME allowlists and size caps; all secrets reside exclusively on the server.

### 10.2 PWA & Android (Capacitor)

- Standard Next.js PWA support (`public/manifest.json`, `public/push-sw.js`, multi-size icons, `OfflineIndicator`, IndexedDB offline queue).
- Android packaging via **Capacitor** (`capacitor.config.ts`) in hosted WebView mode using a single shared codebase.

---

## 11. Core Environment Variables (v2.0 Baseline)

See [`.env.example`](../.env.example) for the complete, up-to-date list of environment variables (including `ROOT_*` / `ADMIN_*` for standalone `@tuanmjnh/tm-auth`, `NEXT_PUBLIC_FIREBASE_*`, `MONGODB_URI`, `AI_CONFIG_SECRET`, storage quick-connect providers, and `VAPID_*` keys).

---

## 12. Target Repository Structure (Root-Based Layout)

```text
tm-lingo/
├─ app/                       # Next.js App Router pages, globals.css & api/v1/*
├─ components/                # Shared tm-ui/, shell/, experiences/renderers/, feature modules
├─ hooks/                     # Shared React hooks
├─ lib/                       # Client-safe helpers, Firebase, offlineQueue, audio, i18n
├─ packages/contracts/        # Shared TypeScript DTOs & RBAC permissions
├─ server/                    # Server-only auth, config, db, data, modules, providers, security, services
├─ scripts/                   # check-client-boundary.mjs & verification utilities
├─ docs/                      # Architecture specs, setup guides & plans
├─ public/                    # manifest.json, push-sw.js, icons, images/
└─ capacitor.config.ts        # Android packaging config (Capacitor)
```

---

## 13. v2.0 Implementation Roadmap Summary

| Phase | Focus | Exit Criteria Status |
| --- | --- | --- |
| **Phase 0 (Done)** | Next.js App Router, MongoDB, Fruits & Farm Friends packs, Story Reader, Family Web Push | Completed |
| **Phase 1 (Done)** | Domain Route Handlers (`/api/v1/*`), standardized `401`/`403` guards | Completed |
| **Phase 2 (Done)** | Parent Auth migrated to **Firebase Auth** (`verifyIdToken`) | Completed |
| **Phase 3 (Done)** | Staff Portal, RBAC, Audit Logs (HttpOnly BFF) + Root-only Hard Delete | Completed (later migrated to standalone `@tuanmjnh/tm-auth`) |
| **Phase 4 (Done)** | **Self-managed AI Providers** (`@tuanmjnh/tm-ai-client` + `ai_connections`) | Completed |
| **Phase 5 (Done)** | **Self-managed Storage Providers** + Media Library & Supabase Auth removal | Completed |
| **Phase 6 (Done)** | Curriculum CMS, Story CMS, Language & Voice Registry, AI Studio & Snapshot Rollback | Completed |
| **Phase 7 (Done)** | Privacy Consent/Export/Delete, Offline IndexedDB Queue, PWA & Capacitor config | Completed |

---

## 14. Rules for AI Coding Agents

1. Read this document, `AGENTS.md`, and the current codebase before making changes.
2. Never hardcode `en` or `vi` in schemas, APIs, or domain logic.
3. Never mix authentication domains: `withParentAuth` (Firebase) and `withStaffCapability` (Staff IAM) must remain strictly isolated server-side.
4. Never store AI or storage keys in plaintext and never return raw secrets to clients.
5. Never auto-publish AI-generated content; all content flows through `draft → in_review → publication_snapshots`.
6. Verify changes with `typecheck`, `lint`, `check:boundary`, and `build` before completing major work.
