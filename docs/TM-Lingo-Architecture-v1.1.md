# TM-Lingo — Official Product & Technical Architecture (v1.1)

> **Note:** This v1.1 document is preserved in English as a historical reference. The architecture baseline (Next.js App Router, 12 MongoDB collections, dual auth, self-managed AI & Storage providers) was superseded by **[TM-Lingo-Architecture-v2.0.md](./TM-Lingo-Architecture-v2.0.md)**, and current runtime conventions live in **[README.md](../README.md)** and **[AGENTS.md](../AGENTS.md)**.

**Version:** 1.1 (Archived)  
**Last Updated:** 2026-11-19  
**Status:** Superseded by v2.0  
**Official Project Name:** `TM-Lingo`  
**Positioning:** Multilingual language-learning platform for children  
**Initial Target Age:** Ages 3–5  
**First Learning Language:** English (`en`)  
**Initial Interface & Explanation Language:** Vietnamese (`vi`)

---

## 1. Official Direction Decisions

The project was renamed from `TM-Kids-English` to **`TM-Lingo`**. The former name is strictly historical and must not be used for product branding, packages, collections, routes, or new documentation.

### 1.1 Vision

TM-Lingo helps children encounter, practice, and grow across multiple languages through short lessons, games, illustrations, audio, animations, dialogues, and stories.

It is not an English-only app with translations bolted on. From day one, language is a first-class configurable dimension across content, UI, explanations, audio, voices, search, learning progress, and AI Content Studio.

### 1.2 Locked Decisions

| Area | Decision |
| --- | --- |
| Product name | TM-Lingo |
| Initial audience | Children aged 3–5 |
| Direction | Multilingual, extensible by locale |
| First learning language | English (`en`) |
| Initial UI / explanation language | Vietnamese (`vi`) |
| Experience style | Hybrid: guided, explore, game, story, listening-speaking |
| AI Content Studio | Both Quick Production and Advanced AI Production Studio |
| Story Reader | Multilingual story playback with capability-filtered locales & voices |
| Primary database | MongoDB |
| Initial AI provider | Gemini behind a provider adapter |
| Client | Responsive Web + PWA |
| Android | Packaged with Capacitor after web app stabilizes |
| Content model | One learning package, multiple locales & experience compositions |
| AI content release | Draft → Review → Approve → Publish; never auto-publish |

### 1.3 Product Principle

> One learning objective — multiple languages — multiple experience modes — multiple content production workflows.

Do not duplicate entire courses to add a new language. Do not hardcode English into schemas, components, routes, or business logic.

---

## 2. Multilingual Model: Separating Language Dimensions

TM-Lingo clearly distinguishes what language the user reads in the interface, what language the child is learning, and what language audio narration plays in.

### 2.1 Independent Locales

- `interfaceLocale`: application UI language.
- `learningLocale`: language the child is learning in the program or session.
- `explanationLocale`: language used for instructions/explanations for children or parents.
- `contentLocale`: locale of a specific content variant.
- `narrationLocale`: story narration / read-aloud language.
- `voiceLocale`: locale actually supported by a voice provider.
- `sourceLocale`: source language when translating or adapting content.
- `targetLocale`: target language when translating or generating content.

Example session configuration:

```json
{
  "interfaceLocale": "vi",
  "learningLocale": "en",
  "explanationLocale": "vi",
  "narrationLocale": "en",
  "voiceLocale": "en-US"
}
```

Never infer `learningLocale` from `interfaceLocale`. A child using a Vietnamese interface may learn English, Japanese, or French.

### 2.2 Locale Conventions

- Use normalized BCP-47 codes (`en`, `en-US`, `en-GB`, `vi`, `ja`, `ko`, `fr`, `es`).
- Distinguish language from region subtags when genuinely needed.
- Never hardcode language lists inside components.
- Enabled locales come from system configuration and actual content/AI/voice provider capabilities.
- Never label a language or voice as “supported” without matching content and capability.
- Store canonical locale tags in data; format display names in the UI only.

