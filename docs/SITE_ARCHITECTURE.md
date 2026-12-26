# ADITYA.DEV — Site & Technical Architecture

- **Status:** Phase 1 approved — implemented and verified through M2 (2026-12-26); awaiting review before M3
- **Version:** 1.2 (2026-12-26)
- **Scope:** Public experience, admin workspace, API surface, data flow, security boundaries, rendering/caching, deployment

---

## 1. Architecture at a Glance

ADITYA.DEV is **one full-stack Next.js 16 application** using the App Router. There is no separate backend service, no custom API server, and no database abstraction layer.

```
Browser
  │
  ├── Public pages (Server Components, cached reads from MongoDB via Mongoose)
  │     └── Client islands: nav, command palette, terminal, filters, forms,
  │         playground, theme toggle, reveal, mobile dock
  │
  ├── Admin pages (dynamic, authenticated server layout + client form islands)
  │     └── Mutations: Server Actions → requireAdmin() → Zod → service → Mongoose
  │
  └── Route Handlers
        ├── Public: POST /api/contact, POST /api/collaborations,
        │           GET /api/search, GET /api/media/[id], GET /api/health
        ├── Admin:  POST /api/admin/auth/login, /logout, /api/admin/media
        └── Lab:    GET /lab/frame (sandboxed preview document, own CSP)
  │
  ▼
MongoDB (Mongoose models) ── optional Resend email notifications
```

### Key decisions

| # | Decision | Rationale |
|---|---|---|
| D1 | **Single Next.js app at repository root.** Remove the empty `backend/` and `frontend/` directories when scaffolding. | The brief's own structure and Next.js server capabilities (Server Components, Server Actions, Route Handlers) make a split frontend/backend redundant complexity. |
| D2 | **MongoDB + Mongoose with feature services.** No repository abstraction or ORM switch layer. | Content is document-shaped and flexible; adding a generic data layer would add cost without a concrete second database. |
| D3 | **Custom DB-backed admin session auth, not Auth.js/NextAuth.** | Only credential login is needed; Auth.js v5 is still beta and v4 targets an older Next.js generation. A small, auditable implementation with Argon2id, hashed session tokens, lockouts, and origin checks avoids a beta dependency and fits the single-admin model. |
| D4 | **Uploaded images live in MongoDB (`MediaAsset`) after `sharp` re-encoding.** | Works on serverless/read-only filesystems without adding a cloud storage vendor or credentials. Images are processed to WebP before storage, capped in size, and served immutable. Migration to object storage later is isolated behind the media service. |
| D5 | **Public reads are cached with tags; admin mutations invalidate by tag/path.** | Keeps pages fast while ensuring edits appear immediately after save/publish. Caching primitives are isolated behind `lib/cache` so Next.js API changes stay contained. |
| D6 | **Code Playground runs in an opaque-origin iframe loaded from `/lab/frame` with its own restrictive CSP.** | User code never executes in the main app, has no cookie/DOM access, no network, no top navigation, and no forms. Validated with tests in Phase 6. |
| D7 | **Admin CRUD uses Server Actions; public submissions use JSON Route Handlers.** | Server Actions fit authenticated form mutations; Route Handlers fit public JSON forms, uploads, auth, media, and search. |
| D8 | **Markdown is the long-form content format, rendered without raw HTML.** | Predictable, portable, safe, and maintainable. No WYSIWYG editor dependency. |
| D9 | **Sample content is first-class data (`isSample`, `needsReview`), not hidden magic.** | Honesty is enforced in UI, SEO, and admin health checks. |
| D10 | **CSP strategy is split: nonce-based on dynamic `/admin`, static-friendly on public pages, custom on `/lab/frame`.** | Strict admin protection without forcing every public page into per-request dynamic rendering. Documented residual trade-off below. |

---

## 2. Sitemap

### 2.1 Public

```
/                                 Home — digital workspace
├── /about                        Editorial profile, journey, education, beliefs, résumé
├── /projects                     Project Explorer (search, filters, sort, grid/list)
│   └── /projects/[slug]          Project case study
├── /lab                          Developer Lab
│   ├── ?tool=terminal            (default: terminal)
│   ├── ?tool=stack
│   ├── ?tool=playground
│   ├── ?tool=experiments
│   └── /lab/experiments/[slug]   Experiment detail + interactive demo (when registered)
├── /learning                     Learning Hub
│   └── /learning/[slug]          Resource / roadmap detail
├── /journal                      Developer Log
│   └── /journal/[slug]           Article
├── /collaborate                  Opportunities + collaboration request form
└── /contact                      Contact channels + message form
```

Global overlay (not a route): Command Palette (`Ctrl/Cmd + K`), mobile menu sheet.

System routes: `/sitemap.xml`, `/robots.txt`, `/manifest.webmanifest`, `/icon`, 404 page, error boundaries, Open Graph image routes.

Optional later (not in v1 scope): `/journal/feed.xml`, `/uses`, `/now`.

### 2.2 Admin

```
/admin/login                      Login (unauthenticated only)
/admin                            Overview + content health
/admin/profile                    Profile, about sections, résumé, contact email
/admin/projects                   List
/admin/projects/new               Create
/admin/projects/[id]              Edit
/admin/skills                     List + inline create/edit drawer or dedicated pages
/admin/experience                 List + create/edit
/admin/education                  List + create/edit
/admin/activities                 List + create/edit
/admin/learning                   List
/admin/learning/new               Create
/admin/learning/[id]              Edit
/admin/articles                   List
/admin/articles/new               Create
/admin/articles/[id]              Edit
/admin/experiments                List
/admin/experiments/new            Create
/admin/experiments/[id]           Edit
/admin/collaborations             Requests list (status, search, detail)
/admin/collaborations/[id]        Request detail + notes + status
/admin/opportunities              Opportunities list + create/edit
/admin/messages                   Contact submissions list
/admin/messages/[id]              Message detail + notes + status
/admin/social-links               Social links (order, visibility, URLs)
/admin/taxonomy                   Categories & Tags manager (?tab=categories|tags)
/admin/media                      Media library (upload, alt text, usage, delete unused)
/admin/settings                   Site settings (hero, availability, stats, focus, CTAs, SEO)
/admin/account                    Password change, revoke sessions, logout
/admin/preview/projects/[id]      Authenticated full-page draft preview (P1)
/admin/preview/articles/[id]      Authenticated full-page draft preview (P1)
/admin/preview/learning/[id]      Authenticated full-page draft preview (P1)
```

Navigation grouping in the admin sidebar:

- **Overview**
- **Content:** Profile, Projects, Skills, Experience, Education, Activities, Learning Resources, Articles, Experiments, Media
- **Community:** Collaboration Requests, Opportunities, Contact Messages
- **Site:** Social Links, Categories & Tags, Website Settings

Sidebar shows badge counts for new collaboration requests and unread contact messages.

---

## 3. Route Map & Rendering Strategy

