# AGENTS.md — Quy chuẩn bắt buộc cho dự án TM-Lingo

Mọi AI coding agent và lập trình viên khi làm việc trên `tm-lingo` **BẮT BUỘC** tuân thủ đầy đủ kiến trúc thư mục, ranh giới Client/Server, quy chuẩn UI và quy trình kiểm tra trong tài liệu này.

Tài liệu tham chiếu:

- [docs/TM-Lingo-Architecture-v2.0.md](docs/TM-Lingo-Architecture-v2.0.md)
- [docs/TM-Lingo-Architecture-v1.1.md](docs/TM-Lingo-Architecture-v1.1.md)

---

## 1. Cấu trúc thư mục (BẮT BUỘC)

Toàn bộ source nằm ở root, **không** dùng thư mục `src/`. Alias `@/*` trỏ về root dự án (`tsconfig.json`).

| Đường dẫn | Vai trò |
|---|---|
| `app/` | Next.js App Router: page/layout/route handler. `app/globals.css` là entry Tailwind duy nhất. |
| `app/api/v1/**` | REST API server-only. |
| `components/tm-ui/` | UI dùng chung toàn app: modal, overlay, loading, logo, PWA, notification, settings. |
| `components/shell/` | Vỏ ứng dụng: `App.tsx` (state/điều hướng SPA) và `SpaClientShell.tsx`. |
| `components/<feature>/` | UI theo miền nghiệp vụ: `admin/`, `home/`, `lesson-player/`, `parent/`, `student/`, `story-reader/`, `notifications/`. |
| `components/experiences/renderers/` | Renderer hoạt động học (activity/lesson experience). |
| `hooks/` | React hooks dùng chung. |
| `lib/` | Logic client-safe: `apiClient.ts`, `firebase.ts`, `firebaseAuth.ts`, `firestoreService.ts`, `pushClient.ts`, `offlineQueue.ts`, `learnerRewards.ts`, `appAppearance.ts`, `assetRegistry.ts`… |
| `lib/i18n/messages.ts` | Chuỗi giao diện đa ngữ (mặc định `vi`). |
| `lib/audio/` | Web Audio / Speech synthesis phía client. |
| `server/` | Server-only: `auth/`, `config/env.ts`, `db/mongo.ts`, `data/`, `modules/`, `providers/`, `services/`, `security/`. |
| `packages/contracts/` | Kiểu dữ liệu & permission dùng chung client/server (`types.ts`, `permissions.ts`). |
| `scripts/` | Script kiểm tra (`check-client-boundary.mjs`) và tiện ích build. |
| `docs/` | Kiến trúc, kế hoạch migration. |
| `public/` | Tài nguyên tĩnh được serve (`/images`, manifest, service worker). |
| `assets/` | Ảnh nguồn không serve trực tiếp. |

**Quy tắc import**: dùng alias `@/…` cho mọi import nội bộ (`@/components/tm-ui/AppLoadingScreen`, `@/lib/apiClient`, `@/server/auth/guards`, `@/packages/contracts/types`). Không viết chuỗi `../../../..`.

---

## 2. Ranh giới Client / Server (BẮT BUỘC)

1. `app/` (trừ `app/api/**`), `components/`, `lib/`, `hooks/` **tuyệt đối không**:
   - import `@/server/*`, `mongoose`, `mongodb`, `firebase-admin`, `server-only`;
   - đọc secret phía server (`MONGODB_URI`, `HUB_APP_SECRET`, `HUB_DEVICE_SECRET`, `AUTH_JWT_SECRET`, `SESSION_SECRET`, `AI_CONFIG_SECRET`, `GEMINI_API_KEY`, `VAPID_PRIVATE_KEY`, `OBJECT_STORAGE_SECRET_KEY`…).
2. Chỉ `app/api/**` và `server/**` được truy cập DB, secret và SDK server.
3. Không bao giờ tin `userId`/`parentId` do client gửi lên; server phải suy ra từ session/token đã xác thực.
4. Không đặt `output: 'standalone'` và không thêm `transpilePackages: ['motion']` vào `next.config.mjs` (xung đột với `@opennextjs/cloudflare`).

Kiểm tra tự động: `npm run check:boundary`.

---

## 3. Tái sử dụng component (Component Reuse First)

