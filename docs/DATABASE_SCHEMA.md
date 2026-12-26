# ADITYA.DEV — Database Schema

- **Status:** Phase 1 approved — implemented and verified through M2 (2026-12-26); awaiting review before M3
- **Version:** 1.1 (2026-12-26)
- **Database:** MongoDB via Mongoose 9 (single database, no abstraction layer)
- **Models location:** `src/models/` · **Schemas/services:** `src/features/*`

---

## 1. Conventions

| Convention | Rule |
|---|---|
| Primary key | MongoDB `ObjectId` (`_id`). Exposed to clients only as validated hex strings. |
| Timestamps | Every non-internal collection has `createdAt` and `updatedAt` via `{ timestamps: true }`. TTL collection (`RateLimit`) uses explicit timestamps. |
| Collection naming | Mongoose pluralized lowercase collection names (e.g., `Project` → `projects`). |
| Public DTOs | Services map lean documents to plain DTOs with ISO date strings; Mongoose documents never leave the server layer. |
| Slugs | Lowercase `[a-z0-9-]`, 2–80 chars, no leading/trailing hyphen. Unique within the collection. Routable content stores `previousSlugs: string[]` for permanent redirects. |
| Tags | Normalized lowercase kebab strings, deduplicated, max 12 per document, each 1–32 chars. |
| URL slugs in filters | `categorySlug`, `taxonomy kind` are stable admin-editable slugs. Renaming a category slug cascades to content in a transaction/service operation (or is restricted; see §5). |
| Publication | `status: "draft" \| "published" \| "archived"` + `publishedAt: Date \| null`. Drafts/archived are never returned by public queries. |
| Sample content | `isSample: Boolean` publicly displayed as a **Sample** badge/banner and forces `noindex` on detail pages even if `seo.noIndex` is false. |
| Review flags | `needsReview: Boolean` admin-only marker for seed facts requiring owner confirmation/details. Not shown publicly. |
| Seed identity | `seedKey: String` unique sparse index on seeded collections. Seed upserts use `$setOnInsert` keyed by `seedKey` so re-running never overwrites edited records. Singletons use `key: "main"`. |
| Ordering | Manual `order: Number` (0-based) on ordered collections; ties broken by `createdAt`/title. |
| Indexes | Defined in model schemas. `autoIndex` may be enabled in development; production runs `npm run db:indexes` (`Model.createIndexes()`) rather than destructive sync. |
| Referential integrity | MongoDB has no foreign keys. Services validate references on write and block destructive taxonomy/media deletes when in use. Relationships use ObjectId refs for internal links (e.g., `latestProjectId`) and slugs for URL/content category references. |
| Sensitive fields | `passwordHash`, session `tokenHash`, `MediaAsset.data`, and admin-only notes are `select: false` by default. |
| NoSQL injection | Services whitelist fields and never spread request objects into queries/updates. `mongoose.set("sanitizeFilter", true)`. Strict Zod objects reject unknown keys. |

### 1.1 Shared sub-schemas

```ts
Seo {
  title?: string          // ≤ 70 chars
  description?: string    // ≤ 180 chars
  ogImageUrl?: string     // assetUrl (https or internal /...)
  noIndex?: boolean       // default false
}

ImageRef {
  url: string             // assetUrl; /api/media/<id>, /images/..., or https://
  alt: string             // required for meaningful images (1–160 chars)
  isPlaceholder: boolean  // default false
  width?: number
  height?: number
}
```

`assetUrl` validation: `https://…` or an internal absolute path starting with `/` that is not protocol-relative (`//`). No `javascript:`, `data:`, `blob:`, or `http:` (except local dev seed paths are internal `/…`). External links (`github`, `live`, `externalReferences`) require `https://` (an optional `ALLOW_HTTP_URLS=true` development-only flag may permit `http://localhost`).

### 1.2 Relationship map

```
Profile (singleton) ──< Experience, Education, Skill, SocialLink (logical, not refs)
SiteSettings (singleton) ──> Project (latestProjectId, optional ref)
Category (taxonomy by kind) <── categorySlug ── Project, Article, LearningResource,
                                               Experiment, Activity, Skill,
                                               CollaborationOpportunity, CollaborationRequest
Project ──< MediaAsset (via URL /api/media/<id>, logical reference)
Article / LearningResource / Experiment / Profile / SiteSettings ──> MediaAsset (logical)
AdminUser ──< AdminSession
AdminUser ──< AdminAuditLog
AdminUser ──< MediaAsset.uploadedBy
CollaborationRequest / ContactMessage : standalone submissions, admin-managed
RateLimit : internal, TTL
```

---

## 2. Collection Overview

| # | Model | Collection | Purpose | Seeded? | Public? |
|---|---|---|---|---|---|
| 1 | `AdminUser` | `adminusers` | Admin accounts | No (CLI only) | No |
| 2 | `AdminSession` | `adminsessions` | DB-backed admin sessions | No | No |
| 3 | `AdminAuditLog` | `adminauditlogs` | Audit trail of admin actions | No | No |
| 4 | `Profile` | `profiles` | Personal/profile content (singleton) | Yes (`key: main`) | Yes |
| 5 | `SiteSettings` | `sitesettings` | Site-wide config, hero, stats, focus, SEO (singleton) | Yes (`key: main`) | Yes |
| 6 | `Category` | `categories` | Categories for every taxonomy kind | Yes | Yes (names/slugs) |
| 7 | `SocialLink` | `sociallinks` | GitHub, LinkedIn, other links | Yes (disabled placeholders) | Configured only |
| 8 | `Project` | `projects` | Project case studies | Yes (sample) | Published only |
| 9 | `Skill` | `skills` | Stack Explorer + tech stack data | Yes | Visible only |
| 10 | `Experience` | `experiences` | Professional timeline | Yes | Visible only |
| 11 | `Education` | `educations` | Education timeline | Yes | Visible only |
| 12 | `Activity` | `activities` | Developer activity timeline | Yes (sample) | Published only |
| 13 | `Article` | `articles` | Journal entries (Markdown) | Yes (sample) | Published only |
| 14 | `LearningResource` | `learningresources` | Tutorials, roadmaps, notes, resources | Yes (sample) | Published only |
| 15 | `Experiment` | `experiments` | Lab experiments + demo registry keys | Yes (sample) | Published only |
| 16 | `CollaborationOpportunity` | `collaborationopportunities` | Open/in-progress/completed opportunities | Yes (sample) | Published only |
| 17 | `CollaborationRequest` | `collaborationrequests` | Inbound collaboration requests | No | Admin only |
| 18 | `ContactMessage` | `contactmessages` | Inbound contact messages | No | Admin only |
| 19 | `MediaAsset` | `mediaassets` | Processed uploaded images (WebP bytes) | No | Served by ID |
| 20 | `RateLimit` | `ratelimits` | Fixed-window rate-limit buckets (TTL) | No | No |

