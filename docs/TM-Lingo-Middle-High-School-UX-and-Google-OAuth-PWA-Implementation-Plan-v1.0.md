# TM-Lingo — Middle School & High School UX Profiles + Google OAuth/PWA iOS Implementation Plan

> **Version:** 1.0  
> **Date:** 2026-12-10  
> **Project:** `tuanmjnh/tm-lingo`  
> **Branch audited:** `main`  
> **Document type:** Product UX specification + technical implementation plan for AI coding agents  
> **Primary stack found in repository:** Next.js 16 App Router, React 19, TypeScript, Tailwind CSS 4, Firebase Authentication, MongoDB Atlas, TM-Hub IAM, OpenNext/Cloudflare deployment scripts.  
> **Language:** Vietnamese working specification; user-facing UI must continue to support Vietnamese and English.

---

## 0. Mission, decisions, and implementation rules

### 0.1 Mission

Upgrade the existing TM-Lingo product so it supports three distinct learning experiences without splitting the product into separate applications:

1. **Child / Preschool:** preserve the existing preschool experience and its short, playful, highly guided activities.
2. **Middle School:** create a dedicated UX profile for lower-secondary learners. It should feel modern, social-age-appropriate, guided, motivating, and easier to explore than the preschool experience.
3. **High School:** create a separate UX profile for upper-secondary learners. It should feel like a personal study workspace focused on goals, courses, skills, assessments, study planning, and progress.

Both Middle School and High School must support the complete learning-goal catalog:

- IELTS
- School English
- Communication
- TOEIC
- Academic English
- Other languages

These are product capabilities, not six unrelated applications. Reuse the current shared lesson, story, language, AI, progress, and content engines.

Add robust Google Sign-In on iOS/iPhone and installed PWA environments while preserving desktop browser sign-in. Continue using the existing Firebase Authentication provider for parent/guardian accounts. Do not replace the existing TM-Hub IAM system for internal staff/admin accounts.

### 0.2 Locked product decisions

| Decision | Required direction |
|---|---|
| Middle School vs High School | **Two separate UX Profiles**, not one profile with only different colors or content. |
| Shared platform | One TM-Lingo application, shared learning engine, shared contracts, and shared backend. |
| Middle School feel | Modern guided learning workspace; not preschool cartoons and not a dense LMS. |
| High School feel | Independent Study Workspace; goal-first, information-dense where useful, but not visually crowded. |
| Goals | All six goals above must be represented in the product model and UI for both profiles. Availability of specific learning materials must be truthful and data-driven. |
| Learner level | Separate age/grade profile from actual language proficiency. Grade must never be treated as a CEFR level. |
| Language support | Use the existing Language Registry and its capability flags. Never claim a language is supported for speech, UI, or TTS unless that capability is enabled. |
| Parent and staff authentication | Parent/guardian: Firebase Auth. Staff/admin/teacher: TM-Hub IAM. Do not merge their roles or trust a client-selected role. |
| Google OAuth desktop | Popup flow is allowed in a normal desktop browser. |
| Google OAuth mobile/PWA | Full-page redirect flow for iOS/iPadOS, Android/mobile, and standalone PWA. Do not use popup flows for these environments. |
| PWA | Extend the existing Next.js metadata, manifest, PWA install, and `push-sw.js` implementation. Do not add duplicate tags or a second competing service worker. |
| Accessibility | Do not disable browser zoom with `user-scalable=no` or `maximum-scale=1`. Keep pinch zoom available. |
| Migration | Additive and backward-compatible wherever possible. No destructive profile, progress, account, or Firestore/Mongo migration without an explicit audited migration plan. |

### 0.3 Non-goals

- Do not rewrite TM-Lingo from scratch.
- Do not create separate apps or separate databases for Middle School and High School.
- Do not replace Firebase Auth with Supabase, Auth.js, NextAuth, or a custom OAuth server in this task.
- Do not replace TM-Hub IAM or change the staff role model.
- Do not duplicate Lesson Player, Activity Renderer, Story Reader, AI Provider, Language Registry, or progress storage for each profile.
- Do not invent completed IELTS/TOEIC scores, curriculum, official test claims, or language capabilities when real content/configuration is absent.
- Do not implement native iOS/Android binaries as part of this PWA task. The deliverable is the web/PWA implementation unless the repository already has a native wrapper that must be supported.

---

## 1. Repository audit baseline — read this before editing

The following is the repository baseline observed on `main` while preparing this specification. AI agents must re-check the current branch before implementation because files may have changed after this audit.

### 1.1 Current project stack and structure

- `package.json` declares Next.js `^16.4.6`, React `^19.3.1`, TypeScript `^5.9.3`, Tailwind CSS `^4.3.5`, Firebase `^13.4.0`, MongoDB `^6.22.0`, and Zod `^4.6.7`.
- Source code is rooted at the repository root; do not introduce a `src/` directory.
- Next.js App Router is under `app/`.
- Shared UI is under `components/tm-ui/`.
- App shell and application-level navigation are under `components/shell/`.
- Feature components are under `components/<feature>/`.
- Shared contracts are under `packages/contracts/`.
- Client-safe Firebase setup/auth code is under `lib/`.
- Server-only auth and database code is under `server/`.
- Existing architecture guide: `docs/TM-Lingo-Architecture-v2.0.md`.
- Repository operating constraints: `AGENTS.md`.

**Important documentation drift:** `docs/TM-Lingo-Architecture-v2.0.md` still describes Next.js 15 and some older assumptions, while the current package uses Next.js 16.4.6. Do not blindly copy obsolete architecture examples. Update the architecture document in a separate, scoped change only after verifying the actual implementation.

### 1.2 Existing age and learner models

`packages/contracts/types.ts` already declares:

- `AgeGroupStage`, including `preschool`, `primary_lower`, `primary_upper`, `middle_school`, `high_school`, and `custom`.
- `LearningLevel`, covering starter through advanced.
- `AgeGroupUiProfile`, which already stores visual density, typography scale, touch target, accent tone, illustration emphasis, phonetic/explanation preferences, default audio speed, daily minutes, recommended modes, interaction pacing, and gamification style.
- `AgeGroupConfig`, which holds a stage, age range, grades, labels, descriptions, CEFR range, default learning level, content status, and UI profile.
- `LearnerProfile`, which currently includes `ageYears`, `ageBand`, optional `gradeLevel`, and learner preferences.
- `LocaleConfig`, which contains independent flags for learning, explanation, UI, TTS, and speech recognition support.

**Implementation implication:** build on the current age-group registry and UI-profile model. Do not introduce a second disconnected age-group system. Review how age-group data is seeded, loaded, edited in `AdminAgeGroupsPanel`, and resolved by onboarding before changing any contracts.

### 1.3 Existing authentication implementation

The current repository already uses Firebase Authentication for parent accounts:

- `lib/firebase.ts` initializes Firebase App, Firebase Auth, Firestore, Google provider, and optional messaging.
- Firebase can be initialized from build-time `NEXT_PUBLIC_FIREBASE_*` values or runtime config returned by `/api/v1/auth/firebase-config`.
- The runtime config endpoint currently falls back to `<projectId>.firebaseapp.com` when `authDomain` is missing.
- `lib/firebaseAuth.ts` exports `signInParentWithGoogle()`, currently implemented with `signInWithPopup()` only.
- The same file exports `getParentIdToken()`, `subscribeParentAuth()`, email/password operations, and sign-out.
- `components/tm-ui/AccountAuthModal.tsx` already exposes a Google sign-in button and delegates the operation to its parent callback.
- `server/auth/firebaseAuth.ts` verifies Firebase ID tokens against Google's public JWKS, fixes Firebase identities to role `parent`, and maps the identity to a MongoDB account record.
- `server/auth/guards.ts` protects parent APIs using the verified Firebase identity.
- Staff/admin auth is separate and uses TM-Hub through `server/auth/hubClient.ts` and staff capability guards.

**Critical gap:** the current `signInParentWithGoogle()` only uses popup. It does not implement platform detection, redirect sign-in, or redirect-result completion. The server token verification foundation should be preserved.

### 1.4 Existing PWA implementation

- `app/layout.tsx` already uses the Next.js Metadata API and declares `manifest: '/manifest.json'`.
- `app/layout.tsx` already declares Apple web-app capability/title and a viewport with `width: 'device-width'`, `initialScale: 1`, and `viewportFit: 'cover'`.
- `public/manifest.json` already declares `display: 'standalone'`, `scope: '/'`, app icons, and a root start URL.
- `hooks/usePWAInstall.ts` already detects iOS/iPadOS, standalone installation, and `beforeinstallprompt` support.
- `components/tm-ui/PWAInstallButton.tsx` already contains iOS Add to Home Screen guidance.
- `public/push-sw.js` is the current functional offline-cache and Web Push worker. It already excludes `/api/v1/auth/`, `/api/v1/admin/`, and notifications from caching.
- `public/sw.js` and `public/dev-sw.js` are legacy cleanup workers that clear old caches, unregister themselves, and refresh tabs. Do not turn these legacy cleanup files into the new functional PWA worker.

**Critical gaps to verify/fix:**