| Route | Type | Auth | Data source / behavior | Rendering & cache |
|---|---|---|---|---|
| `/` | Public page | — | `getHomeData()` aggregates settings, profile, featured projects, focus, activity, latest project; parallel queries | Cached with tags; revalidate window fallback |
| `/about` | Public page | — | Profile, visible experience, education | Cached |
| `/projects` | Public page | — | Server-filtered list from `searchParams` (`q`, `category`, `tech`, `sort`, `view`, `page`); GET form fallback | Cached data, dynamic per request for search params |
| `/projects/[slug]` | Public page | — | `getProjectBySlug`; handles `previousSlugs` with `permanentRedirect`; `generateStaticParams` for published slugs; `dynamicParams = true` | `generateMetadata`; cached per slug; sample → noindex |
| `/lab` | Public page | — | Settings + skills + experiment summaries; active tool from `?tool=` (validated enum) | Cached content; dynamic for `searchParams` |
| `/lab/frame` | Frame document | — | Minimal HTML shell for playground; receives code via `postMessage`; excluded from global CSP, uses frame-specific CSP | No cache (`no-store`) |
| `/lab/experiments/[slug]` | Public page | — | Experiment + registered demo component | Cached; sample → noindex |
| `/learning` | Public page | — | Filtered/sorted resources (`q`, `category`, `difficulty`, `kind`, `sort`, `page`) | Cached data; dynamic for search params |
| `/learning/[slug]` | Public page | — | Resource detail, roadmap steps, references, related | Cached; TOC computed on render/save |
| `/journal` | Public page | — | Featured + filtered list (`q`, `category`, `page`) | Cached data; dynamic for search params |
| `/journal/[slug]` | Public page | — | Article detail, TOC, related, share URLs | Cached; sample → noindex |
| `/collaborate` | Public page | — | Categories, published opportunities, form | Cached content; form is client island |
| `/contact` | Public page | — | Profile email, social links, availability, form | Cached content; form is client island |
| `/sitemap.xml` | Metadata route | — | Published, non-sample, indexable URLs | Revalidate hourly |
| `/robots.txt` | Metadata route | — | Rules based on `ALLOW_INDEXING` | Cached |
| `/manifest.webmanifest` | Metadata route | — | Name, icons, colors | Static |
| `/opengraph-image` + detail OG routes | Image routes | — | `next/og` branded cards | Cached per params |

### `searchParams` contracts

All filter params are validated with Zod, clamped, and normalized. Unknown values fall back to defaults; page numbers are positive integers with a max page size.

| Page | Params |
|---|---|
| `/projects` | `q` (≤100 chars), `category` (known category slug or `all`), `tech` (known tech name/slug or `all`), `sort` (`featured\|newest\|az\|updated`), `view` (`grid\|list`), `page` |
| `/learning` | `q`, `category`, `difficulty` (`all\|beginner\|intermediate\|advanced`), `kind` (resource kind or `all`), `sort` (`featured\|newest\|az`), `page` |
| `/journal` | `q`, `category`, `page` |
| `/lab` | `tool` (`terminal\|stack\|playground\|experiments`) |
| `/collaborate` | `status` (`all\|open\|in-progress\|completed`) for opportunity filter; `type` preselect for form |

URL state is shareable and back-button friendly. Search input is debounced (300 ms) and updates the URL; filter controls send immediate updates. `view` also persists to `localStorage`.

### API route table

| Method & path | Auth | Rate limit | Purpose |
|---|---|---|---|
| `POST /api/contact` | Public | 3 / 10 min per IP; 5 / day per email | Validate, spam-check, persist `ContactMessage`, optional email notification; returns `{ ok, data: { id, reference } }` |
| `POST /api/collaborations` | Public | 3 / hour per IP; 5 / day per email | Validate, spam-check, persist `CollaborationRequest`, optional email; returns reference |
| `GET /api/search?q=` | Public | 60 / min per IP | Command palette grouped search across published projects, learning, journal, experiments; max 5 per group, query 2–80 chars |
| `GET /api/media/[id]` | Public | — | Stream WebP from `MediaAsset` with immutable cache headers and ETag; 404 for invalid/deleted IDs |
| `GET /api/health` | Public | — | Minimal liveness/readiness JSON; pings MongoDB, no version/topology details; 200 or 503 |
| `POST /api/admin/auth/login` | Public (same-origin only) | 5 failures / 15 min per IP+email; 20 / 15 min per IP; account lockout 15 min | Verify credentials, create session, set cookie, audit log |
| `POST /api/admin/auth/logout` | Admin session | — | Revoke current session, clear cookie, audit log |
| `POST /api/admin/media` | Admin session + origin check | 30 uploads / hour per admin | Multipart upload; validate/process/store image; returns media DTO |
| Admin content CRUD | Admin session | — | **Server Actions** in feature modules, not REST endpoints |

Admin Server Actions and admin route handlers always call `requireAdmin()` / `getCurrentAdmin()` themselves. The proxy is never the only gate.

---

## 4. Repository Structure