### 2.3 Fallback Principles

Fallbacks must be explicit and transparent:

1. Exact `contentLocale` match.
2. Configured `fallbackLocale`.
3. `explanationLocale` where explanation fallback is allowed.
4. If no suitable variant exists, report unsupported clearly—never silently display the wrong language.

Do not automatically use Vietnamese as fallback for every locale. Fallback rules differ across learning content, explanations, captions, voices, and UI strings.

---

## 3. Learning Design for Ages 3–5

These are product design principles, not clinical standards or guaranteed outcomes.

### 3.1 Initial Objectives

- Familiarize children with sounds and intonation.
- Listen to and recognize everyday vocabulary.
- Connect words with pictures, objects, and actions.
- Imitate short words/phrases when ready.
- Follow simple instructions.
- Listen to short stories and recognize characters/events.
- Learn through gentle intentional repetition without score pressure.

### 3.2 Session Design

- Individual activities last roughly 1–3 minutes.
- Micro-lessons last roughly 5–8 minutes with pause-and-resume support.
- Large touch targets, clear audio, and understandable visuals.
- Avoid long reading passages or complex text input.
- Avoid penalties, public leaderboards, stressful streaks, or failure anxiety.
- Let parents adjust session length and content access.

### 3.3 MVP Non-Goals

Formal grammar drills, long exams, definitive pronunciation scoring, and unmoderated open chat are out of scope for MVP. Focus on listening, recognition, interaction, and storytelling.

---

## 4. Content Architecture: Decoupling Learning Content from Experience

This is the single most important architectural decision in TM-Lingo.

### 4.1 Three Independent Layers

1. **Learning Content** — objectives, topics, vocabulary, example sentences, contexts, explanations, stories, questions, and answer keys.
2. **Experience Composition** — how content is organized into screens, activities, pacing, interactions, and checkpoints.
3. **Experience Preset** — presentation style: guided, story, explore, game, read-aloud, listening, speaking; animation, audio, pacing, visual density, and reduced motion.

One learning package can render across multiple experiences without duplicating source knowledge.

### 4.2 Experience Modes

- `guided`: guided learning.
- `explore`: bounded free exploration.
- `game`: reinforcement games.
- `story`: story-driven learning.
- `flashcards`: vocabulary flashcards.
- `read_aloud`: story read-aloud.
- `listening`: listen-and-recognize.
- `speaking`: controlled repeat-after-me practice.

Not every lesson needs to support every mode. Packages explicitly declare compatible modes.

### 4.3 Trusted Renderer Registry

Renderers are pre-built, tested components such as:

- `VocabularyCardRenderer`
- `PictureChoiceRenderer`
- `ListenAndSelectRenderer`
- `MatchPairRenderer`
- `StorySegmentRenderer`
- `FlashcardRenderer`
- `RepeatAfterMeRenderer`

The database stores only renderer type IDs and schema-validated data. Never load or execute arbitrary JavaScript, HTML, or component code from MongoDB.

---

## 5. Product Structure & Navigation

### 5.1 Learner Area

- Home / program selector.
- Learning language selector.
- Continue learning.
- Topics and lessons.
- Lesson Player.
- Story Library / Story Reader.
- Games & activities.
- Friendly, low-pressure progress feedback.

### 5.2 Parent Area

- Child profiles and age bands.
- Interface, learning, and explanation locales.
- Allowed program management.
- Daily duration and schedules.
- Privacy, consent, data export, and deletion.
- Age-appropriate progress summaries.

### 5.3 Admin / Content Studio

- Curriculum Manager.
- Content Library.
- Language & Localization Manager.
- Story Studio.
- Voice Library.
- Asset Library.
- AI Content Studio.
- Review Queue.
- Publishing.
- Provider Configuration.
- Audit & Analytics.

### 5.4 Roles

