# TM-Lingo v2.0 — TM-Hub, Firebase Auth & Self-Managed Providers Integration Plan

**Date:** 2026-11-20  
**Architecture Reference:** [TM-Lingo Architecture v2.0](../../TM-Lingo-Architecture-v2.0.md)  
**Prerequisite Completed:** [Next.js Migration Plan](./2026-11-20-nextjs-migration.md)  
**Status:** Historical Reference (completed in 6 phases)

> **Note:** `@tuanmjnh/tm-hub-client` has since been removed from the repository and replaced by standalone **`@tuanmjnh/tm-auth` + `@tuanmjnh/tm-core`** backed by **`@tuanmjnh/tm-mongo`** (`server/auth/staffAuth.ts`), with `ROOT_*` / `ADMIN_*` environment-synced staff accounts. This document is preserved in English as a historical record of the v2.0 transition.

---

## 1. Goals & Deployment Boundaries

This plan guided the transition of TM-Lingo from its earlier state (Next.js + Supabase Auth/Storage + catch-all API + local seed admin) to the streamlined **TM-Lingo v2.0** architecture:

- **TM-Hub (`@tuanmjnh/tm-hub-client`):** Used strictly for **Staff IAM, RBAC/Capabilities, Staff Management, and Audit Logs**.
- **Firebase Auth:** Authenticates **Parents (`parent`)** via Google Sign-In (`signInWithPopup`) and optional Email/Password; verifies ID tokens server-side without Firebase Admin IAM privileges.
- **100% Self-Managed AI Providers:** Uses **`@tuanmjnh/tm-ai-client`** (`createMongoAIConfigStore`) stored in MongoDB `ai_connections`, encrypted with AES-256-GCM (`AI_CONFIG_SECRET`) + env fallback.
- **100% Self-Managed Storage Providers:** Stores **Cloudflare R2 / S3-compatible** configuration in MongoDB `storage_connections`, encrypted with AES-256-GCM (`AI_CONFIG_SECRET`) + env fallback, followed by full removal of `@supabase/supabase-js`.
- **Family Notifications:** Kept 100% internal to TM-Lingo (MongoDB + W3C Web Push VAPID).

---

## 2. Prerequisites

1. **On TM-Hub (historical):**
   - Create an app with `appId = "tm-lingo"`.
   - Prepare `HUB_BASE_URL` and app credentials (`HUB_DEVICE_ID` + `HUB_DEVICE_SECRET` or `HUB_APP_SECRET`).
   - Register capabilities for `admin`, `teacher`, `content_editor`, `reviewer`, and `publisher` (or `*` for Super Admin):
     - `tm-lingo.content.read`, `tm-lingo.content.write`, `tm-lingo.content.review`, `tm-lingo.content.publish`
     - `tm-lingo.media.write`
     - `tm-lingo.notifications.manage`
     - `tm-lingo.providers.manage`
2. **On Firebase:**
   - Enable Google Sign-In (and optionally Email/Password) under *Firebase Console → Authentication → Sign-in method*.
3. **Environment Variables (`.env` / hosting secrets):**
   - Generate a 32-byte base64 key for `AI_CONFIG_SECRET` (`openssl rand -base64 32`).
   - Prepare Cloudflare R2 / S3-compatible credentials: `OBJECT_STORAGE_ENDPOINT`, `OBJECT_STORAGE_BUCKET`, `OBJECT_STORAGE_ACCESS_KEY`, `OBJECT_STORAGE_SECRET_KEY`, `OBJECT_STORAGE_PUBLIC_BASE_URL`.

---

## 3. Six-Phase Breakdown

### Phase 1 — Install SDKs, Standardize Env & Split Domain Route Handlers

**Goal:** Replace the monolithic catch-all route (`app/api/v1/[...route]/route.ts`) with domain handlers, standardized `401` / `403` guards, and `@tuanmjnh/*` SDKs.

- [x] **Step 1.1:** Install `@tuanmjnh/tm-hub-client` and `@tuanmjnh/tm-ai-client` in `package.json`.
- [x] **Step 1.2:** Update `server/config/env.ts` and `.env.example` with `AI_CONFIG_SECRET`, Hub variables, and `OBJECT_STORAGE_PUBLIC_BASE_URL`.
- [x] **Step 1.3:** Add error response helpers and guards (`withParentAuth`, `withStaffCapability`).
- [x] **Step 1.4:** Split catch-all endpoints into dedicated domain route handlers under `app/api/v1/*` (`health`, `languages`, `voices`, `learners`, `packages`, `lessons`, `activities`, `progress`, `stories`, `notifications/*`, `admin/*`).
- [x] **Step 1.5:** Remove the catch-all handler after all new routes pass verification.

**Exit Criteria:**
- `tsc --noEmit` and `next build` pass with 0 errors.
- Public consumer routes return `200`; `/api/v1/admin/*` returns `401` when unauthenticated and `403` when missing permissions.

---

### Phase 2 — Migrate Parent Auth to Firebase Auth

**Goal:** Replace Supabase Auth with Firebase Auth across the Parent Area and notification inbox, strictly isolated from admin permissions.