```
.
├── docs/
│   ├── PRODUCT_REQUIREMENTS.md
│   ├── DESIGN_SYSTEM.md
│   ├── SITE_ARCHITECTURE.md
│   ├── DATABASE_SCHEMA.md
│   ├── USER_FLOWS.md
│   └── IMPLEMENTATION_PLAN.md
├── public/
│   ├── images/
│   │   ├── projects/            # Custom blueprint placeholder mockups (WebP)
│   │   ├── experiments/
│   │   └── og/                  # Default OG image, fallback art
│   ├── icons/                   # PWA icons, favicon fallbacks
│   └── resume/                  # Owner-supplied PDF(s); optional local résumé hosting
├── scripts/
│   ├── seed.ts                  # Idempotent content seed
│   ├── create-admin.ts          # Interactive initial admin setup
│   ├── reset-admin-password.ts  # Local recovery/rotation
│   ├── sync-indexes.ts          # Ensure model indexes before launch
│   └── generate-placeholders.ts # Generates placeholder mockup WebPs from coded SVG art (dev tool)
├── src/
│   ├── app/
│   │   ├── (portfolio)/
│   │   │   ├── layout.tsx       # Skip link, nav, footer, palette provider, cursor aura
│   │   │   ├── template.tsx     # Route transition
│   │   │   ├── page.tsx
│   │   │   ├── about/page.tsx
│   │   │   ├── projects/page.tsx
│   │   │   ├── projects/[slug]/page.tsx
│   │   │   ├── lab/page.tsx
│   │   │   ├── lab/experiments/[slug]/page.tsx
│   │   │   ├── learning/page.tsx
│   │   │   ├── learning/[slug]/page.tsx
│   │   │   ├── journal/page.tsx
│   │   │   ├── journal/[slug]/page.tsx
│   │   │   ├── collaborate/page.tsx
│   │   │   ├── contact/page.tsx
│   │   │   ├── loading.tsx
│   │   │   ├── error.tsx
│   │   │   └── not-found.tsx
│   │   ├── admin/
│   │   │   ├── login/page.tsx
│   │   │   └── (dashboard)/
│   │   │       ├── layout.tsx   # requireAdmin() + AdminShell
│   │   │       ├── page.tsx     # Overview
│   │   │       ├── profile/page.tsx
│   │   │       ├── projects/...
│   │   │       ├── skills/page.tsx
│   │   │       ├── experience/...
│   │   │       ├── education/...
│   │   │       ├── activities/...
│   │   │       ├── learning/...
│   │   │       ├── articles/...
│   │   │       ├── experiments/...
│   │   │       ├── collaborations/...
│   │   │       ├── opportunities/...
│   │   │       ├── messages/...
│   │   │       ├── social-links/page.tsx
│   │   │       ├── taxonomy/page.tsx
│   │   │       ├── media/page.tsx
│   │   │       ├── settings/page.tsx
│   │   │       ├── account/page.tsx
│   │   │       ├── preview/...
│   │   │       └── loading.tsx + error.tsx
│   │   ├── api/
│   │   │   ├── contact/route.ts
│   │   │   ├── collaborations/route.ts
│   │   │   ├── search/route.ts
│   │   │   ├── media/[id]/route.ts
│   │   │   ├── health/route.ts
│   │   │   └── admin/
│   │   │       ├── auth/login/route.ts
│   │   │       ├── auth/logout/route.ts
│   │   │       └── media/route.ts
│   │   ├── lab/frame/route.ts   # Playground iframe document (own CSP, no-store)
│   │   ├── opengraph-image.tsx
│   │   ├── icon.tsx
│   │   ├── manifest.ts
│   │   ├── robots.ts
│   │   ├── sitemap.ts
│   │   ├── layout.tsx           # html, fonts, ThemeProvider, Toaster
│   │   ├── globals.css
│   │   ├── not-found.tsx
│   │   ├── error.tsx
│   │   └── global-error.tsx
│   ├── components/
│   │   ├── ui/                  # Button, Badge, Panel, Input, Select, Textarea, Dialog, Sheet,
│   │   │                        # Tabs, Skeleton, EmptyState, Notice, Kbd, Breadcrumb, Logo, Toast helpers
│   │   ├── layout/              # DesktopNav, MobileTopBar, MobileDock, MobileMenuSheet, Footer,
│   │   │                        # CommandPaletteProvider/CommandPalette, ThemeToggle, AvailabilityPill,
│   │   │                        # PageProgress, CursorAura, SkipLink
│   │   ├── portfolio/           # Hero, HeroVisual, Terminal, StatusWidget, StatsStrip, FeaturedProjects,
│   │   │                        # ProjectShowcaseCard, FocusAreas, ActivityTimeline, CollaborationCta,
│   │   │                        # SectionHeading, Reveal, AccentText, ProfilePlate
│   │   ├── projects/            # ProjectCard, ProjectToolbar, ProjectFiltersSheet, ProjectGrid,
│   │   │                        # ProjectListView, ProjectDetailView, ProjectGallery, ArchitectureBlock,
│   │   │                        # ProjectsResultsTransition, SmartImage, PlaceholderBadge
│   │   ├── lab/                 # TerminalPanel, TerminalSession, StackExplorer, Playground,
│   │   │                        # PlaygroundEditors (dynamic CodeMirror), PreviewFrame, ConsolePanel,
│   │   │                        # ExperimentGallery, ExperimentCard, ExperimentDemo, demo registry
│   │   ├── learning/            # ResourceCard, LearningToolbar, ResourceDetailView, RoadmapSteps, ReferencesList
│   │   ├── journal/             # ArticleCard, ArticleRow, JournalToolbar, ArticleDetailView, TableOfContents,
│   │   │                        # ShareActions, ReadingProgress, RelatedPosts
│   │   ├── collaboration/       # OpportunityCard, OpportunityFilters, CollaborationForm
│   │   ├── contact/             # ContactChannels, ContactForm
│   │   ├── admin/               # AdminShell, Sidebar, Topbar, PageHeader, DataTable, MetricCard, HealthChecklist,
│   │   │                        # FormShell, MarkdownEditor, ImageUploader, RepeatableFields, TagInput, SeoFields,
│   │   │                        # PublishPanel, ConfirmDialog, AdminFilters, EmptyAdminState, StatusBadge
│   │   └── shared/              # MarkdownRenderer, Prose, JsonLd, CopyButton, SmartLink, ErrorState
│   ├── features/
│   │   ├── auth/                # schema, password, session, service, requireAdmin, actions
│   │   ├── profile/             # schema, service, queries, actions, types
│   │   ├── settings/            # site settings + home data schema/service/actions
│   │   ├── taxonomy/            # categories + tags schema/service/actions
│   │   ├── projects/
│   │   ├── skills/
│   │   ├── experience/
│   │   ├── education/
│   │   ├── activities/
│   │   ├── articles/
│   │   ├── learning/
│   │   ├── experiments/
│   │   ├── collaboration/       # opportunities + requests
│   │   ├── contact/
│   │   ├── search/
│   │   └── media/
│   ├── lib/
│   │   ├── db/                  # connectDB (global cached), index sync helper
│   │   ├── cache/               # cachedPublic(), invalidateTags(), cache tag constants
│   │   ├── security/            # origin check, request metadata, honeypot, optional Turnstile verify
│   │   ├── rate-limit/          # MongoDB fixed-window limiter
│   │   ├── markdown/            # render helpers, TOC extraction, reading time, plain-text excerpt
│   │   ├── seo/                 # metadata builders, JSON-LD builders, sitemap helpers
│   │   ├── notifications/       # Resend email sender (optional)
│   │   ├── media/               # sharp processing, validation, magic-byte helpers
│   │   ├── env.ts               # Zod-validated server/client env access
│   │   ├── errors.ts            # typed errors, ActionResult helpers
│   │   ├── constants.ts
│   │   └── utils.ts             # cn(), formatters, slug helpers, safe URL helpers
│   ├── hooks/                   # useMediaQuery, useDebouncedValue, useKeyboardShortcut, useMounted, useLocalStorage
│   ├── models/                  # Mongoose models: AdminUser, AdminSession, Profile, SiteSettings, ...
│   ├── config/                  # navigation, route maps, demo registry keys, static limits, seed defaults
│   ├── types/                   # shared DTO/action/global types
│   └── proxy.ts                 # Optimistic admin cookie gate, CSP headers/nonce for /admin
├── tests/
│   ├── unit/
│   ├── integration/
│   └── e2e/
├── docker-compose.yml           # Local MongoDB (and optional test DB init)
├── next.config.ts
├── package.json
├── tsconfig.json
├── eslint.config.mjs
├── vitest.config.ts
├── playwright.config.ts
├── .env.example
└── README.md
```

The empty `backend/` and `frontend/` directories are **not used** in this structure and will be removed on approval.

### 4.1 Feature module contract

Every domain feature (e.g., `features/projects`) follows the same shape:

```
features/projects/
├── project.schema.ts     # Zod schemas for admin input + public filter params
├── project.service.ts    # "server-only": DB reads/writes, uniqueness, slug history, publish logic
├── project.queries.ts    # "server-only": cached public reads (getProjects, getProjectBySlug, ...)
├── project.actions.ts    # "use server": admin CRUD actions; requireAdmin() first; Zod; revalidate
└── project.types.ts      # DTOs and view models (plain, serializable)
```

Rules:

- **Components never import Mongoose models.** Pages call feature queries/services; actions call services.
- Services never read cookies/headers or `FormData`; they accept validated inputs and context objects (`{ adminId }`).
- Queries are wrapped in `cachedPublic(keyParts, tags, fn)`; services performing mutations are not cached.
- All mutations return a discriminated `ActionResult<T>` and revalidate the exact tags/paths owned by that feature.
- `"server-only"` is imported at the top of DB, service, cache, and auth modules to prevent accidental client bundling.
- No `any` in public contracts; DTO dates are ISO strings; ObjectIds are strings.
- Model files live in `src/models/` to avoid circular imports and to make the data model easy to audit; they contain schema + indexes + model registration only.

---

## 5. Rendering, Caching, and Data Flow

### 5.1 Public read path

```
Page (Server Component)
  → feature query: getPublishedProjects(filters)         [server-only]
      → cachedPublic(["projects", filters], ["projects"], …)
          → project.service → Project.find(...) .lean()
          → map to ProjectSummary DTO
  → page composes server-rendered sections + small client islands with serialized props
```

- Next.js 16 `params` and `searchParams` are async and awaited everywhere.
- Home queries run in parallel with `Promise.all` after a single DB connection.
- Lean queries with explicit projections; list pages never fetch full Markdown/content fields.
- Client islands receive only the fields they need (e.g., project filter cards do not receive architecture Markdown).
- A single MongoDB connection is cached on `globalThis` across hot reloads and serverless invocations with sensible `maxPoolSize`, `serverSelectionTimeoutMS`, and buffering disabled so failures surface quickly.

### 5.2 Caching and invalidation

`src/lib/cache` exposes:

- `cachedPublic(keyParts, tags, fn, options?)` — wraps serializable public reads with tag-based caching and a safety revalidate window (e.g., 5–10 minutes).
- `invalidateContent(tags, paths?)` — called only from admin mutations/taxonomy changes; triggers Next.js tag/path revalidation after writes.
- Tag vocabulary: `settings`, `profile`, `projects`, `project:<slug>`, `skills`, `experience`, `education`, `activities`, `learning`, `resource:<slug>`, `articles`, `article:<slug>`, `experiments`, `experiment:<slug>`, `opportunities`, `taxonomy`, `social-links`.

Mutation examples:

| Action | Invalidates |
|---|---|
| Save/publish/unpublish/delete project | `projects`, `project:<newSlug>`, `project:<oldSlug>`, `/`, `/projects`, `/projects/[slug]`, sitemap |
| Edit hero/settings | `settings`, `/` (and all pages using availability in nav/footer via layout tags) |
| Edit skill | `skills` (Lab stack + terminal data) |
| Publish article | `articles`, `article:<slug>`, `/journal`, sitemap, home if activity is created |
| Manage taxonomy | `taxonomy` + affected domain tags |
| Upload media | no public content cache; media response is cached immutable by URL |