- `parent`: account owner managing child profiles.
- `learner`: child profile (not a public standalone account in the v1.1 MVP).
- `content_editor`: creates and edits content.
- `reviewer`: verifies language, pedagogy, imagery, audio, and safety.
- `publisher`: publishes approved content.
- `admin`: manages system configuration and permissions.

Always enforce authorization server-side. Never trust client-supplied roles, `parentId`, or permissions.

---

## 6. Proposed Technical Architecture

### 6.1 Principles

- Web-first, API-first, modular monolith before microservices.
- End-to-end TypeScript across client and server.
- MongoDB Atlas as primary database.
- Media stored in object storage/CDN, never large binaries in MongoDB.
- AI providers wrapped behind adapters.
- Versioned content, schema validation, and publication snapshots.
- Long-running AI/audio/media tasks executed via jobs.
- UI never connects directly to MongoDB or holds provider secrets.

### 6.2 Recommended Stack (v1.1 Proposal)

| Layer | Technology / Direction |
| --- | --- |
| Web app | React + TypeScript |
| Build | Vite or scaffold default |
| UI | Unified responsive component system with design tokens |
| Styling | Tailwind CSS |
| Routing | React Router or scaffold router |
| Server state | TanStack Query |
| Local UI state | Zustand or scoped React Context |
| Validation | Zod |
| Forms | React Hook Form |
| Animation | Motion / Framer Motion; selective Lottie/Rive |
| Audio | HTMLAudioElement / Web Audio API |
| Backend | Node.js + TypeScript modular monolith |
| API | REST `/api/v1`, typed contracts |
| Database | MongoDB Atlas (Mongoose or official driver) |
| Jobs | Queue adapter (Mongo-backed jobs initially) |
| Media | Object storage + CDN |
| AI | Gemini adapter initially |
| Android | Capacitor after web app stabilizes |
| PWA | Service Worker + IndexedDB cache strategy |

---

## 7. High-Level Architecture

```text
┌──────────────────────────────────────────────────────┐
│                  TM-Lingo Clients                    │
│        Web App / PWA / Android (Capacitor)           │
└──────────────────────────┬───────────────────────────┘
                           │ HTTPS
┌──────────────────────────▼───────────────────────────┐
│                    API Gateway                       │
│ Auth · Validation · Rate Limit · Authorization       │
└──────────────────────────┬───────────────────────────┘
                           │
┌──────────────────────────▼───────────────────────────┐
│            Modular Monolith: Domain Modules          │
│                                                      │
│ Accounts · Learners · Consent · Languages            │
│ Curriculum · Lessons · Activities · Experiences      │
│ Stories · Voices · Progress · Rewards                │
│ AI Studio · Generation Jobs · Review · Publishing    │
│ Media · Analytics · Admin · Audit                    │
└───────────────┬───────────────────┬──────────────────┘
                │                   │
       ┌────────▼────────┐  ┌───────▼────────────────┐
       │ MongoDB Atlas   │  │ Provider / Job Layer   │
       │ Domain records  │  │ Gemini · TTS · Images  │
       │ Versions        │  │ Object Storage · Queue │
       └─────────────────┘  └────────────────────────┘
```

### 7.1 Backend Modules

Each module encapsulates controllers/API handlers, services, repositories/schemas, validation, and tests. Avoid monolithic god-services.

### 7.2 Module Boundaries

- `identity`: accounts, sessions, roles.
- `learners`: child profiles.
- `consent`: parental consent and privacy preferences.
- `languages`: locales, capabilities, fallback policies.
- `curriculum`: programs, courses, units.
- `content`: learning packages, lessons, vocabulary.
- `activities`: activity definitions and evaluation.
- `experiences`: compositions, presets, renderer registry metadata.
- `stories`: story books, chapters, segments, translations.
- `voices`: voice catalog and provider capabilities.
- `media`: asset metadata and storage.
- `progress`: learning state and events.
- `ai-studio`: briefs, generation workflows, and artifacts.
- `review`: editorial and safety review.
- `publishing`: version snapshots and releases.
- `analytics`: aggregated product metrics.
- `audit`: sensitive administrative actions.