**Why the extra collections beyond the brief's suggested list?**

- `Category` — the brief requires admin-managed categories; storing them avoids hardcoded enums and enables adding/renaming categories safely.
- `AdminSession` — server-revocable, DB-backed sessions rather than stateless JWTs.
- `MediaAsset` — serverless-safe image storage without an external storage vendor.
- `AdminAuditLog` — accountability for content/publish/security actions.
- `RateLimit` — distributed rate limiting that works across serverless instances.

---

## 3. Admin & Security Collections

### 3.1 `AdminUser` (`adminusers`)

| Field | Type | Validation / default | Notes |
|---|---|---|---|
| `name` | String | 2–80, default `"Aditya"` | Display name |
| `email` | String | required, lowercase, trim, email format, unique | Login identifier |
| `passwordHash` | String | required, `select: false` | Argon2id encoded hash |
| `role` | String | enum `["owner","admin"]`, default `"owner"` | Reserved for future multi-admin; only `owner` used in v1 |
| `isActive` | Boolean | default `true` | Deactivated users cannot authenticate |
| `failedLoginAttempts` | Number | default `0`, min 0 | Reset on successful login |
| `lockedUntil` | Date \| null | default `null` | Temporary lockout |
| `lastLoginAt` | Date \| null | default `null` | Updated on login |
| `passwordChangedAt` | Date \| null | default `null` | Set on password creation/change |
| `createdAt`, `updatedAt` | Date | timestamps | |

Indexes: `{ email: 1 }` unique. `passwordHash` and lockout counters are never included in any admin DTO except non-sensitive display fields.

### 3.2 `AdminSession` (`adminsessions`)

| Field | Type | Validation / default | Notes |
|---|---|---|---|
| `adminUserId` | ObjectId | ref `AdminUser`, required, index | Session owner |
| `tokenHash` | String | required, unique, `select: false` | SHA-256 hex of 32-byte random token; raw token only in cookie |
| `expiresAt` | Date | required | Absolute expiry (12 h from creation) |
| `lastUsedAt` | Date | required, default now | Idle timeout check (4 h); updated at most every 5 min |
| `revokedAt` | Date \| null | default `null` | Set on logout/password change |
| `ipHash` | String \| null | optional | Salted hash, never raw IP |
| `userAgent` | String \| null | optional, ≤ 300 chars | Session context |
| `createdAt`, `updatedAt` | Date | timestamps | |

Indexes: `{ tokenHash: 1 }` unique; `{ adminUserId: 1, revokedAt: 1 }`; TTL `{ expiresAt: 1 }` with `expireAfterSeconds: 0` (MongoDB TTL monitor runs ~every 60 s, so code always checks `expiresAt` and `lastUsedAt` explicitly).

### 3.3 `AdminAuditLog` (`adminauditlogs`)

| Field | Type | Validation / default |
|---|---|---|
| `adminUserId` | ObjectId | ref `AdminUser`, required, index |
| `actorEmail` | String | snapshot of email at time of action |
| `action` | String | enum: `login`, `login_failed`, `logout`, `create`, `update`, `delete`, `publish`, `unpublish`, `upload`, `password_change`, `revoke_sessions`, `seed` |
| `resource` | String | enum/string: `project`, `article`, `learning`, `experiment`, `profile`, `settings`, `taxonomy`, `social_link`, `opportunity`, `request`, `message`, `media`, `admin`, `auth` |
| `resourceId` | String \| null | stringified id when applicable |
| `summary` | String | ≤ 240 chars human-readable, never contains secrets/password/tokens |
| `createdAt` | Date | default now |

Indexes: `{ createdAt: -1 }`; `{ adminUserId: 1, createdAt: -1 }`. TTL optional later (e.g., 365 days); not enabled in v1.

---

## 4. Singleton Content Collections

### 4.1 `Profile` (`profiles`)

Singleton key: `key: "main"` (unique).

| Field | Type | Validation / default | Notes |
|---|---|---|---|
| `key` | String | enum `["main"]`, unique, default `"main"` | Singleton guard |
| `fullName` | String | required, 2–100 | Seed: Aditya Bapusaheb Chaudhari |
| `headline` | String | required, 2–100 | Seed: `Full-Stack Software Developer` |
| `role` | String | required, 2–100 | Seed: `Junior Software Developer` |
| `company` | `{ name: String, url?: String }` | name required; url https | Seed: Akarvi Labs Pvt. Ltd., `https://akarvi.com` |
| `shortBio` | String | required, 40–320 | Home intro, plain text |
| `publicEmail` | String \| null | email format, lowercase, default `null` | Hidden/disabled in UI until set |
| `location` | String \| null | ≤ 80, default `null` | Optional |
| `avatarUrl` | String \| null | assetUrl, default `null` | Optional real headshot; monogram fallback |
| `resume` | `{ url: String\|null, label: String, updatedAt: Date\|null }` | label default `"Download résumé"`; url https or internal `/resume/...pdf` | Button disabled with note when `url` null |
| `story` | String (Markdown) | required, 40–8,000 chars | "My Story" section |
| `journeyIntro` | String | optional, ≤ 400 | Intro above timeline |
| `pullQuote` | String \| null | ≤ 220 | Editorial pull quote |
| `beliefs` | `[String]` | max 8, each ≤ 280 | "What I believe about software development" |
| `philosophy` | `[{ title: String, body: String }]` | max 8; title ≤ 80, body ≤ 400 | Numbered principles |
| `goals` | `[String]` | max 8, each ≤ 240 | "My Goals" |
| `interests` | `[String]` | max 12, each ≤ 60 | "Personal Interests" |
| `needsReview` | Boolean | default `true` for seed | Admin flag |
| `createdAt`, `updatedAt` | Date | timestamps | |

Seed copy uses only confirmed facts plus general professional philosophy phrased as editable themes; no invented biography, hobbies, awards, or dates.

### 4.2 `SiteSettings` (`sitesettings`)

Singleton key: `key: "main"` (unique).