1. Trước khi viết UI mới, **BẮT BUỘC** tìm trong `components/tm-ui/` và `components/shell/`: `AppLoadingScreen`, `ErrorBoundary`, `OfflineIndicator`, `PWAInstallButton`, `BrandLogo`, `AssetImage`, `ParentalGateModal`, `SettingsSlideover`, `AccountAuthModal`, `NotificationBell`, `StickerBookModal`, `SmartWordReviewModal`, `MascotCompanion`, `DailyGoalProgressRing`, `DailyGoalCelebrationOverlay`, `VoiceAccentControls`, `PronunciationPracticeBar`, `LearningTipOfTheDay`, `Button`, `BentoCard`/`BentoGrid`, `Select` (chọn một giá trị: portal, bàn phím, `optgroup`, `searchable`; `size` sm/md/lg, `className` cho layout của wrapper, `triggerClassName` cho trigger), `SlideOver` (form thêm/sửa), `Modal` (hộp thoại chọn/duyệt danh sách dài, portal + Esc + backdrop), `ConfirmDialog` (xác nhận thao tác nguy hiểm), `ActionMenu` (menu `...` cho thao tác từng dòng), `EmptyState` (trạng thái rỗng).
2. Khi chưa có component phù hợp:
   - **Ưu tiên 1**: khái quát hoá component sẵn có trong `components/<feature>/` rồi nâng lên `components/tm-ui/`;
   - **Ưu tiên 2**: chỉ viết mới trong `components/tm-ui/`, thiết kế theo pattern độc lập (`labels` prop + callback, không gán cứng state nghiệp vụ hay `apiClient` vào UI primitive) để tái sử dụng cho các app khác trong hệ sinh thái TM.
3. **Cấm** lặp lại markup modal, dropdown, ô nhập mật khẩu, toolbar lọc hoặc bảng thủ công trong từng view nghiệp vụ.
4. `components/tm-ui/*` là client component (`'use client'` khi cần state/effect); không đặt logic gọi API trực tiếp trong đó — nhận dữ liệu qua props.

---

## 4. Chuẩn danh sách, thao tác & toolbar

1. Màn hình danh sách dữ liệu (admin CMS, media, audit log, learner…) **BẮT BUỘC** dùng một component dùng chung `components/tm-ui/GridList.tsx` (tạo khi refactor màn hình danh sách đầu tiên) với:
   - `viewMode: 'list' | 'grid'` + nút chuyển chế độ trên toolbar;
   - chân danh sách hiển thị tổng bản ghi, spinner chỉ khi `loading`;
   - trạng thái rỗng dùng component `EmptyState` chung, không viết lại.
2. Thao tác trên từng dòng/thẻ **LUÔN** gom vào menu thao tác (`ActionMenu`, icon `...` + tooltip) ở cuối hàng / góc trên phải card; desktop hỗ trợ chuột phải (`onContextMenu`), mobile hỗ trợ action sheet khi nhấn giữ.
3. Toolbar: ô tìm kiếm bên trái, bộ lọc + nút chế độ xem bên phải. Từ 2 bộ lọc phụ trở lên phải gom vào popover để không vỡ layout khi co màn hình.
4. Mọi hành động xoá / ngắt kết nối / thao tác nguy hiểm phải xác nhận qua dialog (`ParentalGateModal` cho khu vực phụ huynh, `ConfirmDialog` chung cho admin).

---

## 5. UI system — Linear Flat Glassmorphism & Bento (BẮT BUỘC)

Phong cách UI của TM-Lingo là **Linear-inspired flat glass + Bento**, hoạt động đầy đủ ở cả Dark và Light Mode. Toàn bộ màu sắc, bề mặt và nút lấy từ token trong `app/globals.css`; component nghiệp vụ **không** tự định nghĩa lại bề mặt/nút.

### 5.1 Token bề mặt (flat glass)

| Token / class | Dùng cho |
|---|---|
| `--app-bg`, `--app-fg` | Nền và màu chữ gốc; body đã có sẵn mesh gradient theo accent |
| `.glass` / `.surface-card` | Card, panel, khối nội dung: nền mờ + hairline + sheen 1px |
| `.glass-strong` | Overlay, popover, slideover cần nổi hơn card |
| `.glass-subtle` | Vùng chứa phụ, hover state, inset panel |
| `.glass-header` | Header sticky duy nhất của shell |
| `.glass-nav` | Bottom navigation mobile |