---

## 8. Language & Localization System

### 8.1 Language Registry

Never hardcode locales in dropdowns. Maintain a canonical `Language Registry` where each entry defines:

- `locale`: BCP-47 code.
- `languageCode`: ISO language subtag if needed.
- `displayName`: localized display name.
- `nativeName`: autonym.
- `direction`: `ltr` or `rtl`.
- `enabled`: enabled in product.
- `learningEnabled`: selectable as a learning language.
- `uiEnabled`: UI translation available.
- `ttsEnabled`: compatible voice available.
- `speechRecognitionEnabled`: speech recognition available.
- `contentStatus`: content readiness level.
- `fallbackLocale`: approved fallback tag.

Capabilities vary by provider and model—never collapse them into a single `supported` flag.

### 8.2 Translation Model

Illustrative vocabulary concept:

```json
{
  "conceptId": "fruit.apple",
  "translations": {
    "en": {
      "term": "apple",
      "example": "I see an apple."
    },
    "vi": {
      "term": "quả táo",
      "example": "Con nhìn thấy một quả táo."
    },
    "ja": {
      "term": "りんご",
      "example": "りんごがあります。"
    }
  }
}
```

Do not assume every concept has every locale.

### 8.3 Translations Are Not Always Literal Equivalents

For young learners, literal machine translation can sound unnatural. Distinguish:

- `translation`: reviewed translation.
- `adaptation`: natural age- and culture-appropriate adaptation.
- `transliteration`: phonetic/script transliteration when applicable.
- `pronunciationGuide`: verified pronunciation guide.
- `explanation`: concept explanation in another language.

---

## 9. MongoDB Data Model (v1.1 Proposal — 29 Collections)

Flexible schema does not mean schema-free. Every collection requires schema versioning, validation, ownership, indexes, and migration rules.

### 9.1 Proposed Collections

| Collection | Purpose |
| --- | --- |
| `accounts` | Parent accounts |
| `learner_profiles` | Child profiles |
| `consents` | Consent records and history |
| `language_configs` | Language Registry and capability snapshots |
| `programs` | Learning programs |
| `courses` | Courses |
| `units` | Topics / lesson groups |
| `learning_packages` | Language-independent packages with locale links |
| `lessons` | Lessons |
| `activities` | Learning activities |
| `experience_compositions` | Experience layouts |
| `experience_presets` | UI/experience presets |
| `stories` | Story records |
| `story_localizations` | Per-locale story variants |
| `voice_profiles` | Voice personas/configurations |
| `provider_capabilities` | Provider/model capability snapshots |
| `learning_assets` | Image, audio, video metadata |
| `learning_progress` | Current learning state |
| `learning_events` | Retention-bounded event log |
| `assessment_results` | Age-appropriate assessment results |
| `achievements` | Achievement catalog |
| `learner_achievements` | Unlocked learner achievements |
| `generation_jobs` | AI generation jobs |
| `generation_artifacts` | Intermediate AI outputs |
| `content_versions` | Content versions |
| `review_tasks` | Review workflow tasks |
| `publication_snapshots` | Immutable published snapshots |
| `audit_logs` | Audit trail |
| `provider_configs` | Provider config without plaintext secrets |

### 9.2 Schema Rules

Every core domain document includes:

```json
{
  "_id": "stable-id",
  "schemaVersion": 1,
  "status": "draft",
  "createdAt": "ISODate",
  "updatedAt": "ISODate"
}
```

### 9.3 Example Learning Package

```json
{
  "_id": "lp-fruits-a1",
  "schemaVersion": 1,
  "topicId": "topic.fruits",
  "ageBand": ["3-5"],
  "learningLevel": "starter",
  "learningLocales": ["en"],
  "explanationLocales": ["vi"],
  "objectives": [
    "recognize_fruit_words",
    "listen_and_select"
  ],
  "conceptRefs": [
    "fruit.apple",
    "fruit.banana",
    "fruit.orange"
  ],
  "availableExperienceModes": [
    "guided",
    "story",
    "game",
    "flashcards",
    "listening"
  ],
  "status": "draft"
}
```