Exact Next 16.5 cache APIs (`use cache`/`cacheLife`/`cacheTag` vs `unstable_cache`) will be verified against installed docs in Phase 2 and isolated in `lib/cache`; if a cache-components flag introduces conflicts with `next build`, the fallback is route-segment `revalidate` + `revalidatePath` in the same wrapper. No page component will call cache APIs directly.

> **M1/M2 implementation note:** `cacheComponents: true` and `partialPrefetching: true` are enabled in `next.config.ts` and the production build succeeds with them (all current routes static). `src/lib/cache` now implements `cachedPublic(key, tags, loader)` on Next 16's `unstable_cache` with `revalidateTag(tag, "max")` invalidation, tag constants per content type, and a JSON-serializable result contract (lean DTOs only). Under Vitest (`NODE_ENV=test`/`VITEST`) caching and invalidation are bypassed so tests read live data. Pages must keep reading through these wrappers only; no component calls cache APIs directly.

### 5.3 Dynamic and static behavior

- Public list/detail routes with no search params can be statically generated/prerendered at build with cached data; list pages that read `searchParams` render dynamically per request while reusing cached data queries.
- `generateStaticParams` supplies published slugs for detail routes; `dynamicParams = true` allows new content after deploy; new slugs revalidate on publish.
- Admin routes are always dynamic (`connection()`/`noStore()` semantics), authenticated, and never cached.
- Search, forms, media, health, and `/lab/frame` are dynamic/no-store as appropriate.
- **Build prerequisite:** MongoDB must be reachable during `npm run build` for prerendering content pages. Deployment docs require `MONGODB_URI` at build time (Atlas network access configured) or use a build-time read-only DB user. If DB is unreachable, build fails loudly instead of shipping empty pages. Local build verification uses Docker MongoDB.

### 5.4 Admin mutation path

```
Client form (RHF + Zod resolver)
  → Server Action (useActionState)
      → requireAdmin()                         ← authoritative session check
      → rate limit (where relevant, e.g. uploads)
      → parse FormData/JSON with Zod           ← server validation
      → slug uniqueness / taxonomy existence checks
      → service mutation in MongoDB
      → audit log entry
      → revalidate tags/paths
      → return ActionResult<{ id, slug? }>
  → toast + router.refresh()/redirect + optimistic pending states
```

Public write path:

```
Client form (RHF + Zod resolver)
  → fetch POST /api/... (JSON, same-origin)
      → server Zod validation (authoritative)
      → spam checks: honeypot empty, elapsed time ≥ 3s, link count, content length, optional Turnstile
      → rate limiter (Mongo)
      → persist record with ipHash + userAgent
      → optional Resend notification (failures logged, never block success)
      → 201 { ok: true, data: { reference } }
  → inline success state with reference + reset
```

---

## 6. Authentication, Authorization, and Security Architecture

### 6.1 Admin authentication lifecycle

1. **Bootstrap:** `npm run admin:create` prompts for name/email + hidden masked password + confirmation (12–128 chars, 3 of 4 character classes, must not contain the account email), hashes with Argon2id, creates `AdminUser` with role `owner`, and writes a `create` audit entry. No seeded/default admin exists. `npm run admin:reset-password` rotates the hash, clears lockout counters, revokes all sessions, and audits `password_change`. Both scripts are implemented and tested; `--email`/`--name` flags are optional, passwords are never accepted as flags.
2. **Login:** `POST /api/admin/auth/login` validates same-origin, rate limits, checks `isActive`/lockout, verifies Argon2id hash in a constant-time flow. Failures increment counters and trigger temporary lockout; responses use a generic "Invalid email or password."
3. **Session issuance:** 32 random bytes (`base64url`) token → cookie; SHA-256 hash stored in `AdminSession` with `expiresAt` (12 h absolute), `lastUsedAt`, `ipHash`, `userAgent`. Cookie: `aditya_admin_session`, `HttpOnly`, `SameSite=Lax`, `Secure` in production, `Path=/`, explicit `Max-Age`.
4. **Authoritative checks:** `requireAdmin()` loads session by token hash, rejects if expired/revoked, idle > 4 h, or admin inactive, throttles `lastUsedAt` updates (≥5 min), and returns admin DTO. Called in `(dashboard)/layout.tsx` and at the top of every admin Server Action and admin Route Handler.
5. **Logout:** revokes session (`revokedAt`) and expires cookie. Changing password revokes all other sessions.
6. **Password storage:** Argon2id via `@node-rs/argon2` (`m=19456` KiB, `t=2`, `p=1`, 32-byte output in `features/auth/password.ts`), `passwordHash` selected out by default. Unknown emails still run a dummy Argon2id verification to keep timing similar. Session tokens are 32 random bytes base64url (43 chars), stored only as SHA-256 hex.
7. **Implementation status (M2):** all auth primitives and service functions (`createAdminAccount`, `resetAdminPassword`, `loginAdmin`, `logoutAdmin`, `createSession`, `validateSessionToken`, `revokeSessionByToken`, `revokeAllSessionsForAdmin`, `getCurrentAdmin`, `getCurrentSession`, `requireAdmin`, `requireAdminSession`, cookie helpers, audit helper) are implemented and exercised by integration tests. The HTTP login/logout handlers and admin UI that call them arrive with the admin surfaces in M7/M8; no public signup or seeded credentials exist.

### 6.2 Proxy (`src/proxy.ts`)

- Implemented in `src/proxy.ts` for `/admin`, `/admin/:path*`, `/api/admin`, `/api/admin/:path*` (allowing `/admin/login` and `/api/admin/auth/login` through).
- Performs only **optimistic** checks: missing cookie → redirect page requests to `/admin/login?next=…`; return `401` JSON for admin API requests.
- Also attaches baseline security headers, `Cache-Control: no-store`, and a per-request nonce/CSP (`ADMIN_NONCE_HEADER`) for requests that pass the cookie check; without a cookie, admin pages redirect and admin APIs get `401 {"ok":false,"error":"Authentication required."}`.
- Never imports Mongoose, session services, or Node-only DB code. It does not replace server-side authorization inside layouts/actions/handlers.

### 6.3 CSRF and origin validation

- **Server Actions:** Next.js built-in Origin/Host check; `serverActions.allowedOrigins` configured if a custom domain/proxy requires it.
- **Mutating admin route handlers** (`logout`, `media`): `assertSameOrigin(request)` requires an `Origin` header matching `NEXT_PUBLIC_SITE_URL` or the request's own origin; missing/mismatched origin → `403`.
- **Login handler:** same-origin enforced similarly (browsers send `Origin` on same-origin POST fetch).
- **Public form handlers:** accept requests without `Origin` (non-browser clients) but rely on rate limiting and spam controls; CORS is not enabled, so browsers cannot read cross-origin responses or send credentialed requests.
- Session cookie `SameSite=Lax` prevents cross-site POST inclusion.

### 6.4 Input validation and injection prevention

- Zod schemas double as TypeScript types (`z.infer`); server always re-validates.
- Services accept explicit typed objects and map fields one-by-one. Request bodies/query objects are never spread into Mongoose filters/updates. `$`-keys are rejected by strict Zod objects; `mongoose.set('sanitizeFilter', true)` adds defense in depth.
- Search strings are escaped before `RegExp` construction and length-capped; text queries use indexed fields.
- All IDs validated as 24-hex ObjectIds before lookup.
- URL fields use a shared `safeUrlSchema` (only `https:`, optional `http:` in dev, `mailto:` for email links); `javascript:`, `data:`, and protocol-relative URLs rejected.
- Slug params are `[a-z0-9-]` validated before DB lookup.
- File uploads never trust filename/extension/MIME alone: magic bytes → sharp decode → re-encode WebP → dimension cap → store new buffer. Original filenames are stored only as display metadata.

### 6.5 XSS and content safety