| Field | Type | Validation / default | Notes |
|---|---|---|---|
| `key` | String | enum `["main"]`, unique, default `"main"` | |
| `siteName` | String | default `"ADITYA.DEV"`, ≤ 40 | |
| `tagline` | String | default `"Building ideas into digital experiences."`, ≤ 160 | Footer/default meta |
| `defaultSeo` | `{ title: String, description: String, ogImageUrl?: String }` | title ≤ 70, description ≤ 180 | |
| `availability` | `{ status: "open"\|"limited"\|"closed", label: String, note?: String, acceptingCollaborations: Boolean, updatedAt: Date }` | label ≤ 60; default `open` / `"Open to collaboration"` | Drives nav pill, contact, collaborate, JSON-LD availability |
| `hero` | `{ statusLine, headingLines: [String], intro, primaryCta: {label, href}, secondaryCta: {label, href} }` | headingLines 1–5, each ≤ 60, may include `*accent*` markup; intro ≤ 360; labels ≤ 32; hrefs internal `/...` or https | Seed heading lines: `["Building ideas into", "*digital*", "experiences."]`; intro derived from confirmed role/stack |
| `liveStatus` | `{ workStatus: String, currentFocus: String, exploring: [String], latestProjectId: ObjectId\|null, updatedAt: Date }` | workStatus ≤ 120; currentFocus ≤ 160; exploring max 8 items ≤ 40; latestProjectId ref `Project` | Manually curated snapshot. `latestProjectId` must reference a published project; fallback to most recent published if null/deleted. `updatedAt` updated when admin saves live status or clicks "Mark updated now" |
| `stats` | `[{ key: String, label: String, value: Number\|null, prefix?: String, suffix?: String, note?: String, isPlaceholder: Boolean, visible: Boolean, order: Number }]` | label ≤ 48; value ≥ 0 if set; prefix/suffix ≤ 8; note ≤ 80; key slug unique within array | Seed: placeholder values where unverified |
| `focusAreas` | `[{ title: String, description: String, iconKey: String, note?: String, visible: Boolean, order: Number }]` | title ≤ 60; description ≤ 220; iconKey from allowed icon map; max 10 | Seed: System Design, Cloud Infrastructure, AI-powered development, Full-stack architecture, React Native |
| `collaborationCta` | `{ heading, body, primaryLabel, secondaryLabel }` | heading ≤ 120, body ≤ 300, labels ≤ 32 | Default heading: "Have an idea? Let's build something meaningful." |
| `contactIntro` | String | ≤ 300 | |
| `footerNote` | String | ≤ 200 | |
| `notificationEmail` | String \| null | email format | Overrides `ADMIN_NOTIFICATION_EMAIL` for submissions; null → env fallback |
| `createdAt`, `updatedAt` | Date | timestamps | |

---

## 5. Taxonomy and Links

### 5.1 `Category` (`categories`)

| Field | Type | Validation / default | Notes |
|---|---|---|---|
| `kind` | String | enum `project`, `article`, `learning`, `skill`, `experiment`, `activity`, `collaboration` | Required |
| `name` | String | required, 2–60 | Display label |
| `slug` | String | required, slug format, ≤ 60 | Used in content `categorySlug` and URLs |
| `description` | String | optional, ≤ 200 | Shown in filters/headers when useful |
| `iconKey` | String | optional, allowed icon map | |
| `order` | Number | default 0 | |
| `isVisible` | Boolean | default `true` | Hidden categories excluded from public filter lists; content in them falls back to "Other" or is hidden from listings? See note below |
| `seedKey` | String | unique sparse | `category:<kind>:<slug>` |
| `createdAt`, `updatedAt` | Date | timestamps | |

Indexes: `{ kind: 1, slug: 1 }` unique; `{ kind: 1, isVisible: 1, order: 1 }`; `seedKey` unique sparse.

Seeded categories:

| Kind | Slugs (names) |
|---|---|
| `project` | `full-stack` (Full Stack), `frontend` (Frontend), `backend` (Backend), `mobile` (Mobile), `ai-experimental` (AI / Experimental) |
| `article` | `development-journey` (Development Journey), `technical-articles` (Technical Articles), `lessons-learned` (Lessons Learned), `project-development` (Project Development), `career-growth` (Career Growth), `experiments` (Experiments) |
| `learning` | `java` (Java Development), `spring-boot` (Spring Boot), `mern-stack` (MERN Stack), `nextjs` (Next.js), `react-native` (React Native), `git-github` (Git and GitHub), `docker-devops` (Docker and DevOps), `system-design` (System Design), `ai-development` (AI Development) |
| `skill` | `frontend` (Frontend), `backend` (Backend), `database` (Database), `mobile` (Mobile), `tools` (Tools), `ai` (AI / Other) |
| `experiment` | `ui` (UI), `animation` (Animation), `utility` (Utility), `mini-project` (Mini Project), `prototype` (Prototype) |
| `activity` | `project` (Project), `experiment` (Experiment), `article` (Article), `learning` (Learning), `open-source` (Open Source), `milestone` (Milestone) |
| `collaboration` | `student-project` (Student Project), `open-source` (Open Source), `hackathon` (Hackathon), `technical-discussion` (Technical Discussion), `startup-idea` (Startup Idea), `learning-group` (Learning Group) |

Category management rules:

- Renaming `name` is free (does not affect references).
- Changing `slug` is allowed only through a service that cascades `categorySlug` updates to all referencing content (projects, articles, learning resources, experiments, activities, skills, opportunities; for requests it is blocked if historical requests exist, or cascaded too within a transaction). Slug changes are validated for uniqueness and the public route cache is invalidated.
- Deleting is blocked while any document references the category (including archived and requests); admin must reassign first.
- Hiding a category: content in it remains accessible but the category is omitted from public filter lists and mapped to "Other" in labels; admin UI warns with the count of affected published items.
- Built-in slug defaults are seeded but editable/hideable; no hardcoded category IDs in UI beyond behavioral defaults (e.g., homepage featured filter uses category names from DB).

### 5.2 `SocialLink` (`sociallinks`)

| Field | Type | Validation / default |
|---|---|---|
| `platform` | String | enum `github`, `linkedin`, `x`, `youtube`, `instagram`, `mastodon`, `website`, `other` |
| `label` | String | required, 2–50 (e.g., "GitHub") |
| `url` | String \| null | https URL; `null` means not configured |
| `iconKey` | String | optional override from allowed icon map (defaults by platform) |
| `visible` | Boolean | default `false` until URL is set |
| `order` | Number | default 0 |
| `needsReview` | Boolean | default `false` |
| `seedKey` | String | unique sparse (`social:github`, `social:linkedin`) |
| `createdAt`, `updatedAt` | Date | timestamps |

Indexes: `{ visible: 1, order: 1 }`; `seedKey` unique sparse. Public queries require `visible: true` and non-empty valid URL. Seed: GitHub + LinkedIn with `url: null`, `visible: false`, `needsReview: true`.