1. `public/push-sw.js` does not currently list every Firebase helper/OAuth path in its no-cache exclusions (notably `/__/auth/` and `/__/firebase/`).
2. Verify the real registration code and its scope before changing it. Keep one clearly-owned functional service worker.
3. `app/globals.css` currently has no explicit `env(safe-area-inset-*)` variables/classes, although `viewportFit: 'cover'` is already enabled.
4. `public/manifest.json` currently uses `orientation: 'portrait-primary'`. Review this because the upgraded learning UI should work in landscape on tablets and phones where the user rotates the device.
5. Validate the actual PNG files, dimensions, alpha channel, and paths. The source references `/apple-touch-icon.png`, `/pwa-192x192.png`, `/pwa-512x512.png`, and `/pwa-maskable-512x512.png`; do not assume a binary file is valid merely because a path is referenced in metadata.

### 1.5 Existing UI and learning components to preserve

The codebase contains useful foundations such as:

- `components/shell/App.tsx`
- `components/home/FamilyHomeDashboard.tsx`
- `components/home/LearningJourneyHub.tsx`
- `components/lesson-player/LessonPlayer.tsx`
- `components/games/GamesHubView.tsx`
- `components/story-reader/StoryReader.tsx`
- `components/student/StudentSelfHub.tsx`
- `components/tm-ui/LearnerOnboardingFlow.tsx`
- `components/tm-ui/AccountAuthModal.tsx`
- `components/tm-ui/PWAInstallButton.tsx`

The main `App.tsx` is a large orchestrator. Avoid adding every new screen, condition, and domain rule to that single file. Extract profile-specific screens, hooks, navigation models, and view components in the existing feature folders while preserving the current shell integration.

### 1.6 Required pre-implementation audit

Before making changes, the coding agent must:

- Read the full `AGENTS.md` and the current architecture document.
- Inspect the current branch and working tree; do not overwrite unrelated user work.
- Trace learner onboarding, age-group loading, age-band resolution, and current profile switching.
- Trace how `LearnerProfile.ageBand` and `gradeLevel` are persisted and migrated.
- Trace where parent auth state is subscribed and where the Firebase ID token is attached to API requests.
- Trace the call site of `signInParentWithGoogle()` and the lifecycle of `AccountAuthModal`.
- Trace service-worker registration and confirm whether `push-sw.js` is the active worker in production and preview deployments.
- Trace the actual deployment target and routing mechanism before deciding how to proxy `/__/auth/*`.
- Inspect current responsive navigation, safe-area styles, and scroll container ownership.
- Record findings in a short implementation note before coding.

---

## 2. Product model: four distinct dimensions

TM-Lingo must not make age, grade, language proficiency, and learning goals represent the same thing.

### 2.1 Dimensions

| Dimension | Example | Controls |
|---|---|---|
| Age / UX Profile | Middle School, High School | Visual language, navigation, information density, activity pacing, safeguarding defaults. |
| School Grade | Grade 7, Grade 11 | School-specific curriculum mapping and grade-based content recommendations. |
| Language Proficiency | A1, A2, B1, B2, C1, or an internal equivalent | Difficulty of language material and assessment placement. |
| Learning Goals | IELTS, School English, Communication, TOEIC, Academic English, Other languages | Learning pathways, dashboard cards, course/assessment recommendations. |

Rules:

- A Grade 8 student may be a Beginner in English.
- A Grade 7 student may be B2 in English.
- A Grade 12 student may choose a beginner course for a new language.
- A learner may have multiple active goals, but only one primary goal at a time for the default dashboard recommendation.
- Changing the learning goal must not silently change the learner's school grade, age group, or language proficiency.

### 2.2 UX Profile IDs

Use stable IDs that are separate from translated labels:

```ts
export type LearnerExperienceProfileId =
  | 'preschool'
  | 'primary_lower'
  | 'primary_upper'
  | 'middle_school'
  | 'high_school';
```

The current `AgeGroupStage` already includes `middle_school` and `high_school`. Prefer mapping from the existing `AgeGroupConfig.stage` rather than storing duplicate fields unless the current data flow proves that a learner may explicitly override their profile.

Recommended resolver contract:

```ts
interface ResolvedLearnerExperience {
  profileId: LearnerExperienceProfileId;
  ageGroupId: string;
  gradeLevel: number | null;
  learningLevel: LearningLevel;
  uiProfile: AgeGroupUiProfile;
  availableGoals: LearningGoalId[];
}
```

The resolver should use the persisted learner profile and the configured age-group registry. A client must not be able to claim a more privileged mode by passing a profile ID in an API request.

### 2.3 Learning Goal catalog

Add or formalize a single typed catalog. Suggested contract:

```ts
export type LearningGoalId =
  | 'ielts'
  | 'school_english'
  | 'communication'
  | 'toeic'
  | 'academic_english'
  | 'other_languages';

export type LearningGoalStatus = 'active' | 'coming_soon' | 'disabled';

export interface LearnerLearningGoal {
  goalId: LearningGoalId;
  priority: number;
  status: 'active' | 'paused' | 'completed';
  targetLocale?: string;
  targetLevel?: LearningLevel;
  targetDate?: string | null;
  createdAt: string;
  updatedAt: string;
}
```

This is a contract proposal, not an instruction to blindly overwrite existing types. First check whether an equivalent goal model already exists. If not, extend the current contracts additively and version the learner document.

Catalog behavior:

- The six goal IDs are stable machine values.
- `label`, `description`, `icon`, `recommendedSkills`, age suitability, prerequisites, and availability are localized/configurable data, not hard-coded differently in every screen.
- Both Middle School and High School can see all six goal types. The recommendation ranking and default emphasis can differ by profile.
- An unavailable course or assessment must show a clear disabled/coming-soon state. Do not use fake placeholder lessons or fabricate completion percentages.
- Multiple goals are allowed. Provide a primary goal selector and secondary goal chips/cards.
- `other_languages` requires choosing one or more enabled target locales from the Language Registry. It is not a hard-coded language list.
- Goals should be associated with course/package metadata using tags such as `goalIds`, `skills`, `learningLocales`, `levelRange`, and `ageBands` (or equivalent existing schema). Do not create a new content copy for every goal if the content can be reused safely.

### 2.4 Recommended default emphasis

All six goals remain selectable in both profiles. The default recommendation should reflect learner context, not restrict access.

| Goal | Middle School default | High School default |
|---|---|---|
| School English | High | Medium |
| Communication | High | High |
| IELTS | Introductory / exploratory | High when selected |
| TOEIC | Introductory / exploratory | Medium / High when selected |
| Academic English | Medium | High |
| Other languages | Medium | Medium / High |

Do not push IELTS or TOEIC mock tests onto younger learners automatically. They may explore those paths if appropriate, but the default experience should not look like an exam-prep product for every student.

---

## 3. Middle School UX Profile

### 3.1 Product identity

**Profile ID:** `middle_school`  
**Audience:** approximately ages 11–14/15, generally lower-secondary grades (commonly grades 6–9 in Vietnam). The configured grade/age group remains authoritative because school systems and age ranges vary.  
**Experience name:** Guided Learning Workspace  
**Design intent:** confident, modern, energetic, organized, and motivating. It should feel appropriate to a young teenager—not like a preschool game and not like a corporate LMS.

### 3.2 Visual direction

- Keep the existing TM-Lingo design-token foundation and Light/Dark themes.
- Use a modern flat UI with restrained gradients/illustrations, clean typography, and well-defined cards.
- Use subtle friendly illustration or iconography; avoid oversized baby mascots and toy-like graphics.
- Use medium information density: a learner should understand the next recommended action immediately.
- Use progress rings, weekly goals, skill progress, badges, and streaks as positive feedback. Do not use public leaderboards or pressure mechanics by default.
- Use consistent icon + label. Never rely on color alone to communicate status.
- Avoid deep glass blur and excessive animation on mobile. Respect `reducedMotion`.

### 3.3 Primary navigation

Suggested desktop sidebar:

1. Home
2. My Learning
3. Explore
4. Practice
5. Progress
6. Stories & Listening (can be a combined library section)

Suggested mobile bottom navigation (maximum five primary items):

1. Home
2. Learn
3. Practice
4. Explore
5. Profile

Stories and audiobooks remain accessible from Explore/Learning Library; do not add too many equal-weight bottom tabs. Use the existing navigation shell and route-state conventions rather than inventing an unrelated router.

### 3.4 Middle School home screen structure

The home screen is a learning launcher, not a parent analytics dashboard.

**Above the fold (mobile first):**

- Greeting and learner identity/avatar.
- Current language and level chip.
- A prominent **Continue Learning** card when an unfinished lesson exists.
- A compact daily/weekly goal progress indicator.
- One primary recommendation (next lesson or practice task).

**Below the fold:**

- Six skill/goal entry points (cards or grouped sections).
- Current learning journey / unit progress.
- Upcoming practice or review reminders.
- Recent stories/audio and saved vocabulary.
- Achievement/badge summary.

Do not render every available dashboard metric on the default screen. Use expandable sections and dedicated Progress views for detail.

### 3.5 Middle School learning discovery

Provide clear entry points for:

