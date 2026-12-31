# AGENTS.md — Mandatory Engineering Standards for TM-Lingo

Every AI coding agent and developer working on `tm-lingo` **MUST** follow the directory structure, Client/Server boundaries, UI standards, and verification workflow defined in this document.

Reference documentation:

- [docs/TM-Lingo-Architecture-v2.0.md](docs/TM-Lingo-Architecture-v2.0.md)
- [docs/TM-Lingo-Architecture-v1.1.md](docs/TM-Lingo-Architecture-v1.1.md)

---

## 1. Directory Structure (MANDATORY)

All source files live at the repository root—**do not** use a `src/` directory. The `@/*` alias maps to the project root (`tsconfig.json`).

| Path | Responsibility |
| --- | --- |
| `app/` | Next.js App Router: pages, layouts, and route handlers. `app/globals.css` is the single Tailwind CSS entry point. |
| `app/api/v1/**` | Server-only REST API route handlers. |
| `components/tm-ui/` | App-wide shared UI primitives: modals, overlays, loading, logo, PWA, notifications, settings. |
| `components/shell/` | Application shells: `App.tsx` (SPA state/navigation) and `SpaClientShell.tsx` / `AdminShell.tsx`. |
| `components/<feature>/` | Domain UI modules: `admin/`, `games/`, `home/`, `lesson-player/`, `parent/`, `student/`, `story-reader/`, `notifications/`. |
| `components/experiences/renderers/` | Trusted learning activity/lesson experience renderers. |
| `hooks/` | Shared React hooks. |
| `lib/` | Client-safe logic: `apiClient.ts`, `firebase.ts`, `firebaseAuth.ts`, `firestoreService.ts`, `pushClient.ts`, `offlineQueue.ts`, `learnerRewards.ts`, `appAppearance.ts`, `assetRegistry.ts`, etc. |
| `lib/i18n/messages.ts` | Multilingual UI strings (default `vi`, supports `en`). |
| `lib/audio/` | Client-side Web Audio / Speech synthesis utilities. |
| `server/` | Server-only code: `auth/`, `config/env.ts`, `db/mongo.ts`, `data/`, `modules/`, `providers/`, `services/`, `security/`. |
| `packages/contracts/` | Shared client/server types and permissions (`types.ts`, `permissions.ts`). |
| `scripts/` | Verification scripts (`check-client-boundary.mjs`, `verify-ux-oauth-pwa.ts`) and build utilities. |
| `docs/` | Architecture specifications, setup guides, and migration/implementation plans. |
| `public/` | Served static assets (`/images`, manifest, service worker, icons). |
| `assets/` | Source imagery not served directly. |

**Import rule:** Use the `@/…` alias for all internal imports (`@/components/tm-ui/AppLoadingScreen`, `@/lib/apiClient`, `@/server/auth/guards`, `@/packages/contracts/types`). Do not write relative chains like `../../../..`.

---

## 2. Client / Server Boundary (MANDATORY)

1. `app/` (excluding `app/api/**`), `components/`, `lib/`, and `hooks/` **must never**:
   - import `@/server/*`, `mongoose`, `mongodb`, `firebase-admin`, or `server-only`;
   - read server-only secrets (`MONGODB_URI`, `ROOT_PASSWORD`, `ADMIN_PASSWORD`, `AUTH_JWT_SECRET`, `SESSION_SECRET`, `AI_CONFIG_SECRET`, `GEMINI_API_KEY`, `VAPID_PRIVATE_KEY`, `OBJECT_STORAGE_SECRET_KEY`, etc.).
2. Only `app/api/**` and `server/**` may access databases, secrets, and server SDKs.
3. Never trust `userId` or `parentId` supplied by the client; the server must derive identity from the verified session/token.
4. Do not set `output: 'standalone'` and do not add `transpilePackages: ['motion']` in `next.config.mjs` (both conflict with `@opennextjs/cloudflare`).

Automated check: `pnpm run check:boundary` (or `npm run check:boundary`).

---

## 3. Component Reuse First