---

## 6. Portfolio Content Collections

### 6.1 `Project` (`projects`)

| Field | Type | Validation / default | Notes |
|---|---|---|---|
| `title` | String | required, 2–120 | |
| `slug` | String | required, unique, slug | |
| `previousSlugs` | `[String]` | default `[]`, indexed | 301 to current slug |
| `summary` | String | required, 20–300 | Card + detail deck |
| `categorySlug` | String | required, must exist in Category(kind `project`) | Single category |
| `tags` | `[String]` | default `[]`, max 12 | |
| `techStack` | `[String]` | 1–24 items, each 1–40 chars | Display order preserved |
| `thumbnail` | `ImageRef \| null` | optional for drafts; publish requires URL+alt (or `isPlaceholder` with generated art) | `isPlaceholder` shows `Placeholder` badge |
| `gallery` | `[ImageRef & { caption?: String }]` | max 12 | Screenshots; placeholders allowed |
| `stage` | String | enum `concept`, `in-progress`, `completed`, `maintained`, `paused`; default `in-progress` | UI maps to labels |
| `stageNote` | String | optional, ≤ 100 | e.g., "MVP in progress" |
| `role` | String | optional, ≤ 100 | Owner-entered only |
| `year` | String | optional, ≤ 20 | e.g., "2026" |
| `overview` | String (Markdown) | required for publish, 40–12,000 chars | |
| `problem` | String (Markdown) | optional, ≤ 6,000 | |
| `solution` | String (Markdown) | optional, ≤ 6,000 | |
| `architecture` | `{ summary?: String (Markdown, ≤ 6,000), diagram?: ImageRef\|null, decisions: [{ title: String, body: String }] }` | decisions max 8; title ≤ 100, body ≤ 500 | Diagram optional; decisions optional |
| `features` | `[{ title: String, description: String }]` | max 12; title ≤ 100, description ≤ 400 | Key features |
| `challenges` | `[{ title: String, description: String, resolution?: String }]` | max 8; title ≤ 100, description ≤ 500, resolution ≤ 500 | |
| `links` | `{ github: String\|null, live: String\|null, repoNote?: String, liveNote?: String }` | https only or null; notes ≤ 100 | Null links show note or are omitted |
| `sanitizedNotice` | String \| null | ≤ 300 | Visible notice for sanitized/private work |
| `featured` | Boolean | default `false` | Homepage showcase eligibility |
| `order` | Number | default 0 | Featured/home ordering |
| `status` | String | enum `draft`, `published`, `archived`; default `draft` | |
| `publishedAt` | Date \| null | set when first published | |
| `isSample` | Boolean | default `false` | |
| `needsReview` | Boolean | default `false` | Admin-only |
| `seo` | `Seo` | | |
| `seedKey` | String | unique sparse | e.g., `project:ecomax-ecare-crm` |
| `createdAt`, `updatedAt` | Date | timestamps | |

Indexes:

- `{ slug: 1 }` unique; `{ previousSlugs: 1 }`
- `{ status: 1, featured: 1, order: 1 }`
- `{ status: 1, categorySlug: 1, publishedAt: -1 }`
- `{ status: 1, techStack: 1 }`, `{ status: 1, tags: 1 }`
- Text index `{ title: "text", summary: "text", techStack: "text", tags: "text", overview: "text" }` with weights `title: 10, techStack: 5, summary: 4, tags: 3, overview: 1` for explorer search.

Seed projects (all `isSample: true`, `needsReview: true`, placeholder visuals, no invented metrics/testimonials):

| Seed key | Title | Category | Intended narrative role |
|---|---|---|---|
| `project:ecomax-ecare-crm` | Ecomax E-Care CRM | `full-stack` | Sanitized CRM case-study placeholder; architecture generalized; no private links/code/customer data |
| `project:maison-luxora` | Maison Luxora | `full-stack` | Sample commerce/digital experience case-study placeholder (to be replaced with verified owner description) |
| `project:medipulse` | MediPulse | `full-stack` | Sample health-tech dashboard concept placeholder |
| `project:sentinelx` | SentinelX | `backend` | Sample security/backend engineering placeholder |
| `project:devatlas-lab` | DevAtlas (experimental) | `ai-experimental` | Sample AI-assisted developer utility case study |
| `project:limegrid-ui` | LimeGrid UI Experiments | `frontend` | Sample frontend/interaction study |

All six carry a `sanitizedNotice` or sample notice; `links.github`/`links.live` are null until owner supplies public URLs. Tech stacks are marked illustrative placeholders in seed copy and must be confirmed by owner. Sample detail pages are `noindex`.

### 6.2 `Skill` (`skills`)

| Field | Type | Validation / default |
|---|---|---|
| `name` | String | required, 1–40 (e.g., `Next.js`, `Spring Boot`) |
| `slug` | String | required, unique, slug (e.g., `nextjs`, `spring-boot`) |
| `categorySlug` | String | required, Category(kind `skill`) |
| `description` | String | required, 20–320; factual, no proficiency claims |
| `usageNote` | String | optional, ≤ 200; where Aditya uses/explores it (owner-entered; optional) |
| `iconKey` | String | optional, allowed icon map |
| `isCore` | Boolean | default `false` |
| `visible` | Boolean | default `true` |
| `order` | Number | default 0 |
| `needsReview` | Boolean | default `false` |
| `seedKey` | String | unique sparse (`skill:react`, ...) |
| `createdAt`, `updatedAt` | Date | timestamps |

Indexes: `{ slug: 1 }` unique; `{ visible: 1, categorySlug: 1, order: 1 }`; `seedKey` unique sparse.

Seed: the technologies listed in the brief — JavaScript, TypeScript, React, Next.js, Tailwind CSS, Java, Spring Boot, Node.js, Express, MongoDB, MySQL, PostgreSQL, React Native, Git, Docker, Linux, AWS, plus AI-assisted development — grouped into Frontend / Backend / Database / Mobile / Tools / AI. All `needsReview: true`. No ratings, percentages, or years invented.

### 6.3 `Experience` (`experiences`)