Quy tắc:
1. Không dùng `bg-white dark:bg-slate-900`, `border-slate-200 dark:border-slate-800` cho bề mặt mới — dùng class glass hoặc token (`var(--glass)`, `var(--hairline)`).
2. Glass chỉ đặt trên nền có gradient/mesh; **không** đặt `bg-[#...]` đặc lên root div hay `body` vì sẽ làm mất hiệu ứng mờ.
3. `backdrop-filter` chỉ dùng cho header, bottom nav, overlay và card; không bọc blur lồng nhiều lớp (giảm hiệu năng trên mobile).
4. Dark mode: mọi token đã có biến thể trong `html.dark`. Component mới không được hard-code màu `slate-*` cho nền/viền; dùng các class ngữ nghĩa ở §5.7 (`.text-strong`, `.text-muted`, `.text-subtle`, `.border-hairline`, `.surface-muted`, `.field`…). Không thêm cặp `bg-white dark:bg-slate-900` hay `text-slate-700 dark:text-slate-300` mới.

### 5.2 Nút bấm (Buttons)

1. **BẮT BUỘC** dùng `Button` (`components/tm-ui/Button.tsx`) cho mọi nút có hành động:
   - `variant`: `primary` (hành động chính, dùng `var(--accent-*)`), `secondary` (mặc định, flat glass), `ghost` (nút phụ/icon trong toolbar), `danger` (xoá, huỷ kết nối — luôn kèm confirm dialog).
   - `size`: `sm` (h-6, toolbar/bảng), `md` (h-7, mặc định), `lg` (h-8, CTA), `icon` (h-6 w-6), `square` (h-9 w-9, nút icon ở header). Không tự thêm `min-h-[44px]`/`py-2.5` để phóng to nút; touch target đã được xử lý ở vùng bấm bao ngoài.
   - `icon` / `iconRight` (lucide 16–18px), `block` cho nút full-width.
2. Nút dạng link (`Link` của Next) dùng đúng class: `.btn-accent`, `.btn-glass`, `.btn-ghost`.
3. Hình thức (đồng bộ tm-admin, flat glass **không nổi 3D**): `rounded-md` (0.375rem), `font-normal` (400), chiều cao **nhỏ gọn** `h-6` (sm, 11px) / `h-7` (md, mặc định, 11.5px) / `h-8` (lg, 12px) / `h-6 w-6` (icon) / `h-9 w-9` (square); nền translucent + viền 1px hairline + `backdrop-filter: blur(12px) saturate(140%)`. **Cấm** `box-shadow`, `inset` sheen, gradient và `filter: brightness` kiểu nổi khối trên nút; chỉ đổi màu nền/viền/chữ trong 150ms.
4. Trạng thái: hover tăng sáng nhẹ (`filter: brightness`), active dịch 0.5px, disabled `opacity-50` + `pointer-events-none`, focus-visible dùng outline accent sẵn có.
5. Mỗi màn hình chỉ có **một** nút `primary`; các hành động còn lại là `secondary`/`ghost`.

### 5.3 Typography

Font: `Bricolage Grotesque` cho display/heading (`--font-display`), `Plus Jakarta Sans` cho body (`--font-body`), nạp bằng `next/font/google` trong `app/layout.tsx` (self-host, weight 400/500/600/700, `display: swap`) — **không** thêm `<link>` Google Fonts thủ công. Không thêm font thứ ba nếu chưa cần.

Heading: hero `h1` `text-base sm:text-lg font-medium`; page `h1` `text-sm sm:text-base font-medium`; section `h2` `text-xs sm:text-sm font-medium`; card `h3` `text-xs font-medium`. Số liệu/mã dùng `tabular-nums`.

### 5.4 Bố cục Bento

1. Dùng `BentoGrid` + `BentoCard` (`components/tm-ui/BentoCard.tsx`) hoặc `.bento-grid` + `.bento-span-*` (1–12 cột desktop, 2 cột mobile).
2. `BentoCard` padding `p-4 sm:p-5` (hero `p-5 sm:p-6`); truyền layout flex qua `className`, không sửa padding bên trong bằng tay.
3. Một Bento grid nên có 1–2 tile lớn (span 6–8) và các tile nhỏ (span 3–4); không chia đều 12 cột thành 12 tile bằng nhau.
4. Mobile: tile tự giãn 2 cột; nội dung quan trọng nhất nằm ở tile đầu tiên.