- React escapes all dynamic text by default.
- Markdown renderer (`react-markdown` + `remark-gfm`) **without** `rehype-raw` or `dangerouslySetInnerHTML`; raw HTML in content is rendered as text or omitted, never executed.
- Links inside Markdown get `rel="noopener noreferrer"` for external targets; `javascript:` URLs are blocked by the renderer's URL transform plus our URL sanitizer.
- JSON-LD is serialized with `<`, `>`, `&`, and line separators escaped (`\u003c` etc.).
- User-submitted form content is never rendered on public pages; admin views it as escaped text (with newlines preserved), not HTML.
- Heading IDs for TOC are generated deterministically by our own slugger and deduplicated.

### 6.6 Rate limiting and abuse controls

- `RateLimit` Mongo collection: `{ key, count, windowStart, expiresAt }` with unique `key` and TTL index on `expiresAt`. Atomic `findOneAndUpdate` with `$inc` + upsert; reset when the window expired. Works across serverless instances.
- Keys hash IP (`sha256(ip + IP_HASH_SECRET)`) + route + optional email hash. Raw IPs are not stored for public submissions (only salted hash).
- Login lockout counters live on `AdminUser` (`failedLoginAttempts`, `lockedUntil`) in addition to IP limiting.
- Client IP extraction trusts `x-forwarded-for` only when `TRUST_PROXY_HEADERS=true` (set in production platform config); otherwise uses `x-real-ip`/fallback `"local"`. `RATE_LIMIT_BYPASS=true` is honored only outside production for local development/tests.
- Cloudflare Turnstile is optional: if `TURNSTILE_SECRET_KEY` and `NEXT_PUBLIC_TURNSTILE_SITE_KEY` are set, public forms render the widget and the server verifies the token with Turnstile's API before accepting. Without keys, honeypot + time trap + rate limits remain.

### 6.7 HTTP security headers

Configured in `next.config.ts` and/or `proxy.ts`:

- `Strict-Transport-Security` (production only, after HTTPS verified)
- `X-Content-Type-Options: nosniff`
- `Referrer-Policy: strict-origin-when-cross-origin`
- `X-Frame-Options: DENY` (legacy) + CSP `frame-ancestors 'none'` on normal pages (frame route allows self)
- `Permissions-Policy: camera=(), microphone=(), geolocation=(), payment=(), usb=()`
- `Cross-Origin-Opener-Policy: same-origin`
- `Cross-Origin-Resource-Policy: same-origin` (media is same-origin)
- `Content-Security-Policy`:
  - **Public pages (static-friendly):** `default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob: https:; font-src 'self' data:; connect-src 'self'; frame-src 'self' blob:; media-src 'self' blob:; object-src 'none'; base-uri 'self'; form-action 'self'; frame-ancestors 'none'; upgrade-insecure-requests` (report-only rollout, then enforce; no `unsafe-eval` in production). `'unsafe-inline'` for scripts is required by Next's inline RSC bootstrap on statically rendered pages; residual risk is mitigated by no raw HTML, escaped JSON-LD, and zero user-controlled script sinks.
  - **Admin pages (dynamic):** per-request nonce generated in `proxy.ts`, `script-src 'self' 'nonce-<random>' 'strict-dynamic'`, no `unsafe-inline` for scripts; stricter `connect-src 'self'`; `frame-ancestors 'none'`.
  - **`/lab/frame` (excluded from global CSP headers):** `default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; img-src data: blob:; media-src data: blob:; font-src data:; connect-src 'none'; form-action 'none'; base-uri 'none'; frame-ancestors 'self'; sandbox allow-scripts` plus `X-Content-Type-Options: nosniff`, `Cache-Control: no-store`, `Referrer-Policy: no-referrer`. The iframe additionally sets `sandbox="allow-scripts"` and `referrerpolicy="no-referrer"`.
- CSP is first deployed report-only in staging, checked for violations, then enforced. Deviations are documented rather than hidden.

### 6.8 Other protections

- Admin pages and APIs send `Cache-Control: no-store`; session responses never contain password hashes or token internals.
- Database credentials and Resend/Turnstile secrets are server-only; env validation prevents accidental `NEXT_PUBLIC_` exposure.
- Error responses never echo stack traces; server logs include request ID/context.
- Dependency audit (`npm audit`) and lockfile committed. No packages that run arbitrary code from content.
- Media deletion checks references across Profile, Project, Article, Experiment, Settings before removing; media IDs are validated ObjectIds.
- Admin audit log records login/logout, create/update/delete/publish/unpublish/upload, actor, resource, timestamp; no password or token values.

---

## 7. Developer Lab Architecture

### 7.1 Page composition

- `/lab` is a Server Component reading validated `searchParams.tool` (default `terminal`).
- Tool switcher links update `?tool=` via `Link`/router with scroll preservation. Each tool is a client island; only the active tool is mounted.
- `Playground` is dynamically imported (`next/dynamic`, `ssr: false`) so CodeMirror and its language packs stay out of the initial Lab/Home bundles.
- Terminal data comes from a single `getTerminalData()` query (profile, skills by category, published project summaries, public contact/social links). Data is safe for public consumption.
- Stack Explorer data comes from published visible skills grouped by category.
- Experiments: published summaries for the gallery; detail route loads the experiment and resolves `demoKey` through a **static registry** in `components/lab/experiments/registry.ts`:

```ts
export const experimentRegistry = {
  "easing-lab": dynamic(() => import("./demos/EasingLab")),
  "contrast-check": dynamic(() => import("./demos/ContrastCheck")),
  "grid-composer": dynamic(() => import("./demos/GridComposer")),
} satisfies Record<string, ComponentType>;
```

Admin selects `demoKey` from the keys of this registry (or leaves it empty). Database content can never name an arbitrary module or execute server code.

### 7.2 Terminal engine

- Pure client-side command parser (`parseCommand`) shared with tests: lowercases command, trims, handles unknown commands, ignores empty input, supports basic `projects [category]`? Keep v1 commands: `help`, `whoami`, `about`, `skills`, `stack`, `projects`, `contact`, `clear`, `focus`, `social` (documented in `help`).
- Command handlers return structured output blocks (text lines, list items, links) rendered as React elements — never `dangerouslySetInnerHTML`.
- History persisted in component state (not localStorage in v1); Up/Down navigates; Tab does not hijack browser behavior; output region `role="log"` + `aria-live="polite"`; input has visible prompt and label.
- Boot/typing animation runs at most once, lasts ≤1.2 s, is purely visual, and is skipped entirely for reduced motion. Output can be generated immediately; no commands are "locked" behind animation.
- No command performs network requests. `contact` shows only public contact info/links.

### 7.3 Code Playground sandbox

```
Parent (Playground.tsx)                           Frame (/lab/frame)
─────────────────────────                         ────────────────────────
<iframe sandbox="allow-scripts"                    HTML shell + injected runtime
        src="/lab/frame"                            listens for { type:"run", html, css, js }
        referrerPolicy="no-referrer">               replaces preview DOM/styles,
  onLoad → postMessage(run, code, runId)            shadows console.* and window.onerror,
  onMessage ← { type:"console"|"error"|"ready",   posts messages back with runId,
                 runId, level, args }               parent validates event.source + runId
                                                    (sandbox → opaque origin; no cookies/DOM)
```

- `srcDoc` is **not** used; the frame is a separate document response with its own CSP, avoiding inheritance of the parent's scripts policy and keeping user code isolated.
- Each Run gets a new `runId` and remounts/reloads the frame to guarantee clean state and terminate runaway loops (replacing the iframe cancels its execution). The console is cleared per run.
- User code may create DOM, style, and run JS with `allow-scripts`; it cannot read cookies/localStorage of the app, access parent DOM, navigate top, open popups, submit forms, fetch/XHR/WebSocket, or load remote images/fonts (CSP blocks).
- Console arguments are serialized to strings inside the frame before posting; parent renders them as text (never HTML).
- Local draft autosave uses `localStorage` under key `aditya:playground:v1` in the parent; "Reset" restores the starter files and clears the draft.
- Starter sample: a small animated card using HTML/CSS/JS, with a console.log to demonstrate the console panel.