| Field | Type | Validation / default |
|---|---|---|
| `company` | String | required, 2–100 |
| `companyUrl` | String \| null | https or null |
| `role` | String | required, 2–100 |
| `employmentType` | String \| null | e.g., `Full-time`, ≤ 40 |
| `location` | String \| null | ≤ 80 |
| `startDate` | Date \| null | optional; null renders "Dates to be added" (admin `needsReview`) |
| `endDate` | Date \| null | optional; null with `isCurrent: true` renders "Present" |
| `isCurrent` | Boolean | default `false`; if true, `endDate` must be null |
| `summary` | String | optional, ≤ 240; short one-liner |
| `description` | String (Markdown) | optional, ≤ 4,000 |
| `skills` | `[String]` | max 16, each ≤ 40 |
| `achievements` | `[String]` | max 10, each ≤ 240; **seed empty** — owner-entered only |
| `visible` | Boolean | default `true` |
| `order` | Number | default 0 |
| `needsReview` | Boolean | default `false` |
| `seedKey` | String | unique sparse |
| `createdAt`, `updatedAt` | Date | timestamps |

Validation: if both dates present, `endDate >= startDate`; if `isCurrent`, endDate must be null. Indexes: `{ visible: 1, order: 1 }`; `seedKey` unique sparse. Seed: Akarvi Labs Pvt. Ltd. (`companyUrl: https://akarvi.com`), role Junior Software Developer, `isCurrent: true`, `startDate: null`, `summary` limited to confirmed facts, no achievements, `needsReview: true`.

### 6.4 `Education` (`educations`)

| Field | Type | Validation / default |
|---|---|---|
| `institution` | String \| null | ≤ 120; null renders omitted line + admin review flag |
| `institutionUrl` | String \| null | https or null |
| `degree` | String | required, 2–120 |
| `field` | String \| null | ≤ 100 |
| `location` | String \| null | ≤ 80 |
| `startDate` | Date \| null | optional |
| `endDate` | Date \| null | optional |
| `isCurrent` | Boolean | default `false` |
| `description` | String | optional, ≤ 1,500 |
| `highlights` | `[String]` | max 8, each ≤ 200; owner-entered only |
| `visible` | Boolean | default `true` |
| `order` | Number | default 0 |
| `needsReview` | Boolean | default `false` |
| `seedKey` | String | unique sparse |
| `createdAt`, `updatedAt` | Date | timestamps |

Indexes: `{ visible: 1, order: 1 }`; `seedKey` unique sparse. Seed: `degree: "M.Sc. Computer Science"`, institution/dates null, `needsReview: true`.

### 6.5 `Activity` (`activities`)

| Field | Type | Validation / default |
|---|---|---|
| `title` | String | required, 3–120 |
| `description` | String | optional, ≤ 280 |
| `categorySlug` | String | required, Category(kind `activity`) |
| `occurredAt` | Date | required |
| `link` | `{ label: String, href: String } \| null` | optional; label ≤ 40; href internal or https |
| `status` | String | enum `draft`, `published`, `archived`; default `draft` |
| `publishedAt` | Date \| null | |
| `isSample` | Boolean | default `false` |
| `needsReview` | Boolean | default `false` (reserved for future GitHub sync) |
| `source` | String | enum `manual`, `github`, `seed`; default `manual` (future integration ready) |
| `sourceRef` | String \| null | optional external id for future sync de-duplication, sparse unique with `source` |
| `seedKey` | String | unique sparse |
| `createdAt`, `updatedAt` | Date | timestamps |

Indexes: `{ status: 1, occurredAt: -1 }`; `{ status: 1, categorySlug: 1, occurredAt: -1 }`; `{ source: 1, sourceRef: 1 }` unique sparse; `seedKey` unique sparse. Seed: 5 sample items, `isSample: true`, `source: "seed"`, no employer/client outcome claims.

---

## 7. Learning & Journal Collections

### 7.1 `Article` (`articles`)

| Field | Type | Validation / default |
|---|---|---|
| `title` | String | required, 3–140 |
| `slug` | String | required, unique, slug |
| `previousSlugs` | `[String]` | default `[]` |
| `excerpt` | String | required, 40–320 |
| `categorySlug` | String | required, Category(kind `article`) |
| `tags` | `[String]` | default `[]`, max 12 |
| `coverImage` | `ImageRef \| null` | optional; placeholder allowed |
| `content` | String (Markdown) | required for publish, 200–60,000 chars; no raw HTML |
| `readingTimeMinutes` | Number | computed server-side on save (200 wpm, min 1) |
| `wordCount` | Number | computed server-side on save |
| `featured` | Boolean | default `false` |
| `status` | String | enum `draft`, `published`, `archived`; default `draft` |
| `publishedAt` | Date \| null | required when published |
| `isSample` | Boolean | default `false` |
| `needsReview` | Boolean | default `false` |
| `seo` | `Seo` | |
| `seedKey` | String | unique sparse |
| `createdAt`, `updatedAt` | Date | timestamps |

Indexes: `{ slug: 1 }` unique; `{ previousSlugs: 1 }`; `{ status: 1, publishedAt: -1 }`; `{ status: 1, categorySlug: 1, publishedAt: -1 }`; `{ status: 1, featured: 1, publishedAt: -1 }`; `{ tags: 1 }`; text index `{ title: "text", excerpt: "text", tags: "text", content: "text" }` (title weight 10, excerpt 5, tags 4, content 1).

Seed: 3 sample articles, `isSample: true`, `status: "published"`, `needsReview: true`, with real educational content rather than fabricated personal events. Suggested titles/topics (illustrative, to be finalized in implementation):