1. Before writing new UI, **always** search `components/tm-ui/` and `components/shell/`: `AppLoadingScreen`, `ErrorBoundary`, `OfflineIndicator`, `PWAInstallButton`, `BrandLogo`, `AssetImage`, `ParentalGateModal`, `SettingsSlideover`, `AccountAuthModal`, `NotificationBell`, `StickerBookModal`, `SmartWordReviewModal`, `MascotCompanion`, `DailyGoalProgressRing`, `DailyGoalCelebrationOverlay`, `VoiceAccentControls`, `PronunciationPracticeBar`, `LearningTipOfTheDay`, `Button`, `BentoCard`/`BentoGrid`, `Select` (single-value picker: portal, keyboard navigation, `optgroup`, `searchable`; `size` sm/md/lg, `className` for wrapper layout, `triggerClassName` for trigger), `SlideOver` (add/edit forms), `Modal` (long list picker/browser, portal + Esc + backdrop), `ConfirmDialog` (destructive-action confirmation), `ActionMenu` (`...` row action menu), `EmptyState` (empty state), `PasswordInput` (password field with reveal toggle), `GridList` (shared list/grid view).
2. When no suitable component exists yet:
   - **Priority 1:** Generalize an existing component in `components/<feature>/` and promote it to `components/tm-ui/`;
   - **Priority 2:** Create a new component inside `components/tm-ui/` using an independent pattern (`labels` prop + callbacks, no hardcoded business state or direct `apiClient` calls) so it can be reused across the TM ecosystem.
3. **Never** duplicate modal markup, dropdowns, password inputs, filter toolbars, or manual tables inside feature views.
4. `components/tm-ui/*` are client components (`'use client'` when using state/effects); keep them free of direct API calls and pass data via props.

---

## 4. Standard Lists, Row Actions & Toolbars

1. Data list screens (admin CMS, media, audit logs, learners, etc.) **MUST** use the shared `components/tm-ui/GridList.tsx` component with:
   - `viewMode: 'list' | 'grid'` + view toggle button in the toolbar;
   - footer showing total record count and a spinner only while `loading`;
   - empty state rendered via the shared `EmptyState` component—never rewritten ad hoc.
2. Row/card actions **ALWAYS** live inside `ActionMenu` (`...` icon + tooltip) at the end of the row / top-right corner of the card; desktop supports right-click (`onContextMenu`), and mobile supports long-press action sheets.
3. Toolbars place the search input on the left and filters + view toggle on the right. When there are 2 or more secondary filters, group them into a popover so the layout does not break on narrow viewports.
4. Every delete / disconnect / destructive action must be confirmed through a dialog (`ParentalGateModal` in the parent area, shared `ConfirmDialog` in admin).

---

## 5. UI System — Linear Flat Glassmorphism & Bento (MANDATORY)

TM-Lingo's visual system is **Linear-inspired flat glass + Bento**, fully supporting both Dark and Light Mode. All colors, surfaces, and buttons come from design tokens in `app/globals.css`; feature components **must not** redefine surfaces or buttons.

### 5.1 Surface Tokens (Flat Glass)

| Token / Class | Usage |
| --- | --- |
| `--app-bg`, `--app-fg` | Root background and foreground colors; `body` includes the accent-driven mesh gradient |
| `.glass` / `.surface-card` | Cards, panels, content blocks: translucent surface + hairline border + 1px sheen |
| `.glass-strong` | Overlays, popovers, and slideovers needing higher elevation than cards |
| `.glass-subtle` | Secondary containers, hover states, inset panels |
| `.glass-header` | Single sticky header of the shell |
| `.glass-nav` | Mobile bottom navigation bar |

Rules:
1. Do not use `bg-white dark:bg-slate-900` or `border-slate-200 dark:border-slate-800` for new surfaces—use glass classes or tokens (`var(--glass)`, `var(--hairline)`).
2. Glass must sit over a gradient/mesh background; **never** apply a solid `bg-[#...]` on the root div or `body` because it destroys the blur effect.
3. Limit `backdrop-filter` to headers, bottom navigation, overlays, and cards; do not nest multiple blur layers (hurts mobile performance).
4. Dark mode: every token has an `html.dark` variant. Do not hardcode `slate-*` backgrounds/borders in new components; use semantic classes from §5.7 (`.text-strong`, `.text-muted`, `.text-subtle`, `.border-hairline`, `.surface-muted`, `.field`, etc.). Do not introduce new `bg-white dark:bg-slate-900` or `text-slate-700 dark:text-slate-300` pairs.

### 5.2 Buttons

1. **MUST** use `Button` (`components/tm-ui/Button.tsx`) for every interactive action button:
   - `variant`: `primary` (main action using `var(--accent-*)`), `secondary` (default, flat glass), `ghost` (secondary/icon toolbar action), `danger` (delete/disconnect—always paired with a confirm dialog).
   - `size`: `sm` (`h-6`, toolbar/table), `md` (`h-7`, default), `lg` (`h-8`, CTA), `icon` (`h-6 w-6`), `square` (`h-9 w-9`, header icon buttons). Do not manually add `min-h-[44px]` or `py-2.5` to inflate buttons; touch targets are handled by outer hit areas.
   - `icon` / `iconRight` (Lucide 16–18px), `block` for full-width buttons.