### 7.4 Command palette and search

- `CommandPaletteProvider` is a client provider in the portfolio layout; holds open state, registers global `keydown` for `Ctrl/Cmd+K` (ignoring when composition is active), renders the Radix Dialog + `cmdk` palette.
- Static commands (navigate, actions) are always available instantly. Typing ≥2 characters calls `GET /api/search?q=` debounced (200–250 ms) with `AbortController`; results grouped and capped.
- Search API queries published, non-archived, non-sample? — include published items including sample; badge sample in results? Palette result DTO can carry `isSample`; display small "Sample" tag. Query uses escaped regex on indexed title/summary/tags (prefix/contains with limits) — avoids requiring Atlas Search.
- Keyboard: `↑/↓` move, `Enter` select, `Esc` close, focus trapped and restored. Commands are disabled/hidden when their target is unavailable (e.g., résumé URL unset shows a non-actionable explanation row instead of a dead action).
- Actions: toggle theme (via `useTheme`), navigate to routes, open Lab tools (`/lab?tool=playground`), focus contact/collaboration forms, view résumé (external PDF or `/about#resume` when unset? — when unset, row disabled with "Résumé not configured yet").
- `⌘K` / `Ctrl K` label detection is client-side; server renders generic `Ctrl K` hint and hydrates to platform label.

---

## 8. Forms, Notifications, and Media

### 8.1 Public forms

- **Collaboration form:** fields Name (2–80), Email (valid, ≤254, normalized lowercase), Role (2–80), Collaboration Type (must exist in `collaboration` categories), Project Description (30–3000 chars), Relevant Links (0–5 valid http/https URLs, one per line), Consent (`true`). Hidden honeypot `website` and `formStartedAt` timestamp; optional Turnstile token.
- **Contact form:** Name (2–80), Email, Subject (3–120), Message (20–4000), Consent. Hidden honeypot + timestamp; optional Turnstile.
- Validation schemas live in feature schema files and are imported by both client (RHF resolver) and server (authoritative re-parse).
- Client states: idle, validating, submitting (disabled + spinner), field errors with `aria-invalid`/`aria-describedby`, top error summary (`role="alert"`), inline success panel with reference ID (`role="status"`), "Send another" reset. Network failure preserves inputs and shows a retryable error toast/inline notice.
- Reference IDs are human-friendly derived from the Mongo `_id` (e.g., `MSG-` + last 6 uppercase hex / base32 chunk), not a separate guessable sequential ID.
- Honeypot filled or form submitted < 3 s after render → accept-looking generic success? Better: silently reject with 400? For bots, respond with generic `201`-style success but do not persist or notify, or return 422 generic. Design decision: return `{ ok: true }` generic success to bots (does not reveal detection) and skip persistence. Time-trap alone can false-positive if autofill submits; threshold 2.5 s and only combined with empty content? Use threshold 3 s; legitimate humans take longer. Optional Turnstile handles stronger cases.

### 8.2 Persistence and admin handling

- Requests/messages saved with statuses: requests `new → reviewing → accepted → declined → archived` (plus `spam`? Keep `status` enum `new`, `reviewing`, `accepted`, `declined`, `archived`, `spam` for both? Messages: `new`, `read`, `replied`, `archived`, `spam`). Admin detail page shows full content, links rendered as external anchors with `rel="noopener noreferrer nofollow"`, status select, internal notes, delete (with confirm), timestamps, reference ID.
- Sidebar badges count `new` requests and `new` messages; opening marks as read/reviewing only when admin explicitly changes status or via "Mark as reviewed" action (no surprise auto-changes).
- Deleting a submission is permanent with confirm; "Archive" preferred.

### 8.3 Email notifications (optional)

- `lib/notifications/email.ts` uses `fetch` to Resend's REST API when `RESEND_API_KEY` and `NOTIFY_FROM_EMAIL` are configured.
- Recipient: `SiteSettings.notificationEmail` (validated email) or `ADMIN_NOTIFICATION_EMAIL`.
- Content: plain-text + minimal escaped HTML with submission type, reference, name/email, and dashboard link. Never includes IP hash.
- Failures are logged server-side and ignored by the request; dashboard always has the record.
- No emails are sent on every page view or to submitters in v1 (auto-reply is a future extension).

### 8.4 Media pipeline

```
multipart upload (≤5 MB)
→ requireAdmin + origin + upload rate limit
→ validate claimed MIME in {jpeg,png,webp}
→ magic-byte check via file-type
→ sharp(buffer, { failOn: 'error', limitInputPixels: 40MP })
    .rotate()                       # respect EXIF orientation
    .resize({ width: 1600, height: 1600, fit: 'inside', withoutEnlargement: true })
    .webp({ quality: 82, effort: 4 })
    .toBuffer()
→ store MediaAsset { data, mime: 'image/webp', size, width, height, alt, originalName, uploadedBy }
→ return { id, url: '/api/media/<id>', width, height, size }
```

- Accepted MIME + magic bytes: JPEG, PNG, WebP. Rejected: SVG, GIF (avoids animation/script vectors in v1), PDF via image uploader, HEIC, anything else.
- Alt text is required for meaningful images before the form can publish; admin UI blocks save with a clear error if alt is empty for non-decorative images.
- `GET /api/media/[id]` validates ObjectId, loads buffer, supports `If-None-Match`/ETag, returns `Cache-Control: public, max-age=31536000, immutable`, `Content-Type: image/webp`, `X-Content-Type-Options: nosniff`.
- Deletion: check references in Profile, SiteSettings, Projects, Articles, Experiments; if used, block with list of usages; unused assets deletable from Media Library.
- `SmartImage` component: local/uploaded paths `/…` use `next/image` with explicit width/height or fill + `sizes`; remote https URLs (if allowed in seed/settings such as external OG) use `<Image unoptimized>` to avoid an open image optimizer. Uploaded media is already optimized.
- `.env`-free local development works because media is in Mongo; seeded placeholders are local `/public` WebPs.

---

## 9. SEO Architecture

- `metadataBase = new URL(NEXT_PUBLIC_SITE_URL)`. Root metadata defines title template `%s — ADITYA.DEV`, default description, keywords (modest), icons, manifest.
- Per-route `generateMetadata`:
  - Static pages: handcrafted title/description/canonical/OG.
  - Detail pages: item SEO overrides → sensible fallback from title/summary; canonical uses current slug; OG image from item override → generated detail OG route → default OG.
  - Sample content: `robots: { index: false, follow: true }`.
  - Archived/draft never rendered publicly.
  - `ALLOW_INDEXING=false` adds global `noindex` and disallows all robots (for staging/demo).
- Open Graph: `images` 1200×630 with alt; Twitter `summary_large_image`.
- JSON-LD components:
  - Root/home: `Person` (name, jobTitle, worksFor Organization Akarvi Labs with URL, alumniOf only when institution supplied, knowsAbout from skills, sameAs from visible social URLs — empty arrays/fields omitted) + `WebSite` + `WebPage`.
  - Detail pages: `BreadcrumbList`; projects `CreativeWork` (or `SoftwareSourceCode` when `codeRepository` exists); articles `Article` with `headline`, `datePublished`, `dateModified`, `author` Person, `publisher`; learning `LearningResource` with `educationalLevel`, `teaches`, `timeRequired` (ISO 8601 duration).
  - Only facts present in data are emitted. No fake aggregate ratings.
- `sitemap.ts`: static public routes + published non-sample projects, learning resources, articles, experiments (excluding noIndex). `lastModified` from `updatedAt`. Revalidate hourly + on mutations.
- `robots.ts`: allow `/`; disallow `/admin`, `/api`, `/lab/frame`; sitemap URL; if `ALLOW_INDEXING=false`, disallow all.
- Canonical host: `NEXT_PUBLIC_SITE_URL` is authoritative; deploy redirects `www` ↔ apex to match.
- OG image generation: default `/opengraph-image` (static, brand system); detail OG routes for projects, learning, and articles using `next/og` with item title, category, and wordmark. If font loading in `next/og` proves fragile offline, fall back to the static branded default plus text metadata; no build blocker.