### 5.5 Scrollbar

1. Scrollbar mảnh dùng token, đã định nghĩa toàn cục trong `app/globals.css`: Chromium/WebKit `10px`, thumb 4px bo tròn (`--hairline-strong`), hover pha accent; Firefox `scrollbar-width: thin` + `scrollbar-color`.
2. Không tự style lại scrollbar trong component; chỉ dùng `.no-scrollbar` khi cần ẩn (carousel, tab ngang).
3. Vùng cuộn phải có `min-h-0` và chiều cao xác định để scrollbar hoạt động đúng.

### 5.6 Layout & chuyển động

1. Container page `max-w-[1200px]`, `data-scroll-behavior="smooth"`, vùng cuộn có `min-h-0`.
2. Mobile ưu tiên dùng một tay: bottom navigation kính, safe-area `env(safe-area-inset-bottom)`.
3. Chuyển động 160–200ms, easing `cubic-bezier(0.16, 1, 0.3, 1)`; luôn tôn trọng `prefers-reduced-motion` (đã xử lý toàn cục).

### 5.7 Class ngữ nghĩa dùng chung (bắt buộc thay cho utility màu literal)

Mọi class dưới đây nằm trong `app/globals.css` và tự đổi theo Light/Dark + accent preset. **Không** viết lại màu literal (`slate-*`, `sky-*`, `emerald-*`, `amber-*`, `rose-*`) trong component mới.

| Nhóm | Class | Thay cho |
|---|---|---|
| Chữ | `.text-strong`, `.text-muted`, `.text-subtle` | `text-slate-900/700`, `text-slate-600/500`, `text-slate-400` (kèm `dark:`) |
| Viền | `.border-hairline`, `.border-hairline-strong`, `.divide-hairline` | `border-slate-100/200/300`, `divide-slate-100` |
| Bề mặt phụ | `.surface-muted`, `.surface-muted-strong` | `bg-slate-50`, `bg-slate-100` |
| Ô nhập | `.field` (+ `.field-sm`, `.field-lg`, `.field-icon`, `textarea.field`, `select.field`) | `w-full min-h-[38px] rounded-xl border … px-3 text-sm` |
| Chiều cao control | `.control-h-xs` (34px), `.control-h-sm` (36px), `.control-h` (38px), `.control-h-lg` (42px) | `min-h-[34/36/38/42px]` |
| Accent | `.bg-accent-solid`, `.bg-accent-soft`, `.text-accent`, `.border-accent`, `.hover:text-strong`, `.hover:bg-surface` | `bg-sky-600 hover:bg-sky-700`, `bg-sky-50`, `text-sky-700` |
| Thẻ đang chọn | `.surface-selected` | `ring-1 ring-inset border-accent` (ring mặc định là `currentColor` → halo trắng ở dark) |
| Trạng thái | `.notice`, `.notice-warning/-danger/-success`, `.text-success/-warning/-danger`, `.border-*`, `.bg-*-soft` | `bg-amber-50 border-amber-200 text-amber-800`, `bg-emerald-50`… |
| Lớp phủ / đổ bóng | `.scrim`, `.surface-dim`, `.shadow-soft`, `.shadow-overlay`, `.track-inactive` | `bg-slate-900/50`, `bg-slate-900/20`, `shadow-xs`, `shadow-xl`, `bg-slate-300` |
| Bề mặt nền | `.surface-base`, `.surface-base-strong`, `.border-strong`, `.bg-invert` | `bg-white`, `bg-white/90`, `border-slate-900`, `bg-slate-900 text-white` |

Quy tắc:
1. Chiều cao, màu, bo góc của ô nhập và nút lấy từ token/biến (`--control-*`, `--field-*`) — muốn đổi toàn app thì sửa `app/globals.css`, không sửa từng màn.
2. Ô mật khẩu **BẮT BUỘC** dùng `PasswordInput` (`components/tm-ui/PasswordInput.tsx`): có nút hiện/ẩn, `aria-label` cho ô nhập, `inputSize` khớp `field-sm/md/lg`.
3. Class ngữ nghĩa là CSS thường (không thuộc layer Tailwind) nên **không** gắn biến thể Tailwind lên chúng (`hover:text-strong` phải dùng đúng class đã định nghĩa sẵn trong globals, không tự viết `focus:text-strong`).