2. Link-styled actions (Next `<Link>`) must use `.btn-accent`, `.btn-glass`, or `.btn-ghost`.
3. Visual style (flat glass synced with `tm-admin`, **no 3D bevels**): `rounded-md` (`0.375rem`), `font-normal` (`400`), compact heights `h-6` (`sm`, 11px) / `h-7` (`md`, default, 11.5px) / `h-8` (`lg`, 12px) / `h-6 w-6` (`icon`) / `h-9 w-9` (`square`); translucent fill + 1px hairline border + `backdrop-filter: blur(12px) saturate(140%)`. **Forbidden:** `box-shadow`, inset sheen, gradients, or raised 3D brightness styling on buttons—transition background, border, and text color only over 150ms.
4. States: subtle hover brightness, `0.5px` active press shift, disabled `opacity-50` + `pointer-events-none`, and existing accent `focus-visible` outline.
5. Each screen should have **at most one** `primary` button; keep other actions `secondary` or `ghost`.

### 5.3 Typography

Fonts: `Bricolage Grotesque` for display/headings (`--font-display`) and `Plus Jakarta Sans` for body text (`--font-body`), loaded via `next/font/google` in `app/layout.tsx` (self-hosted, weights 400/500/600/700, `display: swap`)—**do not** add manual Google Fonts `<link>` tags or introduce a third font unnecessarily.

Heading scale: hero `h1` `text-base sm:text-lg font-medium`; page `h1` `text-sm sm:text-base font-medium`; section `h2` `text-xs sm:text-sm font-medium`; card `h3` `text-xs font-medium`. Use `tabular-nums` for numbers and codes.

### 5.4 Bento Layout

1. Use `BentoGrid` + `BentoCard` (`components/tm-ui/BentoCard.tsx`) or `.bento-grid` + `.bento-span-*` (1–12 columns on desktop, 2 columns on mobile).
2. `BentoCard` padding is `p-4 sm:p-5` (hero `p-5 sm:p-6`); pass flex layout utilities via `className` rather than overriding internal padding manually.
3. A Bento grid should feature 1–2 large tiles (span 6–8) paired with smaller tiles (span 3–4)—avoid splitting 12 columns into 12 equal tiles.
4. On mobile, tiles expand to 2 columns; place the most important content in the first tile.

### 5.5 Scrollbars

1. Slim token-based scrollbars are defined globally in `app/globals.css`: Chromium/WebKit `10px`, rounded 4px thumb (`--hairline-strong`), accent-tinted on hover; Firefox `scrollbar-width: thin` + `scrollbar-color`.
2. Do not re-style scrollbars inside individual components; use `.no-scrollbar` only when hiding is required (carousels, horizontal tab strips).
3. Scroll containers must specify `min-h-0` and a bounded height so scrolling works reliably.

### 5.6 Layout & Motion

1. Page container `max-w-[1200px]`, `data-scroll-behavior="smooth"`, scroll regions with `min-h-0`.
2. Mobile-first one-handed ergonomics: glass bottom navigation respecting `env(safe-area-inset-bottom)`.
3. Motion duration `160–200ms`, easing `cubic-bezier(0.16, 1, 0.3, 1)`; always respect `prefers-reduced-motion` (handled globally).

### 5.7 Shared Semantic Classes (Mandatory Over Literal Color Utilities)

All classes below live in `app/globals.css` and adapt automatically across Light/Dark themes and accent presets. **Do not** write literal Tailwind colors (`slate-*`, `sky-*`, `emerald-*`, `amber-*`, `rose-*`) in new components.