- "Designing a Spring Boot API you won't hate in six months" — Technical Articles.
- "What building a portfolio OS taught me about scope" — Project Development (written from the build's perspective as a sample, not a fabricated life story).
- "A beginner's map to reading other people's code" — Lessons Learned / Development Journey.

Each article page displays a sample banner and is `noindex` until `isSample` is cleared.

### 7.2 `LearningResource` (`learningresources`)

| Field | Type | Validation / default |
|---|---|---|
| `title` | String | required, 3–140 |
| `slug` | String | required, unique, slug |
| `previousSlugs` | `[String]` | default `[]` |
| `kind` | String | enum `roadmap`, `tutorial`, `note`, `resource`, `tool`, `project-idea`, `interview` |
| `categorySlug` | String | required, Category(kind `learning`) |
| `difficulty` | String | enum `beginner`, `intermediate`, `advanced`; default `beginner` |
| `summary` | String | required, 30–300 |
| `content` | String (Markdown) | required for publish, 100–60,000 chars |
| `roadmapSteps` | `[{ title: String, description: String, resourceSlugs?: [String] }]` | max 14; title ≤ 100, description ≤ 500; required ≥ 1 step for publish when `kind === "roadmap"` |
| `externalReferences` | `[{ title: String, url: String }]` | max 12; title ≤ 120; https URL |
| `tags` | `[String]` | default `[]`, max 12 |
| `estimatedReadMinutes` | Number | computed server-side from content + steps (min 1; roadmaps labeled "estimated") |
| `wordCount` | Number | computed |
| `featured` | Boolean | default `false` |
| `status` | String | enum `draft`, `published`, `archived`; default `draft` |
| `publishedAt` | Date \| null | required when published |
| `isSample` | Boolean | default `false` |
| `needsReview` | Boolean | default `false` |
| `seo` | `Seo` | |
| `seedKey` | String | unique sparse |
| `createdAt`, `updatedAt` | Date | timestamps |

Indexes: `{ slug: 1 }` unique; `{ previousSlugs: 1 }`; `{ status: 1, publishedAt: -1 }`; `{ status: 1, categorySlug: 1, difficulty: 1 }`; `{ status: 1, kind: 1 }`; `{ status: 1, featured: 1, publishedAt: -1 }`; `{ tags: 1 }`; text index `{ title: "text", summary: "text", tags: "text", content: "text" }`.

Future extensibility: `kind` and `roadmapSteps` can later be joined by a `LearningPath` collection or progress collection without changing existing documents. Not implemented in v1.

Seed: at least one sample resource or roadmap for each of the 9 learning categories (9–12 items total), `isSample: true`, `status: "published"`, `needsReview: true`, each with external references to stable official documentation. At least 2 items are `roadmap` kind with steps (e.g., Java Development roadmap, Next.js roadmap). Every sample is `noindex`.

### 7.3 `Experiment` (`experiments`)

| Field | Type | Validation / default |
|---|---|---|
| `title` | String | required, 3–120 |
| `slug` | String | required, unique, slug |
| `previousSlugs` | `[String]` | default `[]` |
| `summary` | String | required, 20–300 |
| `categorySlug` | String | required, Category(kind `experiment`) |
| `tags` | `[String]` | default `[]`, max 12 |
| `techStack` | `[String]` | max 12 |
| `thumbnail` | `ImageRef \| null` | optional |
| `description` | String (Markdown) | required for publish, 60–20,000 chars; sections like Idea, Build notes, What I learned are authored as Markdown headings |
| `demoKey` | String \| null | null or one of the static registry keys (`easing-lab`, `contrast-check`, `grid-composer` in v1). Validated against a server-side allowlist; never a module path |
| `externalDemoUrl` | String \| null | https or null |
| `repoUrl` | String \| null | https or null |
| `featured` | Boolean | default `false` |
| `order` | Number | default 0 |
| `status` | String | enum `draft`, `published`, `archived`; default `draft` |
| `publishedAt` | Date \| null | |
| `isSample` | Boolean | default `false` |
| `needsReview` | Boolean | default `false` |
| `seo` | `Seo` | |
| `seedKey` | String | unique sparse |
| `createdAt`, `updatedAt` | Date | timestamps |

Indexes: `{ slug: 1 }` unique; `{ previousSlugs: 1 }`; `{ status: 1, order: 1 }`; `{ status: 1, categorySlug: 1 }`; `{ tags: 1 }`; text index on title/summary/description/tags.

Seed (all `isSample: true`, `needsReview: true`):

- **Easing Lab** (`easing-lab`, category `animation`) — interactive cubic-bezier curve/easing visualizer with a working registered demo. Demonstrates animation engineering.
- **Contrast Check** (`contrast-check`, category `utility`) — interactive color contrast checker with live preview and AA/AAA feedback. Demonstrates accessibility tooling.
- **Grid Composer** (`grid-composer`, category `ui`) or a prototype case study without `demoKey` — at least one non-interactive experiment to exercise the write-up layout. Final choice at implementation.

---

## 8. Collaboration & Contact Collections

### 8.1 `CollaborationOpportunity` (`collaborationopportunities`)

| Field | Type | Validation / default |
|---|---|---|
| `title` | String | required, 3–120 |
| `slug` | String | required, unique, slug |
| `summary` | String | required, 20–300 |
| `description` | String (Markdown) | optional for drafts; required for publish, 40–8,000 chars |
| `categorySlug` | String | required, Category(kind `collaboration`) — the collaboration type |
| `progress` | String | enum `open`, `in-progress`, `completed`; default `open` (public "Status") |
| `skillsNeeded` | `[String]` | max 10, each ≤ 40 |
| `links` | `[{ label: String, url: String }]` | max 3; label ≤ 40; https |
| `status` | String | enum `draft`, `published`, `archived`; default `draft` (publication) |
| `publishedAt` | Date \| null | |
| `order` | Number | default 0 |
| `isSample` | Boolean | default `false` |
| `needsReview` | Boolean | default `false` |
| `seedKey` | String | unique sparse |
| `createdAt`, `updatedAt` | Date | timestamps |

Indexes: `{ slug: 1 }` unique; `{ status: 1, progress: 1, order: 1 }`; `{ seedKey: 1 }` unique sparse.

Seed: 3 sample opportunities (`isSample: true`), e.g., an open-source learning starter (Open), a hackathon team experiment (Open), and a student portfolio review group (In Progress). Generic descriptions; no real people or commitments implied.

### 8.2 `CollaborationRequest` (`collaborationrequests`)

| Field | Type | Validation / default |
|---|---|---|
| `reference` | String | unique, e.g., `REQ-8F3A2C` (derived from ObjectId, collision retry) |
| `name` | String | required, 2–80, trimmed |
| `email` | String | required, email format, lowercase, ≤ 254 |
| `role` | String | required, 2–80 (e.g., "Student", "Frontend Developer") |
| `collaborationType` | String | required, must exist in Category(kind `collaboration`).slug |
| `projectDescription` | String | required, 30–3,000 |
| `links` | `[String]` | default `[]`, max 5, each valid https URL ≤ 500 chars |
| `status` | String | enum `new`, `reviewing`, `accepted`, `declined`, `archived`, `spam`; default `new`; index |
| `adminNotes` | String | optional, ≤ 4,000, `select: false`, admin-only |
| `ipHash` | String \| null | salted SHA-256; never raw IP |
| `userAgent` | String \| null | ≤ 300 chars |
| `notificationSentAt` | Date \| null | set only when Resend accepted the notification |
| `createdAt`, `updatedAt` | Date | timestamps |

Indexes: `{ reference: 1 }` unique; `{ status: 1, createdAt: -1 }`; `{ createdAt: -1 }`; `{ email: 1, createdAt: -1 }` (for email rate limiting). Not exposed publicly; no `isSample`.

### 8.3 `ContactMessage` (`contactmessages`)

| Field | Type | Validation / default |
|---|---|---|
| `reference` | String | unique, e.g., `MSG-7F3A2C` |
| `name` | String | required, 2–80 |
| `email` | String | required, email, lowercase, ≤ 254 |
| `subject` | String | required, 3–120 |
| `message` | String | required, 20–4,000 |
| `status` | String | enum `new`, `read`, `replied`, `archived`, `spam`; default `new`; index |
| `adminNotes` | String | optional, ≤ 4,000, `select: false` |
| `ipHash` | String \| null | salted SHA-256 |
| `userAgent` | String \| null | ≤ 300 |
| `notificationSentAt` | Date \| null | |
| `createdAt`, `updatedAt` | Date | timestamps |

Indexes: `{ reference: 1 }` unique; `{ status: 1, createdAt: -1 }`; `{ createdAt: -1 }`; `{ email: 1, createdAt: -1 }`.

Retention: submissions remain until admin deletes/archives them; deployment docs recommend periodically purging spam/archived records older than 12 months. No submitter accounts are created.

---

## 9. Media & Internal Collections

### 9.1 `MediaAsset` (`mediaassets`)

| Field | Type | Validation / default | Notes |
|---|---|---|---|
| `kind` | String | enum `image`; default `image` | Future-proof |
| `mimeType` | String | enum `image/webp` | Always re-encoded WebP in v1 |
| `data` | Buffer | required, `select: false`, max processed size 2 MB | Stored binary |
| `size` | Number | required, processed bytes | |
| `width`, `height` | Number | required, positive integers | Post-resize dimensions |
| `alt` | String | optional at upload, required before use in content, ≤ 160 | Admin can edit later |
| `originalName` | String | ≤ 160, sanitized display only | Never used for filesystem paths |
| `sourceMime` | String | original detected MIME (`image/jpeg` etc.) | For audit |
| `uploadedBy` | ObjectId | ref `AdminUser`, required | |
| `createdAt`, `updatedAt` | Date | timestamps | |

Indexes: `{ createdAt: -1 }`; `{ uploadedBy: 1 }`. No TTL. Media library list queries exclude `data` by default. Serving route selects `+data` only after validating the id. Processed image size hard cap protects against BSON 16 MB limit; upload route rejects if processed output exceeds 2 MB.

Reference scanning helper checks these fields for `/api/media/<id>`: `Profile.avatarUrl`, `Profile.resume.url` (PDF not in media in v1, but safe to scan), `SiteSettings.defaultSeo.ogImageUrl`, `SiteSettings.hero` (none), `Project.thumbnail.url`, `Project.gallery[].url`, `Project.architecture.diagram.url`, `Article.coverImage.url`, `Article.seo.ogImageUrl`, `LearningResource.seo.ogImageUrl`, `Experiment.thumbnail.url`, `Experiment.seo.ogImageUrl`, `SiteSettings...`. Any match blocks deletion.

### 9.2 `RateLimit` (`ratelimits`) — internal

| Field | Type | Validation / default |
|---|---|---|
| `key` | String | required, unique (e.g., `contact:ip:<hash>`, `login:ip:<hash>`, `login:acct:<hash>`) |
| `count` | Number | required, default 0 |
| `windowStart` | Date | required |
| `expiresAt` | Date | required; TTL index `expireAfterSeconds: 0` |

Operation: fixed-window atomic upsert — if `windowStart` is older than the window, reset count/window; otherwise increment. `expiresAt = windowStart + window` (+ small grace). If count exceeds limit, reject with `429` + `Retry-After` header. Indexes: `{ key: 1 }` unique; TTL `{ expiresAt: 1 }`.

Limits (initial values, configurable in `config/limits.ts`):

| Scope | Key basis | Limit |
|---|---|---|
| Contact | IP hash | 3 / 10 min |
| Contact | email hash | 5 / day |
| Collaboration request | IP hash | 3 / hour |
| Collaboration request | email hash | 5 / day |
| Search API | IP hash | 60 / min |
| Login | IP + email hash | 5 / 15 min (then account lock 15 min) |
| Login | IP hash | 20 / 15 min |
| Media upload | admin id | 30 / hour |

---

## 10. Seed Plan

### 10.1 Idempotency contract

1. `scripts/seed.ts` (engine in `scripts/seed/run.ts`) connects using server env, runs `createIndexes()` on all models, then upserts in dependency order.
2. Seed documents are inserted with `updateOne({ seedKey }, { $setOnInsert: doc }, { upsert: true })`. Existing documents are **never modified**, even if seed copy later changes. Singletons use `updateOne({ key: "main" }, { $setOnInsert: doc }, { upsert: true })`.
3. If the owner deletes a seeded item, a rerun recreates it. The seed output states this; admins who want to remove samples permanently should delete them and not rerun the seed (there is no `--no-restore-deleted` flag in v1). Targeted seeding is available with `npm run db:seed -- --only=<group>[,<group>]`; unknown group names fail before any write.
4. Categories are also matched by `seedKey`; if the owner renamed a slug, the seed does not recreate the old one because the document with that `seedKey` still exists (same `_id`, different slug).
5. No admin user, sessions, requests, messages, or media assets are seeded. Admin creation is always via CLI.
6. Output summary: `{ inserted, skipped, collections: {...}, durationMs }` plus `groups` and `latestProjectLinked`. Exit code non-zero on failure.
7. Test database seeding reuses the same script against `MONGODB_URI` pointing to a test DB name; guard script refuses to run if `NODE_ENV=production` without explicit `ALLOW_PRODUCTION_SEED=true` (prevents accidental production changes).

### 10.2 Seed order

1. `Category` (all kinds)
2. `Profile`, `SiteSettings` (singletons; SiteSettings.latestProjectId set after projects)
3. `SocialLink`
4. `Skill`, `Experience`, `Education`
5. `Project`
6. `Activity` (links to project/article slugs by path only)
7. `Article`
8. `LearningResource`
9. `Experiment`
10. `CollaborationOpportunity`
11. Update seeded `SiteSettings.latestProjectId` only if still null (set-on-insert-time follow-up never overwrites admin edits).

### 10.3 Content-quality guardrails for seed copy

- No invented awards, client names, revenue, user counts, performance percentages, testimonials, or employment achievements.
- No confidential Akarvi Labs information; Ecomax E-Care CRM gets a sanitized placeholder case study and private links.
- Every illustrative item has `isSample: true`; every unverified fact has `needsReview: true`.
- Stats use `isPlaceholder: true` / `value: null` rather than invented numbers.
- Sample articles speak in general technical/educational terms, not fabricated first-person life events.
- External references in learning content point to stable official documentation (e.g., docs.spring.io, react.dev, nextjs.org, mongodb.com/docs, docker.com docs); links are checked during implementation.

---

## 11. Validation and Integrity Rules (Service Layer)

Beyond field-level schema validation, services enforce:

| Rule | Behavior |
|---|---|
| Unique slug on create/update | Normalize; if taken by another doc, return field error; auto-suffix suggestion in admin UI (client-side hint), server authoritative |
| Slug change on routable content | Push old slug into `previousSlugs` (dedupe, cap 20), remove from previousSlugs if reused as current elsewhere; invalidate old + new caches; permanent redirect |
| Publish readiness | Required fields validated (e.g., project summary/overview/category; article content/excerpt; roadmap steps for roadmap; resources with publish state). Missing requirements return field errors, not silent saves |
| Category existence | Validate `categorySlug` exists for the correct `kind`; block category delete if referenced; slug rename cascades |
| Cross-collection deletes | Delete project → clear `SiteSettings.liveStatus.latestProjectId` if pointing to it; delete article/learning/experiment → remove from any? (no stored related refs; related computed on read) |
| Date ordering | Experience/Education `endDate >= startDate` when both present; current roles have no endDate |
| Media reference delete | Block if asset URL referenced by any content/settings field |
| Submission references | Reference generated from ObjectId suffix with uniqueness retry; no user-supplied reference accepted |
| Search input | Trim, 2–80 chars, escape regex metacharacters, cap results per group |
| Status transitions | `published` sets `publishedAt` if null and clears? (keeps original first-publish date on unpublish/republish unless admin explicitly resets); `draft`/`archived` never returned publicly |
| SEO fallbacks | If SEO fields empty, metadata builders derive from title/summary; sample forces noindex |
| Number clamps | Stats `value ≥ 0`, page sizes fixed server-side, pagination page ≥ 1, order integer 0..9999 |
| Strict updates | Update payloads built field-by-field from parsed data; `$set` only allowed fields; `_id`, `createdAt`, `seedKey`, `createdBy` immutable |

---

## 12. Data Migration & Evolution

- Schema changes ship with a migration script under `scripts/migrations/` only when a breaking field rename/backfill is needed; additive optional fields require no migration.
- `npm run db:indexes` runs `Model.createIndexes()` for all models (safe, non-destructive) before production launch and after index changes.
- Because public reads are DTO-mapped in services, legacy/missing fields default gracefully (e.g., missing `previousSlugs` treated as `[]`).
- JSON export/backup: seed and Atlas backups cover content; an admin "export" feature is out of scope for v1 (Atlas/`mongodump` handles backups).

---

## 13. Implementation Notes (M2 actuals — 2026-12-26)

- **Model registration:** each model lives in its own file under `src/models/` (`admin-user.ts`, `admin-session.ts`, `admin-audit-log.ts`, `profile.ts`, `site-settings.ts`, `category.ts`, `social-link.ts`, `project.ts`, `skill.ts`, `experience.ts`, `education.ts`, `activity.ts`, `article.ts`, `learning-resource.ts`, `experiment.ts`, `collaboration-opportunity.ts`, `collaboration-request.ts`, `contact-message.ts`, `media-asset.ts`, `rate-limit.ts`). `defineModel()` reuses the cached Mongoose model on Next.js hot reload; `src/models/index.ts` exports `ALL_MODELS`. Collections match §1 pluralized lowercase names: `adminusers`, `adminsessions`, `adminauditlogs`, `profiles`, `sitesettings`, `categories`, `sociallinks`, `projects`, `skills`, `experiences`, `educations`, `activities`, `articles`, `learningresources`, `experiments`, `collaborationopportunities`, `collaborationrequests`, `contactmessages`, `mediaassets`, `ratelimits`.
- **Indexes:** 71 declared indexes across the 20 models (`npm run db:indexes` syncs them via `createIndexes()`; seed runs the same sync first). MongoDB adds its implicit `_id` index.
- **Internal collections:** `AdminAuditLog` is append-only with an explicit immutable `createdAt` and no `updatedAt`; `RateLimit` uses `timestamps: false`, no `versionKey`, and a TTL index on `expiresAt` (60 s grace over the window).
- **`sanitizeFilter`:** enabled globally on connect (`sanitizeFilter`, `strictQuery`). Code-constructed field-operator objects (e.g., `_id: { $ne: … }`, `url: { $nin: [...] }`) are wrapped with `mongoose.trusted(...)`; untrusted input is still rejected/parsed through Zod and never spread into filters.
- **Strict updates:** update services parse input with strict Zod schemas and assign explicit `$set` fields; immutable fields (`_id`, `createdAt`, `seedKey`, references, etc.) are not client-writable. `Timestamp`/`passwordHash`/`tokenHash`/`notificationEmail`/`MediaAsset.data` are excluded from normal reads (`select: false`).
- **Service integrity rules (§11) are implemented** in `src/features/*`: unique slugs + `previousSlugs` history (with stale-history cleanup when a slug is reused or a document is created with an old slug), publish readiness, category existence/rename cascade/delete guard, project→SiteSettings cleanup, date ordering, media reference scan + delete block, generated references, search sanitization, page/order clamps. Sequential writes are not transactional on standalone MongoDB; uniqueness and idempotent repair paths cover the main risk. No stored related-content references exist yet beyond the documented `latestProjectId`.
- **Seed actuals:** 96 documents in 13 groups (43 categories, 1 profile, 1 site settings, 2 social links, 18 skills, 1 experience, 1 education, 6 projects, 5 activities, 3 articles, 9 learning resources, 3 experiments, 3 collaboration opportunities). Writes use `updateOne(..., { $setOnInsert }, { upsert: true })`; the seed strips `createdAt` from seed docs so Mongoose timestamps are generated on insert. No seeded admin/session/audit/request/message/media/rate-limit documents. `latestProjectId` links only when still `null` and both `projects` + `settings` groups run. Production guard refuses `NODE_ENV=production` unless `ALLOW_PRODUCTION_SEED=true`.
- **Auth persistence deviations/clarifications:** `AdminSession` stores `tokenHash` (unique), `expiresAt` (TTL index), `lastUsedAt`, `revokedAt`, optional `ipHash`/`userAgent`; `AdminUser` stores `failedLoginAttempts`, `lockedUntil`, `lastLoginAt`, `passwordChangedAt`. `login_failed` audit entries are recorded only for known accounts because `adminUserId` is required; unknown-email attempts remain rate-limited and timing-equalized. Session cookie name is `aditya_admin_session`.
- **Deferred:** admin UI, login/logout HTTP routes, `/api/health`, and multi-document transactions remain for later milestones; see README "Authentication and security core" for the full M2 architecture and known limitations.