### 9.4 Example Lesson Locale Config

```json
{
  "_id": "lesson-fruits-01",
  "schemaVersion": 1,
  "learningPackageId": "lp-fruits-a1",
  "localeVariants": {
    "en": {
      "title": "Fruit Time",
      "instructions": [
        "Listen and choose the fruit."
      ]
    }
  },
  "explanationVariants": {
    "vi": {
      "summary": "Listen to the English word and choose the matching picture."
    }
  },
  "status": "draft"
}
```

### 9.5 Suggested Indexes

- `learner_profiles`: `{ parentAccountId: 1, status: 1 }`
- `learning_progress`: unique `{ learnerId: 1, lessonId: 1, learningLocale: 1 }`
- `stories`: `{ status: 1, ageBands: 1, topicTags: 1 }`
- `story_localizations`: unique `{ storyId: 1, locale: 1, version: 1 }`
- `generation_jobs`: `{ status: 1, createdAt: 1 }`
- `review_tasks`: `{ status: 1, assignedTo: 1, createdAt: 1 }`
- `publication_snapshots`: unique `{ contentId: 1, version: 1 }`

---

## 10. Lesson Engine & Activity Schema

### 10.1 MVP Activity Types

- `tap-to-select`
- `picture-choice`
- `listen-and-select`
- `match-pair`
- `flashcard`
- `story-segment`
- `repeat-after-me`

Each activity declares `type`, `schemaVersion`, `prompt`, `assets`, `localeRefs`, `interactionConfig`, `evaluationPolicy`, and `completionRule`.

### 10.2 Example Activity

```json
{
  "id": "activity-fruit-listen-01",
  "type": "listen-and-select",
  "schemaVersion": 1,
  "prompt": {
    "textRef": "concept.fruit.apple.term",
    "audioAssetRef": "audio-en-apple"
  },
  "options": [
    { "id": "apple", "imageAssetRef": "img-apple" },
    { "id": "banana", "imageAssetRef": "img-banana" },
    { "id": "orange", "imageAssetRef": "img-orange" }
  ],
  "evaluationPolicy": {
    "mode": "single-choice",
    "answerRef": "protected-answer-key"
  }
}
```

Never expose answer keys or grading logic in public client payloads. Evaluate answers server-side.

### 10.3 Player Requirements

- Resume lessons with per-activity checkpoints.
- Audio replay and optional captions.
- Reduced-motion support.
- Offline progress persistence with reconnect sync.
- Avoid unnecessary child PII in telemetry.

---

## 11. Multilingual Story Reader

### 11.1 Features

- Select story language from available localized editions.
- Select narration locale independently when supported.
- Filter voice profiles by actual capability.
- Reading styles (`warm`, `playful`, `calm`, `adventurous`, `teacher-like`) when supported.
- Adjustable playback speed within supported bounds.
- Pause, resume, replay sentence/segment, captions, and translation toggle.
- Chapter/segment navigation and saved reading positions.
- Offline audio downloads where license/policy allows.

### 11.2 Voice Registry

Do not hardcode genders or vendor-specific voice names. Describe voices using:

- `voiceId`, `providerId`, `supportedLocales`, `displayName`, `voiceStyleTags`, `ageAppropriate`, `sampleAssetRef`, `capabilities`, `availability`, and `licenseMetadata`.

### 11.3 TTS Pipeline

1. Select text segment and locale.
2. Verify content usage rights.
3. Choose provider/model/voice by capability.
4. Normalize prompt and pronunciation hints.
5. Synthesize audio via background job.
6. Validate duration, format, errors, and content.
7. Upload to object storage.
8. Store metadata and link to the story segment.
9. Review before publishing for children.

---