| Category | Class | Replaces |
| --- | --- | --- |
| Text | `.text-strong`, `.text-muted`, `.text-subtle` | `text-slate-900/700`, `text-slate-600/500`, `text-slate-400` (with `dark:`) |
| Borders | `.border-hairline`, `.border-hairline-strong`, `.divide-hairline` | `border-slate-100/200/300`, `divide-slate-100` |
| Muted surfaces | `.surface-muted`, `.surface-muted-strong` | `bg-slate-50`, `bg-slate-100` |
| Form fields | `.field` (+ `.field-sm`, `.field-lg`, `.field-icon`, `textarea.field`, `select.field`) | `w-full min-h-[38px] rounded-xl border … px-3 text-sm` |
| Control heights | `.control-h-xs` (34px), `.control-h-sm` (36px), `.control-h` (38px), `.control-h-lg` (42px) | `min-h-[34/36/38/42px]` |
| Accent | `.bg-accent-solid`, `.bg-accent-soft`, `.text-accent`, `.border-accent`, `.hover:text-strong`, `.hover:bg-surface` | `bg-sky-600 hover:bg-sky-700`, `bg-sky-50`, `text-sky-700` |
| Selected card | `.surface-selected` | `ring-1 ring-inset border-accent` (default ring uses `currentColor` → white halo in dark mode) |
| Status | `.notice`, `.notice-warning/-danger/-success`, `.text-success/-warning/-danger`, `.border-*`, `.bg-*-soft` | `bg-amber-50 border-amber-200 text-amber-800`, `bg-emerald-50`, etc. |
| Overlays / shadows | `.scrim`, `.surface-dim`, `.shadow-soft`, `.shadow-overlay`, `.track-inactive` | `bg-slate-900/50`, `bg-slate-900/20`, `shadow-xs`, `shadow-xl`, `bg-slate-300` |
| Base surfaces | `.surface-base`, `.surface-base-strong`, `.border-strong`, `.bg-invert` | `bg-white`, `bg-white/90`, `border-slate-900`, `bg-slate-900 text-white` |

Rules:
1. Input and button heights, colors, and radii derive from tokens/variables (`--control-*`, `--field-*`)—change them globally in `app/globals.css`, not per screen.
2. Password fields **MUST** use `PasswordInput` (`components/tm-ui/PasswordInput.tsx`): reveal toggle, accessible `aria-label`, and `inputSize` matching `field-sm/md/lg`.
3. Semantic classes are plain CSS (outside Tailwind layers), so **do not** prefix them with arbitrary Tailwind variants (use the predefined `.hover:text-strong` from `globals.css` rather than inventing `focus:text-strong`).

---

## 6. Forms, Validation & Overlays

1. Add sensible `maxLength` attributes to all inputs and validate with **Zod** (`zod` is already installed) before calling APIs.
2. Render every modal, slideover, and popover through a **React Portal** (`createPortal`) into `document.body` to avoid `z-index` trapping inside cards/tables; support `Esc` and backdrop click to close.
3. Do not use `position: absolute` for overlays inside tables/cards. Do not hand-roll native `<select>` elements for complex filters—use the shared `Select` component in `components/tm-ui/`.
4. Always handle loading, empty, and error states clearly; never render a blank screen during API calls.

---

## 7. Real Data & Storage

1. **Do not** initialize business state with demo `INITIAL_*` mock data. Every screen reads/writes through `/api/v1/*` (server) or Firestore (client, when signed in with Firebase).
2. Two valid data stores: **Firestore** for parent/student consumer accounts (real-time, offline) and **MongoDB** (via `@tuanmjnh/tm-mongo`) for CMS, admin, staff accounts, media metadata, and notifications.
3. When MongoDB is not configured, the server falls back to in-memory mode (`/api/v1/health` reports `databaseMode: "in-memory"`)—all writes are lost on restart. Never treat in-memory mode as production.
4. All offline writes must go through `lib/offlineQueue.ts`; do not create a separate queue mechanism.
5. Backend serializers must tolerate legacy/inherited records (missing fields, mismatched types) without crashing.
6. **Provider catalog** (AI + storage): built-in definitions live in `server/providers/providerCatalog.ts`; custom ones are stored in the `provider_definitions` collection. Adapters (endpoint/credential normalization, connection test, upload, delete) live in `server/providers/registry.ts`—currently `s3`, `supabase`, `cloudinary`, and `uploadthing`. UploadThing uses tokens (UTApi) with public `*.ufs.sh` files; Cloudinary uses REST (`/auto/upload`, `/<type>/destroy`) storing `storagePath` as `<resource_type>:<public_id>`; S3-family adapters use plain S3 keys. Admin forms render dynamically from `fields[]` on `ProviderDefinitionView`—never hardcode provider-specific inputs or fixed provider enums in Zod schemas or components. To add a provider, add a definition (built-in or custom via `/api/v1/admin/providers/catalog`) or an adapter without editing panels.
7. **Media library** accepts 3 asset kinds: `image` (PNG/JPEG/WEBP/GIF, ≤10 MB), `audio` (MP3/WAV/OGG/WEBM/M4A, ≤10 MB), and `document` (PDF/DOCX/XLSX/PPTX/DOC/TXT/CSV/MD/ZIP, ≤25 MB). Allowlists live in `server/modules/storage.ts`; never relax MIME checks on the client while skipping the server.
8. **Modular Provider UI:** `components/admin/providers/AiProvidersPanel.tsx` and `StorageProvidersPanel.tsx` (sharing `ProviderFieldInputs`) render directly in `AdminWorkspace` under separate `ai-providers` and `storage-providers` sections (no tab switcher). Add/edit/rotate keys open in `SlideOver`, row actions live in `ActionMenu`, and delete confirmations use `ConfirmDialog`. Cards display only the current default model plus a button opening a searchable model-picker `Modal` (persisted via `updateAIProviderModels`). The storage page renders the full catalog (`supportedProviders`) as a grid of cards with a **Quick Connect** button whenever `quickConnect[key]` reports sufficient env vars, a manual config button opening `SlideOver` preselected to that provider, and a **Connected** badge for active connections.