---

## 6. Form, validation & overlay

1. Mọi ô nhập có `maxLength` hợp lý; validate bằng **Zod** (`zod` đã có trong dependencies) trước khi gọi API.
2. Mọi modal / slideover / popover phải render qua **React Portal** (`createPortal`) ra `document.body` để không kẹt `z-index` trong card/bảng; đóng được bằng `Esc` và click backdrop.
3. Không dùng `position: absolute` cho overlay trong bảng/card. Không tự viết `<select>` native cho bộ lọc phức tạp — dùng component chọn chung trong `components/tm-ui/`.
4. Trạng thái loading/empty/error phải hiển thị rõ ràng; không để màn hình trắng khi gọi API.

---

## 7. Dữ liệu thật & lưu trữ

1. **Không** khởi tạo state nghiệp vụ bằng dữ liệu demo `INITIAL_*`. Mọi màn hình đọc/ghi qua `/api/v1/*` (server) hoặc Firestore (client, khi đã đăng nhập Firebase).
2. Hai nguồn dữ liệu hợp lệ: **Firestore** cho tài khoản parent/student (real-time, offline), **MongoDB** cho CMS/admin/người dùng staff.
3. Nếu MongoDB chưa cấu hình, hệ thống chạy in-memory (`/api/v1/health` báo `databaseMode: "in-memory"`) — mọi thay đổi mất khi restart. Không coi in-memory là môi trường production.
4. Ghi offline phải đi qua `lib/offlineQueue.ts`; không tự thêm cơ chế queue riêng.
5. Serializer backend phải chịu được dữ liệu cũ/kế thừa (field thiếu, kiểu lệch), không crash khi gặp bản ghi legacy.
6. **Provider catalog** (AI + storage): built-in nằm trong `server/providers/providerCatalog.ts`, custom lưu ở collection `provider_definitions`. Adapter (cách chuẩn hoá endpoint/credentials, test, upload, delete) nằm trong `server/providers/registry.ts` — hiện có `s3`, `supabase`, `cloudinary`, `uploadthing`. Adapter UploadThing dùng token (UTApi) và file công khai `*.ufs.sh`; các adapter S3-family dùng key S3 thuần. Adapter Cloudinary gọi REST (`/auto/upload`, `/<type>/destroy`) và lưu `storagePath` dạng `<resource_type>:<public_id>`; các adapter khác dùng key S3 thuần. Form admin dựng động từ `fields[]` của `ProviderDefinitionView` — không hard-code input theo từng provider, không dùng enum provider cố định trong zod/component. Muốn thêm nguồn mới: thêm definition (built-in hoặc custom qua `/api/v1/admin/providers/catalog`) hoặc thêm adapter, không sửa panel.
7. **Thư viện học liệu** nhận 3 loại: `image` (PNG/JPEG/WEBP/GIF, ≤10MB), `audio` (MP3/WAV/OGG/WEBM/M4A, ≤10MB), `document` (PDF/DOCX/XLSX/PPTX/DOC/TXT/CSV/MD/ZIP, ≤25MB). Allowlist nằm ở `server/modules/storage.ts`; đừng nới MIME ở client mà bỏ qua server.
8. **Provider UI tách module**: `components/admin/providers/AiProvidersPanel.tsx` và `StorageProvidersPanel.tsx` (dùng chung `ProviderFieldInputs`). Hai panel render trực tiếp trong AdminWorkspace dưới hai section riêng: `ai-providers` và `storage-providers` (không còn tab switcher). Thêm/sửa/đổi khóa mở trong `SlideOver`, thao tác dòng nằm ở `ActionMenu`, xác nhận xóa ở `ConfirmDialog`. Danh sách model không render hết ra card: card chỉ hiện model mặc định hiện tại và nút mở `Modal` chọn model (có tìm kiếm), lưu bằng `updateAIProviderModels`. Trang kho lưu trữ render toàn bộ catalog (`supportedProviders`) thành grid card; mỗi card có nút "Kết nối nhanh" khi `quickConnect[key]` báo env đã đủ, nút cấu hình thủ công mở `SlideOver` với provider đã chọn, và badge "Đã kết nối" theo connection đang hoạt động.

---

## 8. Xác thực & phân quyền