## 12. AI Content Studio

### 12.1 Quick Production

1. Enter topic, age band, learning locale, explanation locale, objectives, experience modes, and optional story/image/voice toggles.
2. AI proposes curriculum / learning package.
3. AI generates draft lessons, activities, stories, media briefs, and audio jobs.
4. Preview, review, edit, and publish—never auto-publish.

### 12.2 Advanced AI Production Studio

Stage-by-stage editorial control covering brief, outline, vocabulary map, scripts, localization/adaptation, story structure, character design, storyboard, images, voice/TTS, activities, composition, preview, QA, safety review, approval, and publishing. Each stage supports partial regeneration, manual edits, diffs, versioning, and rollback.

### 12.3 Multilingual Production Workflows

Support all three paths separately: authoring natively in the target locale, translating existing content, and culturally/age-appropriately adapting content. Every artifact records `sourceLocale`, `targetLocale`, `operationType`, `provider`, `model`, `promptVersion`, `reviewStatus`, and provenance.

### 12.4 Standard Pipeline

```text
Brief
  → Learning Goals
  → Curriculum / Package
  → Source Content
  → Localization / Adaptation
  → Story & Activities
  → Image / Audio Generation
  → Experience Composition
  → Automated QA
  → Human Review
  → Approval
  → Immutable Publication Snapshot
```

### 12.5 Structured Outputs

- Use JSON Schema / structured outputs and validate before persisting.
- Store prompt template version, provider, model, and generation metadata.
- Bounded retries with idempotency keys.
- Never let AI emit executable routes, code, or renderers.

---

## 13. AI Provider Architecture

Vendor-neutral provider interfaces:

```ts
interface TextGenerationProvider {
  generateText(input: TextGenerationInput): Promise<TextGenerationResult>;
}

interface StructuredGenerationProvider {
  generateStructured<T>(
    input: StructuredGenerationInput,
    schema: JsonSchema
  ): Promise<T>;
}

interface ImageGenerationProvider {
  generateImage(input: ImageGenerationInput): Promise<GeneratedAsset>;
}

interface TtsProvider {
  getCapabilities(): Promise<TtsCapabilities>;
  synthesize(input: TtsInput): Promise<GeneratedAudio>;
}

interface SpeechRecognitionProvider {
  transcribe(input: SpeechInput): Promise<TranscriptResult>;
}

interface SafetyReviewProvider {
  review(input: SafetyReviewInput): Promise<SafetyReviewResult>;
}
```

### 13.1 Capability-Based Routing

Route by locale, task type, output format, voice/style support, latency, cost, availability, safety requirements, and privacy/data-residency requirements. Hide or clearly flag unsupported options.

### 13.2 Secrets

Keep API keys strictly server-side. Never expose secrets to browsers, commit `.env`, or store plaintext keys in MongoDB.

---

## 14. Audio, Speech & Pronunciation

### 14.1 MVP

Pre-generated audio playback, word/sentence/segment replay, bounded volume/speed controls, captions, listen-and-select, and story narration.

### 14.2 Child Voice Recording

Disabled by default in MVP. Enable only after defining explicit purpose, separate revocable parental consent, retention/deletion policy, secure restricted processing, no default AI training, and legal compliance review. Do not equate raw STT output with reliable pronunciation grading or shame learners.

---

## 15. API Design (`/api/v1`)

### 15.1 Core Proposed Routes

```text
POST   /auth/session
GET    /me
GET    /languages
GET    /languages/capabilities

GET    /learners
POST   /learners
PATCH  /learners/:learnerId
GET    /learners/:learnerId/preferences
PATCH  /learners/:learnerId/preferences

GET    /programs
GET    /programs/:programId
GET    /lessons/:lessonId
POST   /lessons/:lessonId/start
POST   /lessons/:lessonId/progress
POST   /activities/:activityId/answer

GET    /stories
GET    /stories/:storyId
GET    /stories/:storyId/localizations
GET    /voices?locale=en-US
POST   /stories/:storyId/audio-jobs

POST   /studio/quick-jobs
GET    /studio/jobs/:jobId
POST   /studio/advanced-projects
POST   /studio/projects/:projectId/stages/:stageId/run
PATCH  /studio/projects/:projectId/artifacts/:artifactId
POST   /studio/projects/:projectId/review
POST   /studio/projects/:projectId/publish

GET    /parent/dashboard
GET    /parent/consents
PATCH  /parent/preferences
POST   /parent/data-export
POST   /parent/data-deletion
```