---

## 8. Authentication & Authorization

1. Two strictly isolated auth flows: **consumer** (Firebase Auth — parents of ages 3–11, independent students ages 12–18) and **staff** (standalone `@tuanmjnh/tm-auth` + `@tuanmjnh/tm-core` via `server/auth/staffAuth.ts`, managing staff accounts in MongoDB via `@tuanmjnh/tm-mongo` and auto-syncing `ROOT_*` / `ADMIN_*` accounts from environment variables). Never mix sessions between the two flows.
2. All admin routes must go through `server/auth/guards.ts` and enforce roles/permissions from `packages/contracts/permissions.ts`.
3. Never return secrets, connection strings, or `passwordHash` values in API responses; personalized responses must send `Cache-Control: private, no-store`.

---

## 9. i18n & Content

1. User-facing UI strings live centrally in `lib/i18n/messages.ts` (default `vi`, supports `en`). Do not scatter hardcoded UI copy inside new components.
2. Learning content (lessons, stories) comes from the CMS/API—never embed it in UI components.
3. Content targeting ages 3–5 must pass the CMS safety review step before publishing.

---

## 10. Required Checks Before Finishing

Run and confirm **all** exit with code `0` (use `pnpm run …` locally, `npm run …` in Google AI Studio):

```bash
pnpm run typecheck      # tsc --noEmit
pnpm run lint           # eslint . (eslint-config-next + firestore rules)
pnpm run check:boundary # node scripts/check-client-boundary.mjs
```

Before handing off major changes, `pnpm run build` must pass.

Environment notes:

- **Single lockfile convention (`pnpm-lock.yaml`) — MANDATORY:**
  - Keep and commit **only** `pnpm-lock.yaml`; never commit `package-lock.json`, `bun.lock`, `bun.lockb`, or `yarn.lock` (ignored in `.gitignore`).
  - Every edit to `package.json` must synchronize `pnpm-lock.yaml` via `pnpm install` (or `pnpm install --lockfile-only`) in the same commit.
  - If an external tool (such as Google AI Studio using `npm`/`bun`) modifies `package.json`, run `pnpm install` locally and commit both `package.json` and `pnpm-lock.yaml` before pushing to GitHub CI (`pnpm install --frozen-lockfile`).
  - Do not set a fixed `"packageManager"` field in `package.json` or create a `.npmrc` with pnpm-specific keys; do not run `npm install` over a pnpm-managed `node_modules`.
- **pnpm 11+:** Place all workspace settings (`shamefullyHoist`, `strictPeerDependencies`, `autoInstallPeers`, `overrides`, `allowBuilds`) in `pnpm-workspace.yaml`—not in `package.json` or `.npmrc`. `onlyBuiltDependencies` is deprecated; add packages requiring postinstall scripts under `allowBuilds` with value `true`.
- Dev server: `pnpm run dev:local` or `pnpm exec next dev --hostname 127.0.0.1 --port 3111` (AI Studio: `bun run dev` / `npm run dev`). Next.js 16 only accepts `--hostname`/`-H`, **not** `--host`.
- Next.js loads env files automatically from `.env` / `.env.local` (and Cloudflare/Vercel/Netlify inject `process.env` at runtime); do not call `dotenv` manually in server code. Firebase configuration is read 100% from `NEXT_PUBLIC_FIREBASE_*` / `FIREBASE_PROJECT_ID`—**do not** use `firebase-applet-config.json`.
- Deployment targets include Cloudflare (`pnpm run cf-build` → `wrangler`), Vercel, and Netlify (`next build`). Never commit `.env*` (except `.env.example`) or `firebase-applet-config.json`.
- **Known technical debt:** 4 React Compiler advisory rules (`react-hooks/set-state-in-effect`, `refs`, `purity`, `immutability`) are disabled in `eslint.config.js` until the codebase adopts React Compiler patterns; re-enable them when refactoring state/effects.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