---

## 10. Loading, Empty, and Error States

| Area | Loading | Empty | Error |
|---|---|---|---|
| Route segments | `loading.tsx` skeletons matching final layout dimensions (no CLS) | — | `error.tsx` with reset button + "Back to home" |
| Home sections | Server-rendered (no client fetch); route skeleton covers navigation | Designed empty copy per section; section hidden if permanently empty via settings | Route error boundary |
| Projects/Learning/Journal | Toolbar pending indicator + result skeleton overlay/transition | "No matches" + Clear filters; no-content state links to Collaborate/Lab | Error boundary + retry |
| Project detail | Segment skeleton | n/a (404 with terminal-motif not-found) | Error boundary |
| Lab tools | Tool-level Suspense skeleton; Playground editor loading placeholder | Stack category with no skills shows "Being documented"; experiments empty state | Inline error for demo render failures; boundary for route |
| Forms | Button spinner, disabled fields | n/a | Field errors, error summary, network toast; inputs preserved |
| Command palette | Inline "Searching…" | "No matches for '…'" + static nav still shown | Silent inline "Search unavailable. Navigation still works." |
| Admin tables | Skeleton rows | Designed empty state + primary create action | Admin error boundary; failed action toast + inline |
| Media upload | Progress indicator per file | Empty library with upload dropzone | Specific validation errors (size/type/corrupt) |
| Global 404 | — | Not-found page: terminal-style `command not found`, links to Home, Projects, Lab, Learning, Contact | — |
| Global error | — | — | `global-error.tsx` minimal branded fallback |

Not-found behavior:

- Unknown slug or non-published content → `notFound()` (draft content is indistinguishable from missing to public).
- `/admin` preview for missing ID → `notFound()` inside admin boundary.
- API errors use consistent JSON: `{ ok: false, error: { code, message, fieldErrors? } }` with generic messages (no internals).

---

## 11. Dependencies (Justified)

### Runtime dependencies

| Package | Purpose / justification |
|---|---|
| `next`, `react`, `react-dom` | Framework baseline (latest stable verified at Phase 2; baseline observed Next 16.5.3 / React 19.3.1) |
| `tailwindcss`, `@tailwindcss/turbopack` | Styling system, CSS-first config (CSS loaded through a Turbopack rule in M1) |
| `motion` | Purposeful layout/filter/palette/menu micro-interactions; used selectively with `LazyMotion`/`m` |
| `lucide-react` | Single cohesive icon set |
| `mongoose` | Required MongoDB ODM |
| `zod` | Shared client/server validation and env validation |
| `react-hook-form`, `@hookform/resolvers` | Accessible, performant forms with Zod resolver |
| `@node-rs/argon2` | Argon2id password hashing (prebuilt native binding) |
| `sharp` | Server-side image decode/re-encode/resize; placeholder asset generation |
| `file-type` | Magic-byte file type detection |
| `@uiw/react-codemirror` + `@codemirror/lang-html`, `@codemirror/lang-css`, `@codemirror/lang-javascript` | Real code editing in Playground; dynamically imported |
| `react-markdown`, `remark-gfm` | Safe Markdown rendering, no raw HTML |
| `next-themes` | Flash-free theme switching |
| `sonner` | Accessible toast notifications |
| `cmdk` | Accessible command palette list/navigation |
| `@radix-ui/react-dialog` | Accessible dialog/sheet primitives for palette, mobile menu, lightbox, confirmations |
| `clsx`, `tailwind-merge`, `class-variance-authority` | Class composition and typed component variants |
| `slugify` | Consistent URL slug normalization |
| `server-only` | Compile-time guard against importing server modules into client bundles |

### Dev / tooling

| Package | Purpose |
|---|---|
| `typescript`, `@types/node`, `@types/react`, `@types/react-dom` | Types |
| `eslint`, `eslint-config-next` | Lint baseline plus Next rules |
| `prettier`, `prettier-plugin-tailwindcss` | Formatting |
| `tsx` | Run TypeScript scripts (seed/admin/index sync) |
| `vitest`, `@vitest/coverage-v8` (optional) | Unit/integration tests |
| `@playwright/test`, `@axe-core/playwright` | E2E, responsive screenshots/overflow checks, accessibility scans |
| `@inquirer/prompts` | Hidden password/email prompts for admin CLI scripts |
| `mongodb-memory-server` (installed; cached `mongod` 8.0.12 binary) | Real-MongoDB integration tests without Docker (`tests/helpers/mongo.ts`, isolated DB per file) |

### Deliberately not used

- **No Auth.js/NextAuth** (beta/legacy fit), **no Passport**, **no JWT session library** (random DB-backed sessions are simpler and revocable).
- **No Redux/Zustand** (URL state + local component state + RSC props are sufficient).
- **No axios** (native `fetch`).
- **No chart library** (dashboard overview uses numbers, progress hairlines, and CSS bars).
- **No component kit (MUI/Chakra/shadcn CLI dump)** (custom design system; Radix primitives only where accessibility is non-trivial).
- **No date library** (native `Intl.DateTimeFormat`).
- **No rich-text/WYSIWYG editor** (Markdown).
- **No email SDK** (Resend REST via `fetch`).
- **No external storage SDK** in v1 (Mongo `MediaAsset`).
- **No animation library beyond Motion** (CSS for pulses/reveals/caret; Motion only where layout/exit orchestration matters).
- **No AI SDK / chat features**.

---

## 12. Environment Configuration

`.env.example` was created in M1 and documents every variable. Access is split: `src/lib/env.ts` exposes only `NEXT_PUBLIC_*` values (parsed at import, safe for client bundles); `src/lib/env.server.ts` imports `server-only` and validates/freezes server values lazily through `getServerEnv()` on first use. Validation errors name fields and guidance but never echo raw values. In production `IP_HASH_SECRET` must be a unique random value of at least 32 characters (placeholders rejected) and `RATE_LIMIT_BYPASS=true` is rejected.

| Variable | Scope | Required | Notes |
|---|---|---|---|
| `MONGODB_URI` | Server | Yes | e.g., `mongodb://127.0.0.1:27017/adityadev` locally or Atlas SRV URI |
| `MONGODB_DB_NAME` | Server | No | Defaults to `adityadev`; overrides DB name for Atlas URIs |
| `IP_HASH_SECRET` | Server | Yes (prod) | ≥32 random chars; salts IP/email hashes for rate limits and metadata |
| `NEXT_PUBLIC_SITE_URL` | Both | Yes | Canonical origin, e.g., `https://adityadev.example`; `http://localhost:3000` in dev |
| `ALLOW_INDEXING` | Server | No (default `false` in dev, `true` recommended in prod) | `false` → global noindex + robots disallow all (staging) |
| `RESEND_API_KEY` | Server | No | Enables admin email notifications |
| `NOTIFY_FROM_EMAIL` | Server | With Resend | Verified sender, e.g., `ADITYA.DEV <notifications@domain>` |
| `ADMIN_NOTIFICATION_EMAIL` | Server | No | Fallback recipient if not set in Site Settings |
| `TURNSTILE_SECRET_KEY` | Server | No | Enables server verification when paired with site key |
| `NEXT_PUBLIC_TURNSTILE_SITE_KEY` | Client | No | Renders Turnstile widget on public forms |
| `TRUST_PROXY_HEADERS` | Server | Prod: yes | Trust `x-forwarded-for` for client IP (set on Vercel/reverse proxy) |
| `RATE_LIMIT_BYPASS` | Server | No | Only honored when `NODE_ENV !== 'production'`; for local/E2E convenience |
| `ALLOW_PRODUCTION_SEED` | Seed CLI | No | `db:seed` refuses `NODE_ENV=production` unless exactly `"true"`; not part of runtime server env schema |