### 15.2 API Rules

Validate inputs/outputs, enforce server-side AuthN/AuthZ and ownership checks, rate limit, paginate lists, enforce idempotency on jobs/progress, never leak answer keys/internal prompts/stack traces/secrets, and version APIs and schemas independently.

---

## 16. Privacy, Child Safety & Security

### 16.1 Data Minimization

Use nicknames/avatars instead of real names, no precise GPS location, no open chat, no public social feeds, no targeted ads, no default AI training on child data, minimal non-PII analytics, and full export/correction/deletion flows.

### 16.2 Parental Consent

Versioned, purpose-scoped consent records. Basic data-processing consent does not imply voice recording consent, and recording consent does not imply model-training consent.

### 16.3 Security Checklist

Secure cookies/sessions, CSRF protection, rate limiting, input validation, output encoding, upload MIME/size verification, signed media URLs where needed, server-side secrets, encryption in transit/at rest, RBAC, audit logs, dependency updates, and backup/restore testing.

---

## 17. Offline, Performance & Accessibility

- **PWA:** App shell caching, authorized metadata/content caching, IndexedDB progress queue, conflict handling, avoid caching sensitive secrets.
- **Performance:** Lazy-loaded media, responsive images, audio streaming, bounded preloading, optimized animations.
- **Accessibility:** Large touch targets, sufficient contrast, captions, reduced motion, no color-only indicators, replayable audio instructions, screen-reader support for parents.

---

## 18. Android & Deployment

- **Strategy:** Web-first responsive app packaged via **Capacitor** once web/API/auth/audio/offline stabilize—avoid maintaining dual UI codebases early.
- **Environment Variables:** Keep secrets in hosting secret managers (never committed). See [`.env.example`](../.env.example) for the current list.

---

## 19. Proposed Repository Structure (v1.1 Historical)

Archived v1.1 proposed a `src/` layout; the actual repository uses a **root-based layout** (no `src/` directory). See [`README.md`](../README.md) and [`AGENTS.md`](../AGENTS.md).

---

## 20. Design System & UI Experience

Friendly, playful, calm, and low-overload learner views; denser parent and admin views sharing the same design tokens; responsive across phone, tablet, and desktop; configurable experience presets supporting `reducedMotionCompatible`.

---

## 21. Analytics & Progress

Collect only minimal events needed for product quality and supportive parent insights (`lesson_started`, `lesson_paused`, `lesson_completed`, `activity_attempted`, `activity_completed`, `audio_replayed`, `story_segment_completed`, `locale_changed`). Never log raw child audio or sensitive PII.

---

## 22. Testing Strategy

- **Unit tests:** Locale selection/fallback, capability filtering, validators, renderer registry, progress transitions, adapters, permissions.
- **Integration tests:** Repositories, auth/ownership, progress writes, story localizations, voice filtering, jobs, review/publish workflows.
- **E2E tests:** Create learner profile, set `en` learning + `vi` explanation, complete lesson, switch experience modes, read story with narration toggle, offline resume, editorial draft → review → publish.
- **Content QA:** Language accuracy, natural phrasing, age appropriateness, audio-text and image-concept alignment, child safety, rights verification.

---

## 23. Implementation Roadmap (v1.1 Historical)

Phases 0–10 spanned Foundation → Identity/Parent/Learner → Language Registry & Content Core → Lesson Engine → Story Reader & Voice → Hybrid Experiences → AI Quick Production → Advanced Studio → Parent Dashboard & Quality → PWA & Android → Language Expansion.