- Vocabulary
- Grammar
- Listening
- Speaking
- Reading
- Writing
- Stories / Audiobooks
- Mixed Practice / Quiz

Goal cards should be visible from the Explore screen and optionally in a home “My goals” panel.

### 3.6 Middle School learning flow

Use a guided flow, but do not force unnecessary steps when the learner already has a saved preference.

Recommended sequence:

1. **Choose a goal** — only during onboarding, when no goal is configured, or when the learner deliberately changes goals.
2. **Choose learning language** — only when there are multiple supported choices. Default to the last-used locale.
3. **Choose skill or topic** — e.g. vocabulary, grammar, listening, speaking, reading, writing, or a curriculum topic.
4. **Choose a lesson/package** — show level, duration, and learning outcome.
5. **Choose activity mode** — only when multiple modes are supported by the selected package. Skip this step when there is only one meaningful mode.
6. **Learning Stage** — focus on one activity, answer, feedback, and progress. Keep the main CTA visible.
7. **Completion** — concise summary plus one useful next action (continue next lesson, review vocabulary, or try related practice).

The learner can return to the current lesson without repeating the whole flow.

### 3.7 Middle School motivation

- Daily goal and weekly progress can encourage consistency.
- Badges should reward effort, completion, and improvement—not compare learners publicly.
- Streaks should be configurable and should not shame learners for missing a day.
- Practice mistakes should produce useful explanations and a retry path.
- Avoid punitive red screens, countdowns, and forced social ranking.

---

## 4. High School UX Profile

### 4.1 Product identity

**Profile ID:** `high_school`  
**Audience:** approximately ages 15–18, generally upper-secondary grades (commonly grades 10–12 in Vietnam). The configured age-group/grade registry remains authoritative.  
**Experience name:** Independent Study Workspace  
**Design intent:** mature, focused, efficient, goal-oriented, and self-directed.

High School must not look like the Middle School interface with more text. It needs a different information architecture and a more independent study model.

### 4.2 Visual direction

- Use typography-led layouts, deliberate whitespace, clear hierarchy, restrained accent colors, and precise progress/data visualization.
- Keep a clean flat workspace; glass surfaces can remain part of the design system but should be restrained, especially on mobile.
- Use charts, tables, timers, schedules, and structured course lists where they improve the task.
- Reduce mascot/illustration emphasis. Use diagrams, editorial illustrations, and language-learning media instead.
- Use a calm visual language; avoid childish stars, oversized rewards, and arcade-style effects.
- Provide Light/Dark/System themes through the existing appearance system.

### 4.3 Primary navigation

Suggested desktop sidebar:

1. Dashboard
2. My Courses
3. Skills
4. AI Tutor
5. Exam Preparation
6. Study Planner
7. Progress & Insights
8. Library / Stories

Suggested mobile bottom navigation (maximum five primary items):

1. Dashboard
2. Courses
3. AI Tutor
4. Planner
5. Progress

Exam Preparation, Skills, and Library can be sub-pages within Courses/Explore or overflow navigation. Do not overcrowd the bottom bar.

### 4.4 High School dashboard structure

**Above the fold:**

- Welcome and current primary goal.
- Current proficiency level and target (if configured).
- Weekly study time / weekly goal.
- Continue Learning / Resume Course.
- Today's Study Plan with the next 2–3 actionable tasks.

**Main workspace sections:**

- Active goals and target dates.
- Course/program progress.
- Skill-level summary: Listening, Speaking, Reading, Writing, Vocabulary, Grammar.
- Upcoming assessment or practice due.
- Suggested AI Tutor action.
- Recent learning activity and weak-area recommendations.

**Secondary views:**

- Full Progress & Insights.
- Study Planner calendar/list.
- Practice history.
- Saved vocabulary and notes.
- Reading/listening library.

Do not put all analytics, all courses, and all content libraries on one infinitely long dashboard. Use dedicated views and compact summaries.

### 4.5 Goal-oriented High School workflows

The High School profile should support the six complete goals through distinct learning pathways:

#### A. IELTS

- Goal setup: target band, current estimated level, target date, and priority skills.
- Four skill areas: Listening, Reading, Writing, Speaking.
- Vocabulary and Grammar support tied to the selected skill.
- Practice by question type and skill; timed and untimed modes.
- Mock test mode only when a complete test dataset and scoring rules exist.
- Writing feedback should use a transparent rubric and explain improvement areas.
- Speaking practice may include speech recognition/AI feedback where the locale and device support it.
- Never label an AI-estimated result as an official IELTS band or official assessment.

#### B. School English

- Grade/curriculum mapping must be configurable, not hard-coded to one textbook.
- Group content by grade, term/unit, topic, grammar, vocabulary, reading, listening, and writing.
- Allow a learner to revise earlier grade topics when diagnostics show a gap.
- Provide explanations in the configured explanation locale.
- Support teacher/parent-selected assignments only if the existing roles and assignment model support them.

#### C. Communication

- Real-life scenarios: introductions, school, travel, shopping, presentations, interviews, problem solving, and everyday conversations.
- Dialogue practice with text and audio.
- Optional AI role-play with clear start/stop and retry controls.
- Pronunciation guidance should be supportive and uncertainty-aware.
- The learner can select scenario, difficulty, locale, and speaking pace.

#### D. TOEIC

- Separate Listening and Reading paths, with configurable test strategy and timed practice.
- Vocabulary and grammar review tied to weak question types.
- Add Speaking/Writing only when those modules are explicitly supported in the product's TOEIC scope; do not imply that every TOEIC test package includes them.
- Do not produce a predicted score unless there is a documented, calibrated scoring model and enough validated assessment material.

#### E. Academic English

- Academic vocabulary and collocations.
- Reading longer texts, identifying claims/evidence, inference, and summarization.
- Note-taking, paraphrasing, structured writing, and presentations.
- Support citation/source awareness for research-style tasks where applicable.
- Difficulty should follow proficiency and topic complexity, not age alone.

#### F. Other languages

- Select any enabled target language from Language Registry.
- Show capability badges for learning content, explanations, TTS, and speech recognition based on `LocaleConfig`.
- Separate learning locale from interface locale and explanation locale.
- Provide language-specific pronunciation/transliteration rules only when content is available.
- Reuse vocabulary, lesson, story, and activity engines; do not duplicate the app per language.

### 4.6 High School goal setup flow

Recommended sequence:

1. Select one primary goal and optional secondary goals.
2. Select target language (if the selected goal requires it).
3. Define target outcome (e.g. target level, exam band, school grade/unit, communication scenario, or general proficiency).
4. Complete a placement/diagnostic activity if available; allow “I don't know my level”.
5. Choose target date and weekly study commitment (optional).
6. Generate a study plan from real available content.
7. Review and adjust the plan before activating it.

A learner must be able to skip the target date or diagnostic where appropriate. Never block learning merely because the learner does not know their CEFR level.

### 4.7 High School study planner

- Provide day/week views and a simple list view.
- Support recommended tasks, manual tasks, due reviews, and assessments.
- Show estimated duration and goal/skill association.
- Avoid over-scheduling. A learner should be able to change their available time.
- Completed tasks update learning progress through the existing progress services.
- If offline, queue only safe progress events using the current offline queue mechanism; reconcile with the server when online.

### 4.8 AI Tutor workspace

AI Tutor should be a learning tool, not a generic unbounded chat window.

Modes may include:

- Explain a concept or grammar point.
- Ask a question about a lesson.
- Give hints before showing a solution.
- Review a learner-written answer with a transparent rubric.
- Role-play a communication scenario.
- Help plan a revision session.
- Explain vocabulary in the selected explanation locale.

Requirements:

- Keep lesson/goal/level context attached to a tutor session only when relevant and authorized.
- Offer Socratic hints before full solutions for school exercises when appropriate.
- Clearly distinguish suggestions, estimated feedback, and deterministic quiz results.
- Add safe content controls and age-appropriate response policies.
- Do not send unnecessary personally identifiable information in AI prompts.
- Do not retain chat transcripts forever by default. Follow the product's data-retention and parent/learner privacy settings.

---

## 5. Shared Learning Experience and activity flow

Middle School and High School have different discovery/workspace experiences, but should use the same core learning engine.

### 5.1 Shared Learning Stage

Preserve the current Lesson Player and renderer registry. Refactor its layout incrementally into a shared stage layout if necessary:

- `LearningStageLayout`
- `StageHeader`
- `StageProgress`
- `StageCanvas`
- `StageFeedback`
- `StageFooter`
- `StageSettingsSheet`

The layout should support both UX profiles through configuration, not duplicated activity logic.

**Middle School presentation:** more guided instructions, clearer progress cues, slightly larger visual prompts, short transitions, and positive feedback.

**High School presentation:** compact stage header, clear activity metadata, less decorative feedback, keyboard-friendly interactions, timer where appropriate, and optional explanation/notes panels.

### 5.2 Responsive viewport behavior

The activity itself should not force the entire document to scroll for ordinary interactions.

Use a layout model equivalent to:

```css
.learning-stage {
  min-height: 100dvh;
  display: grid;
  grid-template-rows: auto minmax(0, 1fr) auto;
}

.learning-stage__canvas {
  min-height: 0;
  overflow: auto;
  overscroll-behavior: contain;
}
```