Never commit `.env*` files other than `.env.example`. `NEXT_PUBLIC_SITE_URL` is public by design. No admin credentials exist in environment variables or code.

---

## 13. Deployment and Operations

### 13.1 Local development

- `docker-compose.yml` starts MongoDB 8 (`mongo:8.0`, loopback port, named volume, healthcheck); local connection string in `.env.local`.
- Scripts: `npm run db:up`, `db:down`, `db:logs`, `db:ping`, `db:seed [-- --only=<group>]`, `db:indexes`, `admin:create`, `admin:reset-password`, `generate:placeholders`. Full sequence: `npm install` → `cp .env.example .env.local` → `npm run db:up` → `npm run db:seed` (creates indexes first) → `npm run admin:create` → `npm run dev`.
- Seed is idempotent and only inserts by `seedKey`/`key` if absent (`$setOnInsert`); `npm run db:seed` prints inserted/skipped counts per collection, total duration, groups, and a reminder that reruns restore missing seed records and never overwrite edits. Production guard: refuses `NODE_ENV=production` unless `ALLOW_PRODUCTION_SEED=true`.
- `tsx` scripts load `.env.local` then `.env` with existing shell env taking precedence and run with `--conditions=react-server` so `server-only` resolves outside Next.js.

### 13.2 Production topology (recommended)

- **App:** Vercel (Node.js runtime) or any Node 24 container host. Default region close to primary audience; Atlas cluster in the same region.
- **Database:** MongoDB Atlas dedicated/shared tier with least-privilege app user (`readWrite` on the app DB only), IP access restricted to deployment egress where possible, automatic backups enabled.
- **Secrets:** stored in the hosting provider's encrypted environment variables; never in repo.
- **Build pipeline:** `npm ci` → `npm run lint` → `npm run typecheck` → `npm test` → `npm run build`. Build environment needs `MONGODB_URI` for prerendering.
- **Release steps:** configure env (`NODE_ENV=production`, real `IP_HASH_SECRET`, Atlas URI, `TRUST_PROXY_HEADERS` as appropriate) → run `npm run db:indexes` → create admin with `npm run admin:create` from a trusted machine using production `MONGODB_URI` → optional launch content (`npm run db:seed` only with `ALLOW_PRODUCTION_SEED=true`; samples are labeled and noindexed) → deploy → smoke test `/`, `/projects`, `/admin/login`, forms, `/api/health` (when routes exist).
- **Domain/TLS:** HTTPS enforced by platform; DNS apex canonical; redirect alternate host to `NEXT_PUBLIC_SITE_URL`; HSTS enabled only after HTTPS is confirmed on the domain.
- **Headers/CSP:** verify production headers with `curl -I`; CSP report-only first if adjustments are needed.

### 13.3 Backup and recovery

- Atlas continuous/cloud backups enabled (daily snapshots minimum; point-in-time if tier permits).
- If self-hosted: scheduled `mongodump --gzip --archive` to encrypted off-site storage, retention policy (e.g., 7 daily, 4 weekly), restore runbook tested before launch.
- Because images live in `MediaAsset`, database backups cover both content and uploaded media. Documented RPO/RTO depend on the chosen Atlas tier.
- Recovery drill in deployment checklist: restore latest backup into a staging DB, run app against it, verify media and admin login.

### 13.4 Portability

- No Vercel-only APIs are required. The app can run on a Node 24 container with Docker; `Dockerfile` and compose production notes can be added during Phase 7.
- MongoDB-backed rate limiting and media storage avoid reliance on local filesystem or in-memory state, so horizontal scaling works.
- If media volume grows beyond DB suitability, `features/media` service is the single seam to move to S3/R2/Cloudinary; URL shape `/api/media/<id>` can redirect or be swapped to a CDN URL with a documented migration.

---

## 14. Architecture Governance

- New runtime dependency requires a short note in the PR/commit or docs explaining why existing tools are insufficient.
- New content fields go through: model → Zod schema → service → types/DTO → admin form → public render → tests.
- New public route requires metadata, loading/error/empty handling, sitemap decision, accessibility check, and mobile verification.
- Seed changes must keep idempotency (`seedKey` / singleton keys) and never overwrite owner-edited records.
- Security-sensitive changes (auth, sessions, CSP, uploads, playground frame, rate limits) require the relevant tests in the Phase 6 security suite to pass.
- Deferred decisions (exact cache API form, OG font embedding, custom cursor keep/cut, additional interactive demos) are resolved during their milestone with the acceptance gate documented in `IMPLEMENTATION_PLAN.md`.

---

## 15. M2 Implementation Notes (actuals — 2026-12-26)

- **Database helper:** `src/lib/db/mongodb.ts` — cached global connection with `sanitizeFilter: true`, `strictQuery: true`, `bufferCommands: false`, `maxPoolSize: 10`, `minPoolSize: 0`, `serverSelectionTimeoutMS: 5000`, `connectTimeoutMS: 10000`, `autoIndex` only outside production. Exposes `connectDB`, `disconnectDB`, `getDatabaseStatus`, `describeDatabaseError`, `toDatabaseConnectionError`, `toSafeDatabaseMessage`, `checkDatabaseHealth`, `pingDatabase`, `syncAllIndexes`. Connection errors are wrapped as `AppError` (`DB_UNAVAILABLE`, 503) with credentials scrubbed. Code-constructed field operators use `mongoose.trusted(...)`; sanitization is never turned off.
- **Models/services:** 20 models under `src/models/` + `ALL_MODELS`; feature modules under `src/features/` split into `*.schema.ts` (Zod), `*.service.ts` (server-only mutations/business rules), `*.queries.ts` (cached public reads), `*.types.ts` (client-safe DTOs); shared helpers in `src/features/shared/`; content enums in `src/config/content.ts`; limits in `src/config/limits.ts`; auth constants in `src/config/auth.ts`.
- **Reusable libs:** `lib/cache`, `lib/rate-limit` (+ `client-ip`), `lib/security` (`headers`, `origin`, `request`, `spam`, `turnstile`), `lib/markdown`, `lib/media`, `lib/validation` (`common`, `rules`), `lib/reference`, `lib/serialization`. All are server-compatible; anything that touches Mongo imports `server-only` and calls `connectDB()` itself.
- **Rate limiting:** fixed-window MongoDB buckets (`ratelimits` collection, TTL index) with atomic upsert + duplicate-key retry; login pair 5/15 min, login IP 20/15 min, contact IP 3/10 min + email 5/day, collaboration IP 3/hour + email 5/day, search IP 60/min, media upload 30/hour/admin. `assertRateLimit` throws `RateLimitExceededError` (`code: RATE_LIMITED`, status 429, `retryAfterSeconds`). `RATE_LIMIT_BYPASS=true` honored only outside production.
- **Admin CLI:** `admin:create` and `admin:reset-password` use `@inquirer/prompts` masked prompts, validate password strength, reject duplicate emails, never print passwords/hashes/tokens, and write audit entries. `generate:placeholders` produced the checked-in WebPs under `public/images/{projects,experiments,og}`.
- **Testing reality:** Vitest integration tests use `mongodb-memory-server` (real `mongod` 8.0.12 binary cached locally) with a separate database per file; no test touches `.env`/Atlas. On 2026-12-26 the M2 scripts were also verified live against **Docker Compose MongoDB 8** (`mongo:8.0`, container `adityadev-mongo`, healthy on `127.0.0.1:27017`): ping, index sync (20 models / 71 indexes), idempotent seed (96 then 0), edit preservation, targeted restore, production guard, and PTY admin create/duplicate/reset on scratch Docker DBs (dropped afterwards). `.env.local` was then created from `.env.example` so plain `npm run db:*` commands target the Docker instance (plain `db:ping` OK; plain `db:seed` 0 inserted / 96 skipped); the workspace `.env` Atlas URI was left untouched and remote Atlas connectivity was not exercised.
- **Not yet built (later milestones):** portfolio/admin routes, Server Actions, login/logout HTTP handlers, `/api/health`, `/api/search`, upload route, forms wiring, admin UI.