- [x] **Step 2.1:** Create `server/auth/firebaseAuth.ts` verifying Firebase RS256 ID tokens via Google JWKS (`aud === projectId`, `iss`, `exp`).
- [x] **Step 2.2:** Attach `withParentAuth` to `/api/v1/learners*`, `/api/v1/progress*`, `/api/v1/stories/*/position`, `/api/v1/notifications/inbox`, and `/api/v1/auth/me` (fixed `role: 'parent'`), auto-upserting minimal records in MongoDB `accounts`.
- [x] **Step 2.3:** Update `lib/firebaseAuth.ts` to use `getAuth`, `GoogleAuthProvider`, `signInWithPopup`, optional Email/Password, and `getIdToken()`.
- [x] **Step 2.4:** Update `lib/apiClient.ts` to send `Authorization: Bearer <firebaseIdToken>` for family APIs and remove Supabase auth dependencies from `ParentPanel` and `App`.
- [x] **Step 2.5:** Remove the legacy Supabase OAuth callback page.

**Exit Criteria:**
- Parents sign in with Google via Firebase Auth, manage learner profiles, and persist progress.
- Calling any `/api/v1/admin/*` route with a Firebase ID token is rejected (`401`/`403`).

---

### Phase 3 — Connect Admin Portal, RBAC & Audit Logs to TM-Hub IAM

**Goal:** Route staff login, permission checks, staff management, and audit logs through TM-Hub via `@tuanmjnh/tm-hub-client`.

- [x] **Step 3.1:** Create `server/auth/hubClient.ts` with cached JWKS verification.
- [x] **Step 3.2:** Build Next.js BFF auth routes (`/api/v1/admin/auth/login`, `/logout`, `/me`) issuing `HttpOnly, SameSite=Lax, Secure` cookies.
- [x] **Step 3.3:** Build staff management & audit log proxies (`/api/v1/admin/staff/users`, `/roles`, `/audit-logs`).
- [x] **Step 3.4:** Update `AdminLoginView.tsx` and `AdminWorkspace.tsx` to render sections strictly by active capabilities.
- [x] **Step 3.5:** Remove legacy local seed admin helpers (`ensureSeededAdminAccount`, `SEED_ADMIN_*`).

**Exit Criteria:**
- Staff accounts sign in using `HttpOnly` cookies inaccessible from `document.cookie`.
- Teacher accounts with only `tm-lingo.content.*` cannot view provider or audit panels and receive `403` when calling those APIs directly.

---

### Phase 4 — Self-Managed AI Providers (`@tuanmjnh/tm-ai-client`)

**Goal:** Let TM-Lingo admins manage AI connections and model catalogs directly in MongoDB.

- [x] **Step 4.1:** Create `server/providers/aiManager.ts` wrapping `createMongoAIConfigStore(db, 'tm-lingo-system')`, encrypting keys with `sealSecret`/`openSecret` (`AI_CONFIG_SECRET`), and falling back to `GEMINI_API_KEY`.
- [x] **Step 4.2:** Add domain route handlers under `/api/v1/admin/providers/ai` (CRUD, `/test`, `/models`) without ever returning plaintext secrets or ciphertexts.
- [x] **Step 4.3:** Build the **AI Providers** admin UI with connection testing, model selection, and full loading/empty/error/success states.

**Exit Criteria:**
- Stored keys appear encrypted (`apiKeyCipher`) in MongoDB `ai_connections`.
- API responses never expose raw keys.

---

### Phase 5 — Self-Managed Storage Providers (Cloudflare R2 / S3) & Remove Supabase

**Goal:** Move media storage configuration to MongoDB `storage_connections` (default Cloudflare R2) and remove `@supabase/supabase-js`.

- [x] **Step 5.1:** Install `@aws-sdk/client-s3`.
- [x] **Step 5.2:** Create `server/providers/storageManager.ts` with AES-256-GCM credential encryption, S3-compatible adapter (`PutObject`, `DeleteObject`, `HeadBucket`), and `OBJECT_STORAGE_*` fallback.
- [x] **Step 5.3:** Add domain route handlers under `/api/v1/admin/providers/storage` and update `/api/v1/admin/media` to write through the active default storage provider.
- [x] **Step 5.4:** Build the **Storage Providers** admin UI.
- [x] **Step 5.5:** Remove `@supabase/supabase-js`, `lib/supabase.ts`, `server/auth/supabaseAuth.ts`, and legacy `SUPABASE_*` env references.

**Exit Criteria:**
- Admins configure/test buckets, upload media assets, and play/preview them directly in the browser.
- Zero Supabase imports remain in the runtime codebase.

---

### Phase 6 — Curriculum CMS, Stories & AI Content Studio

**Goal:** Store learning packages and stories in MongoDB (`learning_packages`, `stories`, `publication_snapshots`) for editorial authoring and publishing.

- [x] **Step 6.1:** Add Zod schemas and idempotent seed migration for initial sample content (`lp-fruits-a1` and *Fruit Market*).
- [x] **Step 6.2:** Build API and admin UI for multilingual packages and concepts.
- [x] **Step 6.3:** Build API and admin UI for multilingual stories and voice bindings.
- [x] **Step 6.4:** Build **AI Content Studio (Quick Production)** saving `generation_jobs`, validating drafts with Zod, enforcing human review, and publishing immutable `publication_snapshots`.

**Exit Criteria:**
- Editors author or generate a draft lesson, localize `en`/`vi`, review, and publish so it appears in the learner UI without code changes.

---

## 4. Testing Strategy & Rollback Safety

- Every phase ends green (`tsc --noEmit`, `next build`, and core endpoint smoke checks).
- Security assertions verify: unauthenticated requests → `401`, parent Firebase tokens blocked from `/api/v1/admin/*`, teacher tokens blocked from `/api/v1/admin/providers/*` (`403`), and zero secret leakage in JSON responses.
- Immutable `publication_snapshots` enable instant rollback to prior approved content versions.