Implementation details:

- Provide a `100vh` fallback where needed, then prefer `100dvh`.
- Set `min-height: 0` on nested flex/grid children that must shrink.
- Apply safe-area padding to fixed/sticky header and footer.
- Keep primary answers and next/back controls reachable without page-level scroll.
- Allow the activity canvas itself to scroll if its content genuinely exceeds available height.
- Do not clip focus outlines, answer labels, text selection, or keyboard focus.
- Handle keyboard appearance on mobile without covering the active input.
- Respect reduced motion and device orientation changes.

Suggested viewport QA matrix:

- 360×800
- 375×812
- 390×844
- 412×915
- 740×360 (landscape phone)
- 768×1024 (tablet portrait)
- 1024×768 (tablet landscape)
- 1280×720
- 1366×768
- 1920×1080

### 5.3 Scrolling and information density

- One main content scroll container per page.
- Avoid nested vertical scroll areas unless a clear panel boundary requires one.
- Keep dashboard content to summary cards and actionable information.
- Put full reports, charts, large lists, and course catalogs on their own pages.
- Desktop can use a sidebar plus content canvas; mobile should use a compact top bar and bottom navigation.
- Do not let every screen inherit the preschool shell's visual density or navigation rules.

### 5.4 Shared completion flow

After an activity or lesson:

1. Save the progress event through the existing authenticated API/service path.
2. Show a concise result and what the learner practiced.
3. Show a useful explanation/review option where relevant.
4. Recommend one next step based on the active goal, current skill, proficiency, and content availability.
5. Provide a clear return to dashboard/course.

Avoid generating a long scroll page of badges, metrics, and unrelated suggestions after every lesson.

---

## 6. UX Profile resolution and data/API design

### 6.1 Resolve profile consistently

There should be one shared resolver used by:

- Learner onboarding.
- App shell/navigation.
- Home dashboard routing.
- Lesson/experience preset selection.
- Content recommendation.
- Goal selection and planner.
- Parent/guardian learner settings.

Resolve profile in this order:

1. Read the learner's authenticated/persisted profile.
2. Resolve its `ageBand` to an enabled `AgeGroupConfig`.
3. Use the configured `AgeGroupConfig.stage` and `uiProfile`.
4. Validate grade and age against configured rules; show a correction flow when data conflicts.
5. Apply a deliberate learner/parent override only if the product supports and records that override explicitly.
6. If no profile is available, route to onboarding or a safe default; do not guess from the current browser viewport.

### 6.2 Backward-compatible learner profile changes

Before extending `LearnerProfile`:

- Search for existing goal preferences, profile IDs, age-band IDs, and preference storage.
- Avoid duplicating values already represented by `ageBand`, `gradeLevel`, or existing settings.
- If adding `learningGoals`, make it optional for old documents and normalize missing values in a shared mapper.
- If adding `primaryLearningGoalId`, ensure it references one of the selected active goals.
- Add a schema version only when the migration path actually requires one. Current `LearnerProfile` already has `schemaVersion`.
- Ensure API schemas validate values via Zod before persistence.

Recommended additive API behavior (adapt to current route conventions):

- `GET learner profile`: returns normalized experience profile and active goals.
- `PATCH learner preferences/goals`: validates goal IDs, locales, target level, priority, and target date.
- `GET learning recommendations`: receives server-derived learner context and returns only published, available content.
- `GET goal catalog`: returns localized, configurable goal metadata and current availability.

Do not trust client-submitted `parentAccountId`, `learnerId`, role, age group, or profile privilege. Derive access from the authenticated parent/session and verify learner ownership server-side.

### 6.3 Content metadata and recommendations

Check for equivalent fields before adding new ones. Learning packages and course metadata should be filterable by:

- `goalIds`
- `skillIds`
- `learningLocales`
- `explanationLocales`
- `levelRange` or current learning-level model
- `ageBands` / supported UX profiles
- `topicId`
- `duration`
- `assessmentType`
- publication status/version

Recommendation rules:

- Never recommend a draft, archived, or unpublished package to a learner.
- Never recommend a language capability that is disabled in the Language Registry.
- Prefer the current primary goal, but allow exploration of secondary goals.
- Use learning level and diagnostic evidence rather than school grade alone to determine difficulty.
- If no content matches, return an honest empty state with a route to Explore or a content-availability message.

### 6.4 Parent and learner account relationship

Google OAuth in this task is for the parent/guardian account unless the existing product has an explicitly reviewed student account flow.

- Do not create a separate Firebase identity for every child by silently reusing the parent's Google credential.
- Parent/guardian remains the owner of learner profiles.
- Child profiles and learning progress remain associated with the validated parent account using the existing ownership model.
- Preserve the staff/admin TM-Hub identity boundary.
- Do not allow a Firebase parent token to become `teacher` or `admin` based on request data.

---

## 7. Google OAuth implementation — Firebase Authentication

### 7.1 Target architecture

Use the existing Firebase Auth integration. Do not introduce another auth provider in this scope.

```text
Parent/Guardian
    |
    v
AccountAuthModal / Account Sign-in UI
    |
    v
signInParentWithGoogle()
    |
    +-- Desktop browser, normal top-level context
    |       -> signInWithPopup(auth, googleProvider)
    |
    +-- iPhone / iPad / Android / mobile / installed PWA
            -> signInWithRedirect(auth, googleProvider)
                       |
                       v
             Google account selection / consent
                       |
                       v
             Firebase auth handler on configured authDomain
                       |
                       v
             Return to TM-Lingo origin
                       |
                       v
             getRedirectResult(auth) exactly once
                       |
                       v
             Firebase onAuthStateChanged()
                       |
                       v
             getParentIdToken() -> Authorization: Bearer <Firebase ID token>
                       |
                       v
             Existing /api/v1 parent guard verifies token server-side
```

The browser must perform a **top-level navigation** for redirect authentication. Do not embed Google's sign-in page in an iframe, modal iframe, or popover.

### 7.2 Adaptive platform detection

Add a small client-safe utility, for example `lib/platform.ts` or the repository's existing utilities folder. Reuse it instead of scattering user-agent checks across components.

Suggested interface:

```ts
export interface PlatformInfo {
  isIOS: boolean;
  isAndroid: boolean;
  isMobile: boolean;
  isStandalone: boolean;
  isEmbedded: boolean;
  shouldUseRedirectAuth: boolean;
}
```

Detection requirements:

- Guard `window`, `navigator`, and `document` so the utility is safe to import in Next.js server rendering.
- Detect iPhone/iPad/iPod from the user agent.
- Detect iPadOS devices that report a desktop-like `MacIntel` platform with more than one touch point.
- Detect Android from the user agent.
- Detect mobile browser user agents with a conservative fallback.
- Detect PWA standalone using `matchMedia('(display-mode: standalone)')` and iOS `navigator.standalone` where present.
- Detect embedded/iframe context safely (`window.self !== window.top` inside try/catch).
- Treat iOS, iPadOS, Android/mobile, and standalone PWA as redirect environments.
- Use popup only in a normal top-level desktop browser.
- Do not treat a desktop touch-screen laptop as a phone just because it supports touch.

Suggested logic:

```ts
shouldUseRedirectAuth =
  isIOS || isAndroid || isMobile || isStandalone;
```

The utility must return a neutral server-safe result when `window` is unavailable.

### 7.3 Firebase auth flow changes

Refactor the existing `signInParentWithGoogle()` rather than adding a second unrelated Google function.

Required behavior:

1. Call `ensureFirebaseClientReady()` before using Firebase Auth.
2. Fail with a localized configuration message if Firebase is not configured.
3. Set the existing `browserLocalPersistence` unless current product policy intentionally chooses another persistence mode. Do not write Google OAuth tokens manually.
4. Keep `googleProvider` and its account chooser configuration (`prompt: 'select_account'`) unless a tested UX decision changes it.
5. For redirect platforms:
   - Save a lightweight redirect-in-progress marker and a sanitized same-origin return path in `sessionStorage` if available.
   - Store no access token, ID token, refresh token, password, or raw provider credential in web storage.
   - Call `signInWithRedirect(auth, googleProvider)` from the direct user action.
   - Do not continue trying to update the modal after the navigation begins.
6. For desktop browser:
   - Call `signInWithPopup(auth, googleProvider)`.
   - Return the resulting user using the current function contract or a compatible result type.
7. Handle popup blocked, popup closed, unauthorized domain, operation not allowed, network failure, and cancelled redirect errors with localized messages.
8. Prevent duplicate clicks while authentication is in progress.
9. Preserve the intended app route after redirect, but accept only a relative same-origin path. Never redirect to an untrusted URL read from query parameters.

Do not call `window.open()` as a workaround. Do not use an iframe for Google OAuth.

### 7.4 Redirect-result handling

Add one client-side bootstrap/initialization path that calls `getRedirectResult(auth)` after Firebase is ready.

Requirements:

- Run only in the browser.
- Ensure Firebase config initialization has completed before calling `getRedirectResult`.
- Execute once per app/auth initialization. React Strict Mode must not cause double redirect-result processing.
- Handle both a successful `UserCredential` and a `null` result (normal when the page did not return from a redirect).
- On success, let the existing auth-state subscription hydrate the signed-in user and existing API token flow.
- Clear the redirecting marker on success, failure, and terminal no-result handling.
- On error, show a localized recoverable error and allow retry.
- Do not treat a marker in `sessionStorage` as authentication proof.
- Do not create a new user session from client-provided email/name alone.
- Do not make the whole app wait indefinitely for redirect processing. Show a localized loading state only while the actual operation is pending.

A small idempotent service function or a bootstrap hook is preferred. Avoid calling `getRedirectResult` independently from multiple screens, modals, and providers.

### 7.5 Firebase `authDomain` and Safari/ITP compatibility

This is a critical deployment configuration, not merely a frontend code change.

Firebase documents that `signInWithRedirect()` uses a cross-origin helper iframe/domain. Browsers that block third-party storage—including Safari 16.1+—can break the redirect flow when the helper domain is cross-origin. The production deployment must select and test one of Firebase's supported same-site approaches.

**Preferred approach for TM-Lingo production:** configure the Firebase auth helper under the same first-party application domain when supported by the actual hosting platform.

Possible approaches:

**Option A — Firebase Hosting custom domain**

- If the app is hosted on Firebase Hosting with a custom domain, set the Firebase Web SDK `authDomain` to that custom domain, configured for the same Firebase project.
- Add the custom auth domain to Firebase Authentication authorized domains.
- Register the exact OAuth redirect URI required by Firebase, including `/__/auth/handler`.

**Option B — non-Firebase hosting with transparent reverse proxy**

- If the app is deployed to Cloudflare/OpenNext, Vercel, or another non-Firebase host, configure a transparent reverse proxy for `/__/auth/**` to the correct Firebase project's `https://<project-id>.firebaseapp.com/__/auth/**` helper paths.
- The proxy must preserve methods, query strings, request/response behavior, and required headers. It must not return a browser-visible HTTP 302 to the Firebase helper domain.
- Configure the Firebase SDK `authDomain` to the app's first-party domain.
- Add the app domain to Firebase Authentication authorized domains and add `https://<app-domain>/__/auth/handler` to the applicable OAuth redirect URI allowlist.
- Test GET and POST behavior and the full redirect round trip in the deployed environment.

**Option C — other Firebase-supported strategies**

Only use a documented alternative if A/B is not practical. Do not manually copy Firebase helper files and self-host them without an explicit maintenance process. Do not switch providers just to avoid understanding the redirect helper.

**Important for the existing repository:**

- The current `/api/v1/auth/firebase-config` endpoint returns `authDomain` from environment config or falls back to `<projectId>.firebaseapp.com`.
- Extend the runtime config path to support a deliberate configured first-party `authDomain`.
- Do not automatically set `authDomain = window.location.host` for arbitrary AI Studio previews or ephemeral preview domains. That domain must be configured and authorized for the same Firebase project, and the helper route must actually work there.
- Because `package.json` includes OpenNext/Cloudflare deployment scripts, do not blindly add only a `vercel.json` rewrite. Inspect the real target and implement the proxy in the deployment layer that actually serves production traffic.
- If production and preview environments use different domains, configure and authorize them explicitly. Do not make an unauthorized preview hostname the production default.

### 7.6 Firebase and Google Console configuration checklist

In Firebase Console:

- Confirm the correct Firebase project.
- Enable Google under Authentication → Sign-in method/providers.
- Add the production app host to Authentication → Settings → Authorized domains.
- Add each persistent preview/staging domain only when needed and trusted.
- Confirm the configured OAuth client and consent screen are valid for the deployment.
- Configure `authDomain` according to the selected same-site strategy.

In Google Cloud Console / OAuth provider configuration:

- Verify the Google OAuth client associated with the Firebase project.
- Add the exact redirect URI required by the configured Firebase auth domain, normally `https://<auth-domain>/__/auth/handler`.
- Do not use wildcards for redirect URIs.
- Verify the allowed origins/redirect URIs for the actual production host.
- Never commit client secrets or private service credentials into the repository or expose them through `NEXT_PUBLIC_*`.

### 7.7 Runtime Firebase config

Preserve the current pattern where the client can fetch Firebase web configuration from `/api/v1/auth/firebase-config` for runtime-configured deployments.

Review/extend:

- `lib/firebase.ts`
- `app/api/v1/auth/firebase-config/route.ts`
- environment example documentation
- deployment environment configuration

Requirements:

- Keep the public Firebase Web API key/project ID behavior consistent with Firebase's client configuration model; do not expose server secrets.
- Add a clear, explicit auth-domain setting to runtime configuration.
- Validate the configured hostname and use a safe fallback only when the deployment mode is known to support it.
- Avoid mismatched build-time and runtime auth domains. Log a non-sensitive diagnostic if the resolved domain differs from expected deployment configuration.
- Never include service-account JSON, OAuth client secret, private key, or Firebase Admin credentials in the returned JSON.

Suggested environment variables (adapt to the current `.env.example` and Cloudflare secret model):

```dotenv
NEXT_PUBLIC_FIREBASE_API_KEY=
NEXT_PUBLIC_FIREBASE_PROJECT_ID=
NEXT_PUBLIC_FIREBASE_APP_ID=
NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN=app.example.com
NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET=
NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID=
NEXT_PUBLIC_FIREBASE_VAPID_KEY=
```

If the repository prefers a server-only runtime value for the auth domain, expose only the resolved public hostname through the existing config endpoint. Do not add redundant variables without a clear precedence rule.

### 7.8 Existing server authentication must remain authoritative

- Keep `server/auth/firebaseAuth.ts` as the server-side verifier for Firebase ID tokens unless a separate security review requires a change.
- Keep `withParentAuth` and current parent API boundaries.
- Client obtains `user.getIdToken()` through the existing helper and sends it as `Authorization: Bearer <token>` using the current API client mechanism.
- Server verifies signature, issuer, audience, expiry, and UID using Firebase's trusted keyset/configuration.
- Server derives user identity from the verified token, never from client `userId`, email, display name, or selected UX profile.
- Keep Firebase parent role fixed to `parent`.
- Keep TM-Hub staff session and capability checks completely separate.
- Ensure MongoDB account upsert is non-blocking only if that matches existing account behavior; do not silently lose a required account creation failure.
- If a user signs in with Google using an email that already belongs to an email/password Firebase user, handle account linking or an actionable conflict flow. Do not silently create confusing duplicate accounts or delete either identity.

### 7.9 Session, account linking, and privacy

- Firebase should own token persistence/refresh. Do not copy tokens into localStorage or sessionStorage yourself.
- `sessionStorage` may store only non-sensitive redirect UI state and a sanitized return path.
- Do not log ID tokens, access tokens, OAuth codes, provider credentials, or full auth redirect URLs containing sensitive parameters.
- Avoid showing raw Firebase exception strings directly to children. Map known errors to localized UX messages; log only sanitized diagnostic codes.
- Google Sign-In is for the parent/guardian account in this task. Do not treat a parent's Google identity as a child's independent identity.
- Follow the product's consent, child-data minimization, account export/deletion, and privacy settings. Do not enable child-targeted analytics or microphone capture merely because Google sign-in is available.

---

## 8. PWA and iOS/iPhone implementation

### 8.1 Do not duplicate existing Next.js metadata

The current `app/layout.tsx` already uses Next.js Metadata and Viewport APIs. Extend these exports rather than writing a second block of manual `<head>` tags.

Existing capabilities to preserve:

- `metadata.manifest = '/manifest.json'`
- Apple web-app capability/title
- favicon and Apple icon entries
- `viewport.width = 'device-width'`
- `viewport.initialScale = 1`
- `viewport.viewportFit = 'cover'`
- light/dark theme colors

Do not create duplicate manifest links or duplicate viewport metadata.

### 8.2 Viewport and accessibility

Required baseline:

```ts
export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
  // Keep themeColor and colorScheme aligned with existing app tokens.
};
```

Do **not** copy `maximum-scale=1.0` or `user-scalable=no` from generic snippets. Those settings can prevent users with low vision from zooming. TM-Lingo should retain accessible browser zoom.

### 8.3 Apple web-app metadata

Use the Next.js Metadata API (`app/layout.tsx`) for Apple web-app settings.

- Preserve `appleWebApp.capable: true`.
- Preserve the app title.
- Choose `statusBarStyle` deliberately. Do not switch to `black-translucent` until the layout has safe-area padding and has been verified on real iPhones with both light and dark appearance.
- Do not manually paste duplicate `apple-mobile-web-app-capable` tags into a second document head if Next.js already emits them.
- Ensure Apple touch icon URLs point to real files with correct dimensions and a solid background.

### 8.4 Manifest

Preserve the current `public/manifest.json` identity and scope. Verify:

- `name`, `short_name`, and description are correct.
- `start_url` remains an app-owned path. A query such as `?source=pwa` is optional and must not break authentication return URLs or analytics.
- `scope: '/'` is correct for the app's deployment base path.
- `display: 'standalone'` remains enabled.
- `theme_color` and `background_color` match the current design system.
- `icons` reference real 192×192 and 512×512 assets.
- Maskable icon has a centered safe composition and is visually checked on Android launchers.
- iOS touch icon is separately supplied through Apple metadata; do not assume iOS uses the Web Manifest maskable icon for its home-screen icon.
- Review `orientation: 'portrait-primary'`. Because the learning UI should support landscape, remove the restrictive orientation or use an appropriate non-locking setting. Do not lock phones/tablets to portrait unless product requirements explicitly demand it.

### 8.5 Icons and asset quality

Validate existing files rather than recreating them without need.

Required checks:

- Apple touch icon: ideally 180×180 PNG, solid background, no transparent edge pixels that render black.
- Android/desktop PWA icons: 192×192 and 512×512 PNG.
- Maskable 512×512: keep the essential mark inside the safe inner region (approximately central 80%); test actual launcher cropping.
- Favicon: 16×16 and 32×32 or the current supported equivalent.
- Verify file existence, HTTP 200, actual pixel dimensions, color profile, and alpha channel.
- Update `app/layout.tsx`, manifest, and `push-sw.js` precache list together when paths change.

### 8.6 Safe-area CSS

Add safe-area variables to the global design tokens, for example:

```css
:root {
  --safe-area-top: env(safe-area-inset-top, 0px);
  --safe-area-right: env(safe-area-inset-right, 0px);
  --safe-area-bottom: env(safe-area-inset-bottom, 0px);
  --safe-area-left: env(safe-area-inset-left, 0px);
}
```

Use these variables in the actual shell regions:

- Fixed/sticky top header: top safe area.
- Fixed bottom navigation: bottom safe area.
- Left/right edge panels in landscape: side safe areas where required.
- Full-screen modals, lesson stages, Story Reader, and media controls: safe-area-aware inset spacing.

Use `padding-top: max(existing-padding, var(--safe-area-top))` and matching bottom/side behavior as appropriate. Do not indiscriminately apply the same safe-area padding to every nested component because this can double the inset.

The app currently uses a controlled scroll root and `overflow: hidden` at the document level. Identify the actual shell scroll owner before adding safe-area rules. Do not introduce body scrolling as an unintended side effect.

### 8.7 Service worker cache policy

The current functional worker is `public/push-sw.js`. Update its no-cache logic rather than adding a new worker.

At minimum, ensure that the worker never caches or serves stale responses for:

- `/api/v1/auth/**`
- `/api/v1/admin/**`
- `/auth/**` (if any app-owned OAuth callback/return routes are used)
- `/__/auth/**`
- `/__/firebase/**`
- any session, token, account, user-private, or authorization endpoint
- external identity-provider navigation/resources such as Google account sign-in endpoints

Requirements:

- Apply `NetworkOnly`/pass-through behavior for these auth paths; do not call `respondWith()` with a cached response.
- Keep private API responses out of shared Cache API buckets.
- Do not cache redirect responses, OAuth callback query responses, or authenticated account data.
- Preserve offline caching only for safe, intentionally public learning content/media.
- Never cache ID/access tokens, sign-in codes, cookies, or account session payloads.
- Verify query-string variants do not accidentally bypass path exclusion.
- Keep cache versioning and old-cache cleanup predictable.

`public/sw.js` and `public/dev-sw.js` are legacy cleanup workers; do not add offline logic to them. Confirm the actual active service-worker registration and scope before deployment.

### 8.8 PWA install guidance

Reuse `usePWAInstall()` and `PWAInstallButton`.

- Chrome/Edge on Android/Desktop: use `beforeinstallprompt` when available and expose a clear install button.
- iOS/iPadOS Safari: do not wait for `beforeinstallprompt`; show an accurate Add to Home Screen guide using Share → Add to Home Screen → Add. Newer iOS Safari versions may expose an “Open as Web App” option; explain it only when present.
- If opened inside an iframe/AI Studio preview, instruct the user to open the actual deployed app URL in Safari/Chrome first.
- Detect already installed standalone mode and do not continue showing the install CTA.
- Do not promise that every iOS browser has identical install UI. iOS browsers use WebKit and install availability/wording can vary by system version.
- Do not display the install prompt on every visit. Persist a dismiss/snooze preference using a non-sensitive preference key.

---

## 9. Recommended implementation structure

Use the existing repository structure and reuse components first. Proposed component boundaries are guidance; check current folders and naming before creating files.

```text
components/
  experiences/
    profiles/
      ExperienceProfileResolver.tsx
      experienceProfileConfig.ts
      MiddleSchoolProfile.tsx
      HighSchoolProfile.tsx
    middle-school/
      MiddleSchoolShell.tsx
      MiddleSchoolDashboard.tsx
      MiddleSchoolExplore.tsx
      MiddleSchoolLearningPath.tsx
      MiddleSchoolGoalSelector.tsx
    high-school/
      HighSchoolShell.tsx
      HighSchoolDashboard.tsx
      HighSchoolCourses.tsx
      HighSchoolGoalSetup.tsx
      HighSchoolStudyPlanner.tsx
      HighSchoolProgress.tsx
      HighSchoolExamPreparation.tsx
      HighSchoolTutorWorkspace.tsx
    shared/
      LearningStageLayout.tsx
      GoalCard.tsx
      SkillGrid.tsx
      ContinueLearningCard.tsx
      StudyPlanTask.tsx
      GoalProgressSummary.tsx
      ExperienceEmptyState.tsx
lib/
  platform.ts
  firebaseAuth.ts          # update existing file; do not create duplicate auth module
  ...
packages/
  contracts/
    types.ts               # extend existing contracts additively
server/
  ...                      # extend existing learner/goal services and validation
public/
  manifest.json            # update only where needed
  push-sw.js               # update existing functional worker no-cache rules
app/
  layout.tsx               # extend current Next.js metadata/viewport exports
  globals.css              # safe area and profile-specific tokens/utilities
```

Do not create every file in this example if existing equivalents already exist. Prefer extracting from current components and reusing `Button`, `BentoCard`, `Select`, `SlideOver`, `Modal`, `ActionMenu`, `EmptyState`, `AccountAuthModal`, and shared navigation primitives.

### 9.1 Shell composition

Preferred high-level structure:

```text
App / authenticated learner context
  ├── resolve current learner
  ├── resolve age group + UX profile
  ├── resolve active learning goals
  └── render matching experience shell
       ├── Child Experience (existing)
       ├── Middle School Experience
       └── High School Experience
```

Do not duplicate authentication providers, data clients, lesson routes, or parent settings for each shell.

### 9.2 Profile-specific visual tokens

Prefer semantic variants/configuration over deeply duplicated CSS:

- Middle School: slightly more expressive accent/illustration use, medium density, supportive progress feedback.
- High School: lower decorative density, more compact metadata, study-workspace layout, refined charts/tables.
- Child/Preschool: preserve large touch targets and existing child-specific visual defaults.

All variants must continue using shared Light/Dark/System theme tokens. Do not hard-code new colors inside every feature component. Keep contrast/accessibility rules.

---

## 10. Implementation phases

Implement in small, verifiable slices. Do not combine all changes into one giant `App.tsx` edit.

### Phase 0 — Baseline and trace existing behavior

Deliverables:

- Current branch/working-tree note.
- Learner onboarding/profile resolution map.
- Existing learner data schema and migration impact.
- Existing goal/content metadata map.
- Google auth call-site and ID-token-to-API flow map.
- Active service worker registration path and deployment hosting target.
- Baseline screenshots or recordings at mobile, tablet, and desktop sizes.

Exit criteria:

- Agent can point to the real code path for every item above.
- No source files have been changed just to produce the audit.

### Phase 1 — Contracts and UX profile resolver

Tasks:

1. Confirm Middle School and High School `AgeGroupConfig` records exist, are enabled, and map to the intended grades/ages.
2. Verify onboarding correctly records age, grade, and ageBand.
3. Add a shared resolver from the persisted learner profile to the UX Profile.
4. Add typed Learning Goal catalog and learner selections if not already present.
5. Add Zod validation and server-side ownership checks.
6. Add a safe normalizer for older learner documents missing goal fields.
7. Add localized labels/descriptions for vi/en.

Acceptance:

- Old learners without goals still load.
- Grade and language level remain separate.
- Middle School and High School are distinguishable by stable profile IDs.
- All six goal IDs are valid and selectable in both profiles.

### Phase 2 — Middle School experience

Tasks:

1. Build the Middle School shell/navigation profile.
2. Build the dashboard with Continue Learning and daily/weekly goals.
3. Build goal/skill Explore screens.
4. Add guided flow that skips unnecessary selection steps.
5. Reuse current Lesson Player and renderers.
6. Link Story Reader, Games/Practice, vocabulary review, and progress.
7. Add Middle School-specific empty/loading/error states.

Acceptance:

- No preschool-only mascot/game styling is accidentally applied to Middle School.
- The learner can start, finish, and resume a real lesson.
- Navigation does not expose too many equally weighted items on mobile.

### Phase 3 — High School Study Workspace

Tasks:

1. Build separate High School sidebar/mobile navigation.
2. Build goal-first dashboard.
3. Add active goals/primary goal management.
4. Add Courses/Skills discovery.
5. Add Study Planner and task completion using existing progress services.
6. Add Exam Preparation entry points for IELTS and TOEIC.
7. Add School English, Communication, Academic English, and Other Languages paths.
8. Integrate AI Tutor workspace using existing AI provider service and age-appropriate policies.
9. Add Progress & Insights views without overloading the dashboard.

Acceptance:

- High School looks and navigates like an independent study workspace.
- All six goals can be configured.
- Recommendations use real published content and learner level.
- No unsupported official score claims are displayed.

### Phase 4 — Shared Learning Stage and responsive optimization

Tasks:

1. Extract/standardize stage layout from existing Lesson Player/experience renderers.
2. Build the header/canvas/feedback/footer layout.
3. Add orientation, viewport-height, keyboard, safe-area, and internal-scroll handling.
4. Test all viewport sizes in §5.2.
5. Verify touch, keyboard, screen-reader, and reduced-motion behavior.

Acceptance:

- Typical activities do not cause the entire page to scroll.
- Essential controls remain visible and reachable.
- Complex activities can scroll inside the canvas without clipping answers.

### Phase 5 — Google OAuth adaptive flow

Tasks:

1. Add shared platform detection.
2. Refactor existing `signInParentWithGoogle()` to popup on desktop and redirect on mobile/PWA.
3. Add idempotent redirect-result handling during app bootstrap.
4. Add redirect loading/error/retry UX.
5. Preserve the existing Firebase ID-token server flow.
6. Add configurable authDomain in runtime Firebase config.
7. Configure/test same-site auth helper routing for the actual deployment platform.
8. Update Google/Firebase Console setup documentation.
9. Add auth tests for platform matrix and redirect-result lifecycle.

Acceptance:

- Desktop popup works.
- iPhone Safari redirect works.
- iPhone installed PWA redirect works.
- Android browser and installed PWA redirect works.
- After returning from Google, the user is signed in and parent-only APIs accept the Firebase ID token.
- Staff/admin login through TM-Hub remains unchanged.

### Phase 6 — PWA/iOS polish

Tasks:

1. Extend existing Next.js metadata only where missing.
2. Verify manifest and real icon assets.
3. Add safe-area tokens and apply them to actual shell regions.
4. Review manifest orientation.
5. Update `push-sw.js` no-cache exclusions for authentication routes.
6. Verify service-worker scope, installation, offline behavior, and update lifecycle.
7. Update the iOS install guide and embedded-preview guidance.

Acceptance:

- No auth route or private user response is served from a stale cache.
- iPhone status/navigation areas do not cover content.
- Standalone PWA renders correctly in portrait and landscape where supported.
- Existing offline lesson/story assets still work.

### Phase 7 — Quality, security, and release

Tasks:

1. Add or extend unit, integration, and browser E2E tests.
2. Verify all current scripts (`typecheck`, `lint`, boundary check, build) and add CI where absent.
3. Run the deployment preview on the real target platform.
4. Test Google redirect on real iOS hardware; desktop emulation alone is insufficient.
5. Verify data privacy, token handling, and API authorization.
6. Record deployment and rollback instructions.

---

## 11. Testing specification

### 11.1 UX/profile tests

- Profile resolver maps `middle_school` to Middle School shell.
- Profile resolver maps `high_school` to High School shell.
- Unknown/disabled age group does not crash the learner session.
- Older profile documents without goal selections normalize safely.
- Goal selections can contain multiple goals and have one optional primary goal.
- Changing a goal does not rewrite school grade or proficiency.
- `other_languages` only lists locales whose learning capability is enabled.
- A locale without TTS/speech-recognition capability does not show those unsupported controls.
- Unpublished/archived content never appears as a learner recommendation.

### 11.2 Middle School UI tests

- Dashboard prioritizes Continue Learning and a manageable number of next actions.
- Mobile navigation fits without horizontal overflow.
- Goal/skill cards are keyboard and touch accessible.
- Guided flow skips language/mode steps when only one option exists.
- Lesson can be resumed after refresh/navigation.
- Progress/reward state does not imply public ranking.

### 11.3 High School UI tests

- Dashboard presents primary goal, weekly plan, and continue action.
- All six goals can be added/removed and reordered.
- Goal-specific pages show correct course/skill context.
- IELTS/TOEIC timed practice is available only when a valid dataset exists.
- AI Tutor shows the active learner/goal context and offers a safe empty/error state.
- Planner changes persist and completed tasks update progress.
- Mobile workspace has no overcrowded bottom navigation.

### 11.4 OAuth platform matrix

| Environment | Expected flow | Required validation |
|---|---|---|
| Windows Chrome desktop | Popup | User returns to original page; popup result resolves once. |
| Windows Edge desktop | Popup | Same as Chrome; verify popup permission/errors. |
| macOS Safari desktop | Popup only if verified; otherwise redirect fallback | Confirm provider result and persistence. |
| iPhone Safari browser | Redirect | Full round trip; no third-party storage failure; correct return URL. |
| iPhone installed PWA | Redirect | Full round trip in standalone context; app restores authenticated state. |
| iPad Safari | Redirect | Includes iPadOS desktop-like user agent detection. |
| Android Chrome browser | Redirect | Full round trip and state hydration. |
| Android installed PWA | Redirect | Full round trip and state hydration. |
| Embedded AI Studio iframe | Do not attempt normal popup flow | Show instruction to open actual app URL in a top-level tab. |
| Unauthorized preview hostname | Clear configuration error | No unsafe hostname auto-allow or token fallback. |

Additional auth cases:

- User cancels Google selection.
- Popup is blocked on desktop.
- User has no network during callback.
- Auth domain is unauthorized.
- Redirect marker exists but redirect result is null.
- `getRedirectResult` is called under React Strict Mode.
- Firebase initializes from runtime config rather than build-time config.
- Existing email/password account shares an email with Google identity.
- Parent signs out and a second Google account signs in.
- API receives expired/invalid Firebase ID token.
- Staff account continues to use TM-Hub.

### 11.5 PWA/iOS checks

- Validate `manifest.json` from the deployed origin.
- Validate apple touch icon and icon files at their real URLs.
- Check standalone launch from Home Screen.
- Check `viewport-fit=cover` behavior with notch/Dynamic Island and home indicator.
- Check safe areas in portrait and landscape.
- Check bottom navigation and fixed media controls with home indicator visible.
- Check that keyboard does not cover login fields or speaking/writing controls.
- Confirm service worker excludes `/api/v1/auth/**`, `/__/auth/**`, `/__/firebase/**`, and private APIs.
- Confirm sign-in callback is never served from Cache API.
- Confirm offline public learning assets still load.
- Confirm service worker update does not clear valid learner progress or sign the user out.

### 11.6 Accessibility checks

- Do not disable zoom.
- Maintain keyboard navigation and visible focus.
- Use semantic headings, labels, buttons, form errors, and status announcements.
- Meet WCAG contrast expectations for text and controls in Light/Dark themes.
- Respect `prefers-reduced-motion` and persisted learner settings.
- Ensure hit targets are usable on touch devices; 44×44 CSS px is a useful minimum target for primary interactive controls.
- Do not use color alone to convey right/wrong, active/inactive, or progress state.

---

## 12. Performance and engineering quality

- Avoid turning the app shell into a larger monolith. Extract feature screens and pure resolvers.
- Lazy-load large High School tools (charts, exam simulation, AI Tutor) when not needed on the dashboard.
- Avoid loading all course lists, all lesson details, and all media assets on every screen.
- Prefer server-filtered published content with pagination/limits.
- Keep animation subtle and reduce blur/large shadows on low-end mobile devices.
- Avoid repeated Firebase initialization; the current `ensureFirebaseClientReady()` should remain idempotent.
- Avoid repeated `getRedirectResult()` calls and multiple independent auth subscriptions.
- Ensure redirect flow does not preload/cache auth handler resources through stale service-worker responses.
- Preserve client/server boundaries in `AGENTS.md`; no server secrets or MongoDB packages in client components.
- Validate API request/response contracts with Zod.
- Keep auth errors and telemetry free of secrets/tokens.
- Add tests before changing data migration behavior.

---

## 13. Release and migration safety

### 13.1 Data migration

- Do not rewrite existing learner documents in place before testing a backup/restore path.
- Make new goal/profile fields optional at first.
- Normalize at read boundaries so old profiles remain usable.
- If a bulk backfill is required, provide a dry-run mode, counts, sample output, and rollback/backup instructions.
- Do not change ownership keys or Firebase UID mappings during this UX project.
- Do not migrate Firestore/Mongo data as an incidental side effect of introducing the new profiles.

### 13.2 Feature rollout

Recommended rollout flags/config:

- `middle_school_experience_enabled`
- `high_school_experience_enabled`
- `learning_goals_enabled`
- `google_redirect_auth_enabled`
- `pwa_safe_area_enabled` (only if needed for staged verification)

Use the repository's existing configuration/feature-flag conventions if available. Do not introduce a new feature-flag database without need.

Roll out first to a test learner/profile, then preview/staging, then production. Keep a straightforward path back to the previous child/learner shell if profile resolution fails.

### 13.3 Rollback requirements