---

## 24. Definition of Done

A feature is done only with typed contracts & validation, server-side authorization, loading/empty/error/retry states, tests, accessibility, secret-free logs, offline handling where relevant, updated docs, no hardcoded locales/providers, no untrusted DB code execution, and adherence to review/publish policies.

---

## 25. Risks & Mitigations

| Risk | Mitigation |
| --- | --- |
| Logic locked to English | Locale-first domain model |
| Unnatural AI translations | Review & adaptation workflow |
| Voice lacks locale/style | Capability-based registry |
| Invalid AI JSON | Structured outputs + schema validation |
| Unsafe AI content for children | Safety QA + human review |
| Duplicated per-language content | Shared concepts/packages + localized variants |
| Unstructured MongoDB drift | Versioned schemas, validation, migrations |
| High audio/image costs | Caching, reuse, quotas, job controls |
| Child data leakage | Data minimization, access control, consent |
| Unsafe renderer execution | Trusted renderer registry |
| Web/Android drift | Shared web-first logic + device E2E |
| Accidental AI publish | Draft / review / approve / publish separation |

---

## 26. Architecture Decision Records (ADRs)

- **ADR-001:** Name the product `TM-Lingo` instead of `TM-Kids-English`.
- **ADR-002:** Locale-first domain modeling (never hardcode `en` or `vi`).
- **ADR-003:** Separate Learning Content, Experience Composition, and Experience Presets.
- **ADR-004:** MongoDB Atlas as primary database with versioned schemas and validation.
- **ADR-005:** Web-first single codebase; Capacitor for Android.
- **ADR-006:** AI provider adapters (Gemini initial, not a domain dependency).
- **ADR-007:** Human-reviewed publishing (AI output always starts as `draft`).
- **ADR-008:** Child privacy by design (minimization, consent, no open chat/social/training by default).

---

## 27. Sequential Implementation Prompts (Historical)

The original v1.1 plan used 9 sequential prompts covering: (1) Project Foundation, (2) Domain Contracts & MongoDB, (3) Parent & Learner Experience, (4) Content Core & Lesson Player, (5) Hybrid Experience System, (6) Story Reader & Voice, (7) AI Quick Production, (8) Advanced AI Production Studio, and (9) Privacy, QA, PWA & Android Readiness.

---

## 28. First Vertical Slice: Fruits

- **Package:** Topic *Fruits*, age band 3–5, `learningLocale: en`, `explanationLocale: vi`, concepts `apple`, `banana`, `orange`.
- **Modes:** `guided`, `story`, `game`, `flashcards`, `listening`.
- **Story Reader:** English story, Vietnamese explanation, English narration where supported.
- **Acceptance:** One package renders across multiple modes; changing `interfaceLocale` never alters `learningLocale`; progress persists per `(learner, lesson, learningLocale)`; AI outputs remain `draft` until reviewed.

---

## 29. AI Coding Agent Guidelines (v1.1)

Read docs and inspect the repo before editing; preserve working code; build vertically; avoid hardcoded `en`/`vi`; keep MongoDB & API keys server-only; validate AI outputs; never execute DB HTML/JS; never auto-publish AI content; keep child audio recording off in MVP; verify with tests and report changes accurately.

---

## 30. Technical References

- Google AI Studio Build mode: https://ai.google.dev/gemini-api/docs/aistudio-build-mode
- Capacitor documentation: https://capacitorjs.com/docs
- Capacitor Android: https://capacitorjs.com/docs/android
- Gemini TTS documentation: https://docs.cloud.google.com/text-to-speech/docs/gemini-tts

---

## Conclusion

**TM-Lingo is a multilingual learning platform for children, not an English app extended with translations.**

Every architectural layer—content, locales, lessons, experiences, stories, voices, AI production, progress, and APIs—must support adding new languages without rewriting the core system.