1. Hai luồng độc lập: **consumer** (Firebase Auth — parent 3–11, student 12–18) và **staff** (`@tuanmjnh/tm-auth` độc lập qua `server/auth/staffAuth.ts`, tự quản lý tài khoản trên MongoDB qua `@tuanmjnh/tm-mongo` và đồng bộ `ROOT_*` / `ADMIN_*` từ env). Không trộn session của hai luồng.
2. Route admin bắt buộc đi qua `server/auth/guards.ts`; kiểm tra role/permission từ `packages/contracts/permissions.ts`.
3. Không trả secret/connection string ra response; response cá nhân hoá phải `Cache-Control: private, no-store`.

---

## 9. i18n & nội dung

1. Chuỗi UI tập trung ở `lib/i18n/messages.ts`; mặc định `vi`, hỗ trợ `en`. Không hard-code chuỗi tiếng Việt rải rác trong component mới.
2. Nội dung học (bài học, truyện) đến từ CMS/API, không nhúng vào component.
3. Nội dung cho trẻ 3–5 tuổi phải qua bước safety review của CMS trước khi publish.

---

## 10. Kiểm tra bắt buộc trước khi hoàn tất

Chạy và đảm bảo **tất cả** thoát với code `0` (dùng `pnpm run …` ở local, `npm run …` trên Google AI Studio):

```bash
pnpm run typecheck      # tsc --noEmit
pnpm run lint           # eslint . (eslint-config-next + firestore rules)
pnpm run check:boundary # node scripts/check-client-boundary.mjs
```

Trước khi bàn giao thay đổi lớn: `pnpm run build` phải pass.

Lưu ý môi trường:

- **Quy ước 1 lockfile duy nhất (`pnpm-lock.yaml`) — BẮT BUỘC**:
  - Chỉ giữ và commit duy nhất `pnpm-lock.yaml`; tuyệt đối **không** commit `package-lock.json`, `bun.lock`, `bun.lockb` hoặc `yarn.lock` (đã chặn trong `.gitignore`).
  - Mọi thay đổi trong `package.json` phải đồng bộ `pnpm-lock.yaml` bằng `pnpm install` (hoặc `pnpm install --lockfile-only`) trong cùng lần sửa/commit.
  - Nếu công cụ bên ngoài (như Google AI Studio dùng `npm`/`bun`) có sửa `package.json`, cần chạy `pnpm install` ở local rồi commit cả `package.json` + `pnpm-lock.yaml` trước khi push lên GitHub CI (`pnpm install --frozen-lockfile`).
  - Không đặt `"packageManager"` cố định trong `package.json` và không tạo `.npmrc` chứa key riêng của pnpm; không chạy `npm install` đè lên `node_modules` do pnpm tạo.
- **pnpm 11+**: mọi setting (`shamefullyHoist`, `strictPeerDependencies`, `autoInstallPeers`, `overrides`, `allowBuilds`) nằm trong `pnpm-workspace.yaml`, **không** đặt trong `package.json` hay `.npmrc`. `onlyBuiltDependencies` đã bị bỏ; thêm gói cần postinstall vào `allowBuilds` với giá trị `true`.
- Dev server: `pnpm run dev:local` hoặc `pnpm exec next dev --hostname 127.0.0.1 --port 3111` (AI Studio: `bun run dev` / `npm run dev`). Next.js 16 chỉ nhận `--hostname`/`-H`, **không** nhận `--host`.
- Env được Next.js nạp tự động từ `.env` / `.env.local` (và Cloudflare/Vercel/Netlify inject `process.env` lúc runtime); không tự gọi `dotenv` trong code server. Cấu hình Firebase đọc 100% từ biến môi trường `NEXT_PUBLIC_FIREBASE_*` / `FIREBASE_PROJECT_ID`, **không** dùng `firebase-applet-config.json`.
- Deploy hỗ trợ Cloudflare (`pnpm run cf-build` → `wrangler`), Vercel, Netlify (`next build`). Không commit `.env*` (trừ `.env.example`) hoặc `firebase-applet-config.json`.
- **Nợ kỹ thuật đã biết**: 4 rule tư vấn của React Compiler (`react-hooks/set-state-in-effect`, `refs`, `purity`, `immutability`) đang tắt trong `eslint.config.js` vì codebase chưa chuyển sang pattern của React Compiler; bật lại khi refactor state/effect.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