- Disabling the new UX profile flag should return learners to a safe existing shell without changing persisted progress.
- Auth redirect can be disabled only as a temporary mitigation; do not fall back to popup on iOS if popup is known to fail. Show an actionable sign-in error and keep email/password available where enabled.
- Service-worker rollback must not strand clients with incompatible cache versions. Keep cache version cleanup deliberate.
- Keep `authDomain` deployment configuration versioned/documented so rollback can restore the previous known-good value.

---

## 14. Definition of Done

### Product and UX

- [ ] Middle School and High School are two distinct UX Profiles.
- [ ] Preschool experience remains intact.
- [ ] Middle School has a guided learning dashboard and simplified discovery.
- [ ] High School has an independent study workspace and goal-first workflows.
- [ ] All six goals are represented and usable in both profiles: IELTS, School English, Communication, TOEIC, Academic English, Other languages.
- [ ] Proficiency and school grade are separate.
- [ ] Recommendations are based on real published content and configured language capabilities.
- [ ] The same shared Lesson Player/renderers and Story Reader are reused where appropriate.

### Responsive and accessibility

- [ ] Mobile navigation is not overcrowded.
- [ ] Common activity flows do not scroll the entire page unnecessarily.
- [ ] Landscape/tablet layouts are usable.
- [ ] Safe-area insets are applied to actual fixed/sticky shell controls.
- [ ] Browser zoom remains enabled.
- [ ] Keyboard, screen-reader labels, reduced motion, and contrast have been checked.

### Authentication

- [ ] Desktop popup flow works.
- [ ] iPhone/iPad/mobile/standalone PWA uses redirect.
- [ ] Redirect result is processed once and auth state is restored.
- [ ] Firebase ID token is sent to the existing server guard.
- [ ] Server verifies token; client cannot self-assign identity/role.
- [ ] Firebase `authDomain`/helper route is configured for the real deployment host.
- [ ] Google/Firebase authorized domains and OAuth redirect URI are documented and verified.
- [ ] TM-Hub staff sign-in remains unchanged.
- [ ] Auth tokens and callback data are never cached or logged.

### PWA

- [ ] Next.js metadata/manifest are updated without duplicate tags.
- [ ] Manifest scope/display/icons are valid.
- [ ] Icon files are present and dimension-checked.
- [ ] Portrait and landscape behavior is verified.
- [ ] `push-sw.js` excludes all auth/session/private routes.
- [ ] iOS Add to Home Screen flow is accurately documented.
- [ ] Existing offline lesson/story behavior remains intact.

### Engineering

- [ ] `npm run typecheck` passes.
- [ ] `npm run lint` passes.
- [ ] `npm run check:boundary` passes.
- [ ] `npm run build` passes for the supported deployment target.
- [ ] Unit/integration/E2E tests cover profile resolver, goal model, OAuth platform detection, redirect lifecycle, and service-worker exclusion logic.
- [ ] No unrelated changes or destructive migrations were introduced.
- [ ] Deployment and rollback notes are included in the PR.

---

## 15. Instructions for the AI coding agent

Work in this order and report each phase before moving to the next major phase:

1. **Audit only:** read the current branch, `AGENTS.md`, architecture docs, auth files, profile types, onboarding, shell, service worker, and deployment configuration. Do not modify files in this phase. Return a concise gap report with exact file paths.
2. **Model/resolver:** implement profile resolution and typed goals with backward compatibility. Add tests. Do not redesign screens yet.
3. **Middle School UI:** implement the dedicated UX Profile using existing components and real content.
4. **High School UI:** implement the Study Workspace and all six goal entry points.
5. **Shared Learning Stage:** improve responsive layout while reusing current activity renderers.
6. **Google OAuth:** implement adaptive popup/redirect flow using Firebase Auth, idempotent redirect completion, and server-side token verification already present.
7. **PWA/iOS:** update metadata only where missing, manifest, safe areas, icons, and `push-sw.js` cache exclusions.
8. **QA/release:** run tests, typecheck, lint, boundary check, build, and actual-device OAuth checks.

For each phase:

- List files changed and why.
- Explain any schema/API changes and backward-compatibility behavior.
- Include test results and commands.
- Note anything that requires Firebase Console, Google Cloud Console, Cloudflare/Vercel deployment settings, or a physical iPhone.
- Do not claim a physical iOS test passed unless it was actually run on a real device.
- Do not create mock data that appears to be genuine learner progress or official exam results.
- Preserve unrelated user edits and never commit secrets.

### Suggested final implementation report format

```text
Phase:
Summary:
Files changed:
Schema/API changes:
Firebase / Google Console changes required:
Deployment changes required:
Tests executed:
Test results:
Known limitations:
Rollback:
```

---

## 16. Repository and official technical references

### Existing TM-Lingo source files

- Repository: https://github.com/tuanmjnh/tm-lingo
- Agent rules: https://github.com/tuanmjnh/tm-lingo/blob/main/AGENTS.md
- Current architecture guide: https://github.com/tuanmjnh/tm-lingo/blob/main/docs/TM-Lingo-Architecture-v2.0.md
- Package manifest: https://github.com/tuanmjnh/tm-lingo/blob/main/package.json
- App metadata and viewport: https://github.com/tuanmjnh/tm-lingo/blob/main/app/layout.tsx
- PWA manifest: https://github.com/tuanmjnh/tm-lingo/blob/main/public/manifest.json
- Firebase client setup: https://github.com/tuanmjnh/tm-lingo/blob/main/lib/firebase.ts
- Firebase auth functions: https://github.com/tuanmjnh/tm-lingo/blob/main/lib/firebaseAuth.ts
- Parent auth UI: https://github.com/tuanmjnh/tm-lingo/blob/main/components/tm-ui/AccountAuthModal.tsx
- Runtime Firebase config: https://github.com/tuanmjnh/tm-lingo/blob/main/app/api/v1/auth/firebase-config/route.ts
- Server Firebase token verification: https://github.com/tuanmjnh/tm-lingo/blob/main/server/auth/firebaseAuth.ts
- Parent/staff auth guards: https://github.com/tuanmjnh/tm-lingo/blob/main/server/auth/guards.ts
- Shared contracts: https://github.com/tuanmjnh/tm-lingo/blob/main/packages/contracts/types.ts
- PWA installation hook: https://github.com/tuanmjnh/tm-lingo/blob/main/hooks/usePWAInstall.ts
- PWA install UI: https://github.com/tuanmjnh/tm-lingo/blob/main/components/tm-ui/PWAInstallButton.tsx
- Functional service worker: https://github.com/tuanmjnh/tm-lingo/blob/main/public/push-sw.js
- Global styles: https://github.com/tuanmjnh/tm-lingo/blob/main/app/globals.css
- Main app shell: https://github.com/tuanmjnh/tm-lingo/blob/main/components/shell/App.tsx
- Learner onboarding: https://github.com/tuanmjnh/tm-lingo/blob/main/components/tm-ui/LearnerOnboardingFlow.tsx
- Student hub: https://github.com/tuanmjnh/tm-lingo/blob/main/components/student/StudentSelfHub.tsx
- Admin age group editor: https://github.com/tuanmjnh/tm-lingo/blob/main/components/admin/AdminAgeGroupsPanel.tsx

### Official technical references

- Firebase Auth redirect best practices for browsers blocking third-party storage: https://firebase.google.com/docs/auth/web/redirect-best-practices
- Firebase JavaScript Auth API reference (`signInWithPopup`, `signInWithRedirect`, `getRedirectResult`): https://firebase.google.com/docs/reference/js/auth
- Next.js Metadata API: https://nextjs.org/docs/app/getting-started/metadata-and-og-images
- Next.js manifest convention: https://nextjs.org/docs/app/api-reference/file-conventions/metadata/manifest
- Apple Safari web-app configuration: https://developer.apple.com/library/archive/documentation/AppleApplications/Reference/SafariWebContent/ConfiguringWebApplications/ConfiguringWebApplications.html
- Apple viewport guidance: https://developer.apple.com/library/archive/documentation/AppleApplications/Reference/SafariWebContent/UsingtheViewport/UsingtheViewport.html
- Apple Support — add a website to the iPhone Home Screen as a web app: https://support.apple.com/guide/iphone/turn-a-website-into-an-app-iph42ab2f3a7/ios

**Important Firebase redirect note:** Firebase's official redirect guidance requires a supported same-site setup for browsers that block third-party storage. For a non-Firebase host, the reverse proxy must be transparent; a browser-visible 302 redirect is not an equivalent substitute. Confirm the exact deployment platform and Firebase project before copying any Vercel/Cloudflare routing sample.

---

## 17. Final product direction

TM-Lingo should feel like one coherent multilingual learning platform with distinct, age-appropriate experiences:

- **Preschool:** an illustrated guided learning world.
- **Middle School:** a modern guided learning workspace that helps learners discover, practice, and build confidence.
- **High School:** an independent study workspace organized around goals, courses, skills, assessments, and planning.
- **Parent / Teacher / Admin:** management and insight surfaces that remain separate from the learner's day-to-day learning UI.

The platform, content model, language registry, lesson engine, AI services, progress services, and authentication/security boundaries remain shared. The UX Profile controls how the learner experiences those capabilities—not a fork of the product's core architecture.
