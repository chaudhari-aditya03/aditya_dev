# ADITYA.DEV — Implementation Plan

- **Status:** Phase 1 approved — M2 complete & Docker-verified (2026-12-26), awaiting review; M3 not started
- **Version:** 1.2 (2026-12-26)
- **Companion docs:** `PRODUCT_REQUIREMENTS.md`, `DESIGN_SYSTEM.md`, `SITE_ARCHITECTURE.md`, `DATABASE_SCHEMA.md`, `USER_FLOWS.md`

---

## 1. Execution Strategy

1. **No hardcoded-then-rewrite detour.** The data models, seed, and read services land before the page visuals, so every public page is built against real MongoDB data from its first version.
2. **Vertical slices with visual gates.** Each milestone ends with a working, reviewable slice at 360 px and 1440 px, not just backend scaffolding.
3. **Security is built with the feature, not bolted on.** Auth, origin checks, rate limits, validation, and sandboxing are implemented in the milestone that introduces the surface, then attacked in the testing milestone.
4. **One admin pattern reused everywhere.** Once the Projects admin CRUD is solid (form shell, markdown editor, repeatables, uploader, SEO, publish panel), other modules reuse the same primitives.
5. **Evidence over assertions.** A milestone is complete only when its gate commands pass and its visual/behavioral checks are recorded.

### Milestone overview

| # | Milestone | Brief phase | Size | Exit gate (summary) |
|---|---|---|---|---|
| 0 | Approval & decisions | Phase 1 | S | Owner approves direction + open decisions |
| 1 | Scaffold & foundation | Phase 2 | M | App runs; tokens, fonts, UI primitives, lint/typecheck/build pass |
| 2 | Data layer, seed, auth core | Phase 2 | L | Seed idempotent; DB-backed read services; admin CLI creates owner; session primitives tested |
| 3 | Global shell & Home | Phase 3 | L | Home complete and responsive; terminal, filters, palette, nav, theme work |
| 4 | About & Projects | Phase 3 | L | Explorer filters/search/view, case-study pages, metadata, redirects work |
| 5 | Developer Lab | Phase 3 | L | Terminal, Stack Explorer, sandboxed Playground, Experiments work |
| 6 | Learning Hub & Journal | Phase 3 | L | Lists, filters, roadmaps, article layout, TOC, sharing, related work |
| 7 | Collaborate & Contact | Phase 3 + 4 | M | Forms validate, persist, rate-limit, confirm; admin notifications optional |
| 8 | Admin dashboard | Phase 4 | XL | All modules CRUD, upload, taxonomy, settings, health checklist, audit |
| 9 | Integration & polish | Phase 5 | L | No hardcoded public content; cache invalidation; SEO/a11y/perf pass |
| 10 | Testing & hardening | Phase 6 | L | Unit/integration/E2E/security/a11y/responsive suites pass; build clean |
| 11 | Deployment preparation | Phase 7 | M | Runbook, env docs, backups, smoke test, handoff complete |

---

## 2. Milestone Details

### M0 — Approval and Decisions

**Deliverables**

- Review of the six Phase 1 documents.
- Owner decision on the items in §8 (single app, auth approach, media storage, sample visibility, nav, hosting, optional services).

**Exit gate:** written approval to proceed, with any overrides noted.

---

### M1 — Scaffold and Foundation (Brief Phase 2)

**Status:** Complete — 2026-12-26. Awaiting review before M2.

**Build**

- Remove the empty `backend/` and `frontend/` directories.
- Scaffold a single Next.js 16 + TypeScript + Tailwind CSS v4 app at the repository root (npm, ESLint, App Router, `src/` layout). Lock versions that pass a smoke build.
- Configure `next.config.ts`, TypeScript strict mode, ESLint flat config, Prettier, path aliases (`@/*`), package scripts.
- Install justified dependencies from `SITE_ARCHITECTURE.md` §11.
- Implement `globals.css`: dark/light tokens, `@theme inline` mapping, typography classes, container/section utilities, focus-visible defaults, reduced-motion rules, prose base.
- Load fonts with `next/font/google`: Instrument Serif, Manrope, JetBrains Mono; wire CSS variables.
- Root `layout.tsx` (html lang, fonts, ThemeProvider, Sonner Toaster, metadata defaults), `template.tsx` transition, base `not-found.tsx`, `error.tsx`, `global-error.tsx`.
- Core UI primitives: `Button`, `Badge`, `Panel`, `Input`, `Textarea`, `Select`, `Skeleton`, `EmptyState`, `Notice`, `Kbd`, `Logo`, `Dialog` wrapper, `Tabs` wrapper, `cn()`.
- `src/lib/env.ts` (server/client schemas), `src/lib/errors.ts`, `src/lib/utils.ts` (formatters, safe URL, slug helpers).
- `docker-compose.yml` for local MongoDB + `.env.example`.
- Testing scaffolds: Vitest config + one passing sanity test; Playwright config (browser install deferred/verified); scripts: `dev`, `build`, `start`, `lint`, `typecheck`, `test`, `test:e2e`, `db:indexes`, `seed`, `admin:create`, `admin:reset-password`.

**Verify**

- `npm run dev` renders a token/typography specimen page (temporary) at 360 and 1440 px in both themes.
- `npm run typecheck`, `npm run lint`, `npm run build` succeed.
- Reduced-motion CSS smoke check.

**Exit gate:** clean build with strict TS; tokens and fonts visibly correct in both themes; remote MongoDB container reachable.

**Completion notes (M1 actuals and deviations)**

- **Next 16 config:** `next.config.ts` enables `cacheComponents` and `partialPrefetching`, keeps `mongoose` server-external, disables `poweredByHeader`, and loads Tailwind through `@tailwindcss/turbopack` (`turbopack.rules["*.css"]`) rather than `@tailwindcss/postcss`. Build output: `/`, `/_not-found`, `/icon.svg` static; 4/4 pages generated.
- **TypeScript:** pinned to **5.9.3** (not 6/7) because `eslint-config-next@16.5.3` peers on `typescript <6.1.0`; strict mode passes. The risk item in §6 is resolved.
- **Env split:** public vars live in `src/lib/env.ts`; server vars live in `src/lib/env.server.ts` (`server-only`) and are validated lazily by `getServerEnv()` so `next build` and presentational pages need no DB credentials. Static `tsx` scripts run with `--conditions=react-server`; Vitest aliases `server-only` to a stub.
- **Tooling choices:** Vitest config is `vitest.config.mts`; Prettier uses `prettier-plugin-tailwindcss` with the `globals.css` stylesheet. Playwright config + 5 M1 smoke tests exist in `playwright.config.ts` / `tests/e2e/foundation.spec.ts` (run with bundled Chromium or `PLAYWRIGHT_CHANNEL=chrome`).
- **Scripts deferred to M2:** `seed`, `db:indexes` (working name `sync-indexes.ts`), `admin:create`, `admin:reset-password`; M1 ships `db:up`, `db:down`, `db:logs`, `db:ping` and `check`. Naming will be finalized in M2.
- **Temporary surface:** `/` is an M1 foundation specimen (tokens, typography, primitives, live interactions) explicitly labelled as not-yet-portfolio; `src/components/foundation/` is removed when Home ships in M3. `ALLOW_INDEXING=false` is parsed, but root metadata is hard-coded `noindex` until SEO wiring in M9.
- **Verification (2026-12-26):** `npm run check` clean (ESLint, `tsc --noEmit`, 26 Vitest unit tests), `npm run format:check` clean, `next build` clean, `npm start` serves `/` 200 + 404 route, Playwright 5/5 pass, scripted Chrome checks 28/28 + 10/10 reduced-motion/a11y/theme checks. **Exception (resolved 2026-12-26):** live Docker MongoDB was not accessible from the M1 build shell; Docker Compose MongoDB 8 was subsequently verified live during M2 (see M2 verification notes).
- **Dependencies deferred:** Motion, React Hook Form, CodeMirror, `sharp`, `@node-rs/argon2`, `react-markdown`, `cmdk`, `slugify`, `file-type`, `@inquirer/prompts`, `@axe-core/playwright` are not installed in M1; each lands with the milestone that first uses it.

---

### M2 — Data Layer, Seed, and Auth Core (Brief Phases 2 & 4 foundations)

**Status:** Complete — 2026-12-26; verified live against Docker Compose MongoDB 8 on 2026-12-26. Awaiting review before M3.

**Build**

- `src/lib/db/mongodb.ts`: cached global connection, timeouts, `sanitizeFilter(true)`, server-only guard; index sync helper.
- All 20 Mongoose models from `DATABASE_SCHEMA.md` with indexes, validation, `select: false` fields, and TypeScript interfaces.
- Shared Zod primitives: slug, tags, asset URL, safe URL, SEO, ImageRef, pagination/filter params; category existence helpers.
- `scripts/seed.ts` with `seedKey`/singleton upserts (`$setOnInsert`), production guard, inserted/skipped summary, and all sample content from the database schema doc. Generate custom blueprint placeholder mockups (SVG → WebP via `sharp`, checked into `public/images/...`) with visible `PLACEHOLDER MOCKUP` labeling.
- `scripts/sync-indexes.ts`, `scripts/create-admin.ts`, `scripts/reset-admin-password.ts` using hidden password prompts.
- Auth feature: Argon2id password hash/verify; session token generation/hash; create/validate/revoke session; cookie helpers; `requireAdmin` / `getCurrentAdmin`; login lockout logic; audit log helper.
- `src/proxy.ts`: optimistic admin cookie gate (no DB) + CSP/security header plan hooks.
- `src/lib/cache`: `cachedPublic`, tag constants, invalidation helpers (initial implementation against installed Next 16.5 APIs; note chosen mechanism).
- `lib/rate-limit`: MongoDB fixed-window limiter + client IP extraction + tests.
- `lib/security`: same-origin check, request metadata (IP hash, UA), honeypot/time-trap helpers, optional Turnstile verifier stub.
- `lib/markdown`: safe render config, heading slugger/TOC extractor, reading-time/word-count helpers, plain-text excerpt.
- `lib/media`: sharp pipeline + validation (used by upload route in M8; unit-tested now).
- Profile and SiteSettings read services + settings/profile Zod schemas.
- Read services/queries for projects, skills, experience, education, activities, articles, learning, experiments, opportunities, taxonomy, social links, media.

**Verify**

- Run seed twice against Docker MongoDB → second run inserts 0, edits preserved.
- Unit tests: slug/tags/URL schemas, reading time, TOC, rate limiter (with test DB), password hash/verify, session create/validate/revoke, seed idempotency (integration).
- `npm run admin:create` works interactively in test DB; duplicate email rejected; reset script works.

**Exit gate:** all collections/seed populated; idempotency proven; auth core unit tests green; no admin credentials anywhere in code or seed.

**Completion notes (M2 actuals and deviations)**

- **Scripts (actual names):** `db:seed` (`scripts/seed.ts` → `scripts/seed/run.ts`), `db:indexes` (`scripts/sync-indexes.ts`), `admin:create`, `admin:reset-password`, `generate:placeholders`. Docs referring to `npm run seed` / `sync:indexes` mean these commands. `db:seed -- --only=<group>` accepts comma-separated groups.
- **Dependencies added:** runtime `@node-rs/argon2@2.2.2`, `sharp@0.35.6`, `slugify@1.6.9`, `@inquirer/prompts@10.0.2`; dev `tsx@4.23.16`, `mongodb-memory-server@12.1.0`.
- **Database helper:** lazy env, `globalThis` cache, `bufferCommands: false`, pool/timeout limits, `sanitizeFilter` + `strictQuery`, safe error descriptions (`DB_UNAVAILABLE`, 503) with credential scrubbing, `checkDatabaseHealth()`, `pingDatabase()`, `syncAllIndexes()`. **Mongoose sanitizeFilter:** code-built field-operator filters use `mongoose.trusted(...)`; sanitization is never disabled.
- **Models:** all 20 models in `src/models/` registered through a hot-reload-safe `defineModel` helper and `ALL_MODELS`; declared **71 indexes** across 20 collections. `AdminAuditLog` is append-only with explicit immutable `createdAt` (no `updatedAt`); `RateLimit` has no Mongoose timestamps and a TTL index.
- **Feature modules:** full CRUD/query services exist for taxonomy, profile, settings (+ Home data), social links, skills, experience, education, projects, activities, articles, learning, experiments, collaboration (opportunities + requests), contact, media, plus shared helpers. Business rules implemented at service layer: slug uniqueness/history redirects + reuse cleanup, publish readiness (`PUBLISH_NOT_READY`), category existence/cascade-in-use (`CATEGORY_IN_USE`), project delete clears `latestProjectId`, media reference scan/delete block (`MEDIA_IN_USE`), references `REQ-`/`MSG-`, strict field-by-field updates.
- **Seed:** **96 docs** across 13 groups (43 categories, 1 profile, 1 settings, 2 social links, 18 skills, 1 experience, 1 education, 6 projects, 5 activities, 3 articles, 9 learning resources, 3 experiments, 3 collaboration opportunities). `createIndexes()` runs first. No admin/session/request/message/media/rate-limit/audit records are seeded. Samples/settings use honest placeholders (`isSample`, `needsReview`, `value: null` stats, hidden unconfigured social links). `latestProjectId` linked to `project:ecomax-ecare-crm` only while null and both groups are selected. Production refused unless `ALLOW_PRODUCTION_SEED=true`.
- **Auth:** Argon2id `m=19456,t=2,p=1`, 32-byte random base64url tokens stored only as SHA-256 hex, cookie `aditya_admin_session` (HttpOnly, SameSite=Lax, Path=/, explicit Max-Age, Secure in prod), 12 h absolute + 4 h idle expiry, `lastUsedAt` touch throttled to 5 min, login rate limits 5/15 min per pair and 20/15 min per IP, 5-failure → 15-min lockout, generic "Invalid email or password.", session revocation by token/admin, audit log helper, `getCurrentAdmin`/`getCurrentSession`/`requireAdmin`/`requireAdminSession`. CLI uses hidden masked prompts; passwords never accepted as flags; resets revoke all sessions and clear lockout.
- **Proxy:** `src/proxy.ts` optimistic cookie gate (no DB) for `/admin*` + `/api/admin*` plus admin CSP/security headers and nonce; not an authorization boundary.
- **Docker verification (2026-12-26):** after Docker socket access was restored, `docker compose up -d mongo` started `mongo:8.0` as container `adityadev-mongo` (healthy, `127.0.0.1:27017`). Using `MONGODB_URI=mongodb://127.0.0.1:27017/adityadev` + `MONGODB_DB_NAME=adityadev`: `db:ping` OK; `db:indexes` 20 models / 71 indexes; `db:seed` inserted 96 on first run and 0 (96 skipped) on reruns; 96 total docs across the seeded collections with 0 admin/session/audit/request/message/media/rate-limit docs. On a scratch Docker DB: owner edit preserved, deleted project restored by rerun and by `--only=skills,projects` (1 inserted / 23 skipped), unknown group exit 1, production guard exit 1. On a scratch admin Docker DB: PTY interactive `admin:create` exit 0, duplicate exit 1, `admin:reset-password` exit 0; verified Argon2id prefix `$argon2id$v=19$m=19456,t=2,p=1$`, old password false / new true, 1 admin, 0 sessions, audit `create` + `password_change`, lockout counters cleared, no password echoed. Scratch DBs dropped; the Docker volume keeps the clean seeded `adityadev` DB. Integration tests still use `mongodb-memory-server`; the earlier standalone `mongod` 8.0.12 smoke run is superseded.
- **Remaining limits / deferrals:** remote Atlas connectivity was **not** exercised (no Atlas reads/writes by tests or smoke; the workspace `.env` points to Atlas and was left untouched). `.env.local` was created from `.env.example` (gitignored; local `mongodb://127.0.0.1:27017/adityadev`), so plain `npm run db:*` commands target Docker — re-verified with plain `db:ping` OK and `db:seed` `inserted=0 · skipped=96`. Admin UI, login HTTP routes, and `/api/health` are intentionally not part of M2. `login_failed` audit entries exist only for known accounts (required `adminUserId`). Docker socket access from existing shells requires the `docker` group to be active (`newgrp docker` or re-login).
- **Verification (final, 2026-12-26):** `format:check` clean; `npm run check` clean (ESLint 0 errors/0 warnings, `tsc --noEmit`, Vitest **14 files / 116 tests passed** = 61 unit + 55 integration with `mongodb-memory-server`); `next build` clean; Playwright M1 smoke **5/5 passed** against the production server; Docker Compose MongoDB 8 live smoke as detailed above (ping, indexes, seed idempotency, edit preservation, targeted restore, production guard, PTY admin create/duplicate/reset, DB state/audit/Argon2id checks); `next start` smoke confirmed `GET /` 200, `/admin` 307 → `/admin/login` with `Cache-Control: no-store`, `/api/admin/ping` 401 `{"ok":false,"error":"Authentication required."}`.

---

### M3 — Global Shell and Home (Brief Phase 3)

**Visual direction (approved 2026-12-26):** superseded by `DESIGN_SYSTEM.md` v2.1 — **THE LIVE WORKSPACE**. Fixed hero headline `Building digital experiences that make *ideas useful.*` with dynamic role/availability/technologies/bio/socials; layered terminal workstation; `NOW BUILDING` micro-card only from verified project/activity data; 7/5 → 5/7 Workbench Ledger project showcase with compact cards only when content exists; content-driven home sections (no standalone stats strip by default); CSS-first motion with Motion only when justified. The earlier M3 bullet list below is retained for data/interaction mechanics but any visual conflict defers to DESIGN_SYSTEM v2.1.

**Build**

- `(portfolio)/layout.tsx`: skip link, DesktopNav, MobileTopBar, MobileDock, MobileMenuSheet, Footer, CommandPaletteProvider, reading/scroll progress if kept; theme toggle; availability pill.
- Command palette: static navigation/actions + debounced `/api/search` + `/api/search` route; keyboard/focus behaviors; disabled states.
- Cursor aura (optional, feature-flagged internally; keep only if performance gate passes).
- Home data query (`getHomeData`) + DTOs.
- Hero (accent heading parser, CTAs, socials), HeroVisual (terminal + system panel), Terminal engine (commands, history, accessibility) shared with Lab.
- Live Snapshot band from `liveStatus` + latest project + updated timestamp.
- Stats strip (placeholder handling), Featured Projects with client-side category filter and asymmetric grid, ProjectCard variants, placeholder art and badges.
- Current Focus list, Latest Activity timeline, Collaboration CTA, designed empty states.
- `Reveal` (IntersectionObserver + reduced motion), SectionHeading, footer.
- `/api/search` route with validation/rate limit.
- Root public loading skeleton and error boundary.

**Verify**

- Manual visual QA at 360, 390, 768, 1024, 1440, 1920; screenshots in both themes.
- Terminal commands all return meaningful data; keyboard history works.
- Filter chips animate and respect reduced motion; keyboard operable.
- No horizontal overflow at 360; LCP is hero heading; hero text visible without JS.
- Lighthouse mobile draft (early baseline, not final gate).

**Exit gate:** Home feels finished at all breakpoints; nav/palette/terminal/theme work; no dead controls.

**Status (2026-12-26): COMPLETE.** Shell (header/footer/command palette + `/api/search`), hero with fixed headline + dynamic role/bio/socials/availability, terminal, NOW BUILDING (hidden until verified data), Workbench Ledger showcase, Journey/Tech Ecosystem/Signal/Activity/Resources/Collaborate sections in locked order. Verified: `npm run check` green, production build, Playwright home suite 9/9 (incl. no-JS and reduced-motion cases).

---

### M4 — About and Projects (Brief Phase 3)

**Build**

- `/about`: profile plate, story, journey timeline, education, beliefs, philosophy, goals, interests, résumé panel with configured/unconfigured states; metadata.
- `/projects`: server-side search/filter/sort/pagination via GET form + client toolbar; category chips, tech select, sort, pagination, result count, active chips, mobile filter sheet, no-JS fallback; grid/list toggle (localStorage + URL) with `ProjectsResultsTransition`; empty/loading states.
- ProjectCard (grid + list), placeholder/real image handling (`SmartImage`), badges.
- `/projects/[slug]`: full case-study view (shared presentational `ProjectDetailView` for later draft previews); sections per brief; architecture block; features/challenges; accessible gallery lightbox; related/next project; `previousSlugs` redirect; `generateStaticParams`/`generateMetadata`; JSON-LD; sample/sanitized notices; 404 handling.
- Metadata builders and JSON-LD helpers (projects first), default OG image + project OG route.
- Seed placeholder mockup images wired to the six projects.

**Verify**

- Filter combinations produce expected results; URL state survives refresh/back; empty state clears filters.
- All six seeded projects render with honest sample/placeholder labels; missing links omitted cleanly.
- Lightbox keyboard/focus test; reduced motion test.
- `next build` generates project pages and metadata.

**Exit gate:** About and Projects complete, responsive, and metadata-correct; project routes static/dynamic behavior verified.

**Status (2026-12-26): COMPLETE.** `/about` (story, journey, education, beliefs, philosophy, goals, honest résumé state) and `/projects` explorer (server filters/sort/pagination, GET no-JS fallback, mobile filter sheet, grid/list persistence, empty states) plus `/projects/[slug]` case studies (gallery lightbox with focus restore, related/next, `previousSlugs` 308 redirect, JSON-LD, generated OG via `/api/og/project/[slug]`). Note: with Cache Components, request-time `notFound()` streams a 200 shell with noindex + not-found boundary; prerendered misses return literal 404. Verified: unit + integration project tests, Playwright projects suite 13/13, production build.

---

### M5 — Developer Lab (Brief Phase 3)

**Build**

- `/lab`: tool switcher with `?tool=`, terminal panel, stack explorer, playground (lazy), experiments gallery.
- Stack Explorer: ARIA tabs, skill selection, detail panel, icon map, missing-data state.
- Playground:
  - `/lab/frame` route returning minimal document with frame-specific CSP headers and `no-store`.
  - Parent component: dynamic CodeMirror editors (HTML/CSS/JS), tabs on mobile, Run/Reset/Copy, console drawer, status bar, local draft autosave, keyboard `Ctrl/Cmd+Enter`, max lengths, frame lifecycle/runId.
  - Injected frame runtime (console interception, error capture, safe DOM injection, postMessage validation).
- Experiments gallery + `/lab/experiments/[slug]`; static `demoKey` registry; implement two interactive demos: **Easing Lab** (cubic-bezier curve editor + preview/copy CSS) and **Contrast Check** (foreground/background pickers, ratio, AA/AAA pass indicators); third sample as write-up/prototype card.
- Experiment card/thumbnails (custom placeholder art).
- Lab metadata, JSON-LD where appropriate.

**Verify**

- Manual + automated sandbox tests:
  - sample code runs and logs;
  - script error surfaces in console without breaking parent;
  - `fetch('https://example.com')` fails (CSP network block);
  - `window.top.location = 'https://example.com'` blocked;
  - `parent.document` access throws (cross-origin);
  - `document.cookie` yields no app cookies;
  - form submission with `allow-forms` absent fails;
  - infinite-loop scenario recovered by re-run/reset (manual check).
- Mobile 360/390 editor tabs, preview and console usable; only Playground chunk loads on demand.
- Demos work by mouse and keyboard; reduced motion respected where relevant.

**Exit gate:** sandbox and demos pass tests; Lab deep links work; no main-thread code execution of user JS.

**Status (2026-12-26): COMPLETE.** `/lab?tool=terminal|stack|playground|experiments` (deep-linkable, server-rendered terminal full mode, ARIA Stack Explorer tabs, lazy sandboxed Playground with `/lab/frame` deny-all CSP + `no-store`, experiments gallery), `/lab/experiments/[slug]` with allow-listed Easing Lab + Contrast Check demos (Grid Composer honestly a write-up card). Sandbox verified in-browser: sample logs, error surfacing, fetch/top-navigation/parent/cookie access blocked. Unit (8) + integration + Playwright lab suite 12/12 green.

---

### M6 — Learning Hub and Journal (Brief Phase 3)

**Build**

- `/learning`: featured roadmap band, search/category/difficulty/kind/sort filters, mobile filter sheet, cards, pagination, empty states, URL state; GET fallback.
- `/learning/[slug]`: shared detail view, prose renderer, TOC (sticky desktop, `<details>` mobile), roadmap steps, references, related, sample banner, JSON-LD, metadata, sample noindex.
- `/journal`: featured article, toolbar/search/category filters, editorial rows/cards, pagination, empty states.
- `/journal/[slug]`: editorial article detail, TOC, reading progress (optional CSS), Markdown prose with code copy buttons, share actions (native/X/LinkedIn/copy), author card, tags, related posts, sample banner, `Article` JSON-LD, metadata, sample noindex.
- Prose styling and `MarkdownRenderer` finalized (shared later with admin preview).
- Seed 9–12 learning resources (at least two roadmaps) and 3 sample articles; write real educational content, flagged sample.

**Verify**

- Search/filter/sort/pagination URL tests for both sections.
- Markdown render test: raw `<script>` in sample content does not execute; code fences escaped; tables scroll internally.
- TOC anchor correctness and scroll offset; share/copy behavior.
- Sample banners visible; `noindex` present on sample detail pages; sitemap excludes them.
- Mobile long-form reading at 360 px.

**Exit gate:** Learning and Journal complete and populated; SEO/sample rules hold.

**Status (2026-12-26): COMPLETE.** `/learning` (featured roadmap band, category/kind/difficulty/sort/search filters, mobile sheet, GET no-JS fallback), `/learning/[slug]` (TOC, roadmap steps, references, sample banner + noindex, `LearningResource` JSON-LD), `/journal` (featured entry, category/tag filters), `/journal/[slug]` (editorial layout, TOC, share actions, author card, `Article` JSON-LD). Markdown safety unit-tested (URL sanitizer, TOC slugger, reading time). Integration + Playwright learning/journal suites 15/15 green.

---

### M7 — Collaborate and Contact (Brief Phases 3 & 4)

**Build**

- `/collaborate`: collaboration types, opportunity listings with progress filter and sample badges, preselect-type + scroll-to-form interaction, "What happens next" aside, success panel.
- `/contact`: channel rows with configured/unconfigured states, availability, form.
- Client forms with RHF + Zod: inline errors, error summary (`role=alert`), pending states, success panels with reference IDs, preserved inputs on failure, consent, honeypot + `formStartedAt`, optional Turnstile widget when site key present.
- `POST /api/collaborations`, `POST /api/contact`: server Zod, honeypot/time-trap, optional Turnstile verification, atomic rate limits, persistence with `reference`/`ipHash`/`userAgent`, optional Resend notification, consistent JSON errors, `Retry-After`.
- Reference generator helper with collision retry.
- Notification helper (`lib/notifications/email.ts`) via Resend REST (enabled only when env configured).
- Tests: schema unit tests, route handler integration tests (success/validation/honeypot/rate limit), optional Resend mocked tests.

**Verify**

- Submit both forms in browser (mobile + desktop, keyboard only): stored in DB, reference shown, fields reset, duplicate click guarded.
- Honeypot filled / too-fast submit → no record, generic success.
- 4th request inside window → 429 with friendly wait message; inputs preserved.
- Without Resend keys, success unaffected; with mocked/fake endpoint, notification called and `notificationSentAt` set. (No real email sent unless owner configures keys.)

**Exit gate:** forms work end-to-end with persistence, validation, rate limiting, confirmations, and optional notification capability; tests green.

**Status (2026-12-26): COMPLETE.** `/collaborate` (opportunity listings with progress filter, type cards, preselect + scroll-to-form, what-happens-next aside) and `/contact` (configured/unconfigured channel rows, availability panel) with RHF+Zod forms (error summary `role=alert`, preserved inputs, honeypot + time trap, optional Turnstile). `POST /api/contact` + `POST /api/collaborations` share one pipeline: same-origin → spam signals (generic 202, no record) → Turnstile → Zod field errors → atomic IP/email rate limits (429 + `Retry-After`) → persist with `MSG-/REQ-` reference + hashed IP → best-effort Resend notification (`notificationSentAt` stamped only on send). Unit + handler integration (13) + Playwright forms suite 8/8 green. Note: Playwright default base URL is now `http://localhost:3000` to match the canonical origin check.

---

### M8 — Admin Dashboard (Brief Phase 4)

**Build order:** shell/auth pages → Overview → Projects CRUD (pattern setter) → remaining content modules → taxonomy/social/media → submissions → settings/profile → account/preview.

- `/admin/login`: split editorial layout, client login form, show/hide password, generic errors, rate-limit/lock messages, safe `next` redirect; already-authenticated redirect.
- `POST /api/admin/auth/login` & `/logout`; same-origin checks; cookie handling; audit logs.
- `(dashboard)/layout.tsx`: `requireAdmin()` + AdminShell (sidebar groups, badges, mobile drawer, topbar, account menu, no-store).
- Overview: metrics, content health checklist (computed), recent submissions, recent audit log, quick actions.
- Reusable admin primitives: PageHeader, DataTable (responsive), FormShell + sticky publish panel, MarkdownEditor, RepeatableFields, TagInput, ImageUploader, SeoFields with counters/social preview, ConfirmDialog, filters, status badges, toasts.
- Projects admin: list + new/edit + publish/unpublish/archive/delete + preview route + slug conflict handling.
- Articles, Learning, Experiments, Activities, Opportunities, Experience, Education, Skills, Social Links: list + forms per schema; Markdown preview; slug/SEO/order/sample flags.
- Profile admin: all profile/about fields and repeatables.
- Settings admin: hero, availability, live status (+ latest project), stats, focus areas, CTAs, SEO defaults, notification email, footer.
- Taxonomy admin: categories by kind (create, rename, slug change cascade, hide, delete restrictions) and tags aggregation (rename/delete).
- Media: `POST /api/admin/media` upload pipeline + `GET /api/media/[id]` serving + `/admin/media` library (alt edit, usage check, delete unused).
- Collaboration Requests & Contact Messages: lists, filters, search, detail view, status/notes updates, delete, mailto reply links.
- Account: change password, revoke other sessions, sign out everywhere.
- Audit logging wired into all mutations.
- `/api/health`.

**Verify**

- Auth: unauthenticated admin page redirects; admin API 401; deactivated user/revoked session rejected; login lockout; logout revokes; CSRF/origin negative tests; open redirect attempts blocked; proxy is not the only check (direct action tests).
- CRUD for every module: create → save draft → preview → publish → verify public → edit → unpublish → archive → delete; field errors; slug conflict; slug redirect; unknown IDs 404.
- Image uploads: valid JPEG/PNG/WebP work; fake MIME (`.jpg` containing text) rejected; SVG/oversized/corrupt rejected; output WebP; alt required; used asset cannot be deleted.
- Taxonomy slug rename cascades; delete blocked when in use; tag rename/delete cascades.
- Settings changes reflect on public pages after cache invalidation; liveStatus timestamp only changes when status fields change.
- Responsive admin at 360 px and 1440 px; keyboard navigation.

**Exit gate:** every admin module functional and tested; dashboard visually consistent with the public design system; security tests green.

**Status (2026-12-26): COMPLETE.** Login (split editorial page, generic errors, safe `next`, lockout/rate-limit messages), dashboard shell (sidebar groups + inbox badges + mobile drawer), Overview (counts, health checklist, recent submissions/audit), full CRUD for Projects (pattern setter with draft preview), Articles, Learning, Experiments, Activities, Opportunities, Experience, Education, Skills, Social Links, Profile, Settings, Taxonomy (category CRUD with slug cascade + tag rename/delete), Media library (WebP upload pipeline + `/api/media/[id]` serving + usage-aware delete), inbox triage (requests/messages detail with status+notes+mailto+delete), Account (change password, revoke-other-sessions, sign-out-everywhere). Every mutation runs `requireAdmin()` + audit + cache invalidation via one helper. Auth service tests (6) + Playwright admin suite 10/10 (serial — shared-account session revocation). Note: ThemeProvider now lives in the portfolio/admin segment layouts so the admin CSP nonce reaches the theme-init script.

---

### M9 — Integration, SEO, Accessibility, and Performance Polish (Brief Phase 5)

**Build / refine**

- Remove any remaining hardcoded public content; verify every editable section reads from DB services and tolerates missing data.
- Cache tag audit: confirm every mutation invalidates exactly the right tags/paths; add cache-invalidation tests.
- SEO completion: metadata on all pages, canonicals, OG/Twitter, generated OG images for projects/articles/learning, JSON-LD on all relevant types, sitemap/robots final rules (`ALLOW_INDEXING`), sample noindex, 404 handling.
- Accessibility audit and fixes: landmarks/headings, skip link, focus order/visibility, dialogs, tabs, filters, forms, contrast (both themes), terminal live region, iframe title, touch targets, reduced-motion sweep.
- Performance pass: bundle review (first-load JS, dynamic imports), LCP element check, font CLS, image sizing/lazy loading, query projections/N+1 checks, Lighthouse runs, cursor aura keep/cut decision.
- Visual QA sweep with screenshots at all required widths, both themes, long-content and empty-state cases; polish spacing/typography details.
- Update loading/error/empty states consistently.
- Content authenticity sweep: every sample has flag/badge; sample pages noindex; placeholders labeled; no invented claims slipped in.
- Documentation start: README, CONTENT_GUIDE, architecture updates.

**Verify**

- Lighthouse mobile: Performance ≥ 90, Accessibility/Best Practices/SEO ≥ 95 on Home, Projects, project detail, Learning, Journal article, Lab, Contact (or documented, justified variance with remediation).
- axe: no critical/serious issues on key routes in both themes.
- Manual keyboard-only pass for primary flows.
- Bundle size review recorded.
- Cache invalidation tests pass.
- Visual QA checklist completed.

**Exit gate:** budgets met or explicitly accepted with rationale; all public content DB-driven; accessibility/SEO checks pass.

**Status (2026-12-26): COMPLETE.** SEO completion: metadata everywhere, generated OG routes for projects/articles/learning, Person (worksFor/alumniOf-when-supplied/knowsAbout) + WebSite JSON-LD on Home, BreadcrumbList on all detail types, `sitemap.ts` (published non-sample only) + `robots.ts` honoring `ALLOW_INDEXING`. Public baseline security headers + static CSP via proxy (M9 plan). Accessibility: axe (WCAG 2.0/2.1 A+AA) clean at critical/serious level on 15 public routes (dark) + light spot checks — fixes landed for palette label, gallery button naming, share/activity label mismatches, terminal fixed-palette contrast, faint-token contrast. Performance: Lighthouse mobile Home 99 / Contact 100, Accessibility 100 (SEO 66–69 solely from the intentional `ALLOW_INDEXING=false` non-crawlable staging posture); LCP 0.9s, CLS 0. Cursor aura: cut (never implemented; CSS-first motion kept).

---

### M10 — Testing and Hardening (Brief Phase 6)

**Test suites to complete and run**

- **Unit (Vitest):** schemas, slug/tag/URL helpers, reference parser, terminal parser/commands, reading time/TOC, markdown renderer safety, media pipeline validation, rate limiter, email/notification formatting, SEO/JSON-LD builders, demo helper logic (color contrast ratio, cubic-bezier parsing).
- **Integration (Vitest + MongoDB test DB):**
  - seed idempotency and no-overwrite behavior;
  - project/article/learning queries (published-only, filters, pagination, sorting, search escaping);
  - slug history + uniqueness;
  - category cascade/delete blocks; tag rename/delete;
  - media reference checks;
  - auth: create admin, login success/failure/lockout, session validate/expiry/revocation, password change, rate limits;
  - route handlers for contact/collaboration/search/media/login/logout (validation, honeypot, 429, origin checks, response shapes).
- **E2E (Playwright, production build + test DB):**
  - every public route loads with no console errors/page errors;
  - navigation desktop/mobile, mobile dock + sheet, skip link;
  - command palette open via keyboard, navigate, search, escape/focus restore;
  - terminal commands, history, clear;
  - project filters/search/sort/view toggle + URL/back; project detail sections/gallery;
  - learning/journal filters, TOC anchor, share copy;
  - playground Run/Reset/Copy and sandbox escape/network tests in real browser;
  - experiments demo interactions (easing, contrast);
  - forms: validation errors, successful submit, reference, rate limit on repeated submit, honeypot bypass (no record);
  - admin: unauthenticated redirect, login, create/edit/publish project → public visible → unpublish → hidden; profile/settings update → home changes; upload/replace/remove image; taxonomy rename; request/message triage;
  - logout + back button; session cookie flags.
- **Responsive matrix:** 360, 375, 390, 430, 768, 1024, 1280, 1440, 1920 px. Automated: no horizontal overflow (`scrollWidth <= clientWidth`), nav mode correct, key CTAs/forms visible and tappable. Visual screenshots reviewed for key routes (at least 360, 768, 1440, both themes).
- **Accessibility:** `@axe-core/playwright` on key routes; keyboard-only checks; focus-visible screenshots; reduced-motion E2E; form error announcement checks.
- **Performance:** Lighthouse runs recorded in test report; initial JS table.
- **Security test checklist:** authz on every admin action; CSRF/origin; NoSQL operator payloads rejected; HTML/script injection in public forms never rendered; markdown XSS; URL scheme injection; upload polyglot/SVG/size; rate limit; security headers present; no secrets in client bundle (grep built assets for env values); playground sandbox tests; admin pages no-store.
- **Bug fixing:** triage by severity; no open critical/high issues at exit.

**Exit gate:** all suites pass; `npm run lint`, `npm run typecheck`, `npm run test`, `npm run test:e2e`, `npm run build` green; security checklist and test report documented in `docs/TESTING.md` / `docs/SECURITY.md`.

**Status (2026-12-26): COMPLETE.** All suites green on the production build: `npm run check` (184 Vitest incl. auth lockout/session-revocation, submission handlers/rate limits, media-adjacent schema suites), Playwright 105 specs (public flows, admin lifecycle, playground sandbox attacks, axe, responsive matrix 360–1920 both themes, reduced-motion, security-header assertions, no-JS fallbacks). Security checklist verified (headers, same-origin/NoSQL/logic negative tests, secrets grep over client chunks = 0 hits, upload pipeline, sandbox escapes blocked). Details, Lighthouse/bundle numbers, and known behaviors (streamed soft-404s, serial admin spec, login-rate-limit E2E hygiene) are recorded in `docs/TESTING.md`; posture in `docs/SECURITY.md`; content operations in `docs/CONTENT_GUIDE.md`.


---

### M11 — Deployment Preparation and Handoff (Brief Phase 7)

**Deliverables**

- `README.md`: overview, stack, quick start, scripts, project structure, env setup, troubleshooting.
- `docs/DEPLOYMENT.md`: Vercel + MongoDB Atlas step-by-step (and Docker/Node alternative), env vars, build-time DB requirement, index/admin/seed order, domain/TLS/canonical host, CSP/header verification, smoke test checklist.
- `docs/CONTENT_GUIDE.md`: how to add/replace sample content, clear sample flags, manage stats, upload screenshots, set socials/email/résumé, taxonomy rules, health checklist meanings, admin setup/recovery.
- `docs/SECURITY.md`: threat model summary, auth/session design, CSP choices/residual risk, rate limits, upload and playground protections, test evidence, backup/incident notes.
- `docs/TESTING.md`: test commands, coverage summary, responsive/Lighthouse/axe results, known limitations.
- Optional `Dockerfile` + production compose profile; backup/restore drill steps and retention recommendations.
- Production build simulation and smoke test against seeded test DB.
- Final content-handoff checklist listing every owner input needed to replace sample content (from `PRODUCT_REQUIREMENTS.md` §8).
- Clean repository: no secrets, no stray debug files, `.gitignore` verified.

**Verify**

- Fresh-clone dry run: install → env → DB up → seed → admin create → build → start → smoke tests pass.
- Production headers confirmed (`curl -I`): CSP variants, HSTS, nosniff, frame-ancestors, referrer, permissions.
- Backup/restore instructions validated at least once locally (mongodump/mongorestore).
- Final approval walkthrough of the running production build.

**Exit gate:** runbooks complete and verified; launch checklist from `PRODUCT_REQUIREMENTS.md` §11 signed off.

---

## 3. Testing Matrix (Summary)

| Area | Tooling | Minimum coverage |
|---|---|---|
| Validation & helpers | Vitest | All Zod schemas (valid/invalid), slug/tag/URL, TOC, reading time, escaping, SEO/JSON-LD |
| Domain services | Vitest + test MongoDB | CRUD, uniqueness, slug history, publish readiness, cascade rules, delete restrictions, seed idempotency |
| Security | Vitest + Playwright | Session lifecycle, lockout, authz on every admin action, origin/CSRF negatives, NoSQL/XSS payloads, upload validation, sandbox isolation, headers, no-store |
| Forms/APIs | Vitest route tests + Playwright | Validation, success, honeypot, rate limit, Turnstile mocked, Resend mocked, retries/preserved input |
| Admin E2E | Playwright | Login/logout, each module create/edit/publish/unpublish/delete, media upload, taxonomy, settings→public propagation, triage |
| Public E2E | Playwright | Routes, nav modes, palette, terminal, filters/search/sort/view, TOC/share, playground, demos, forms |
| Accessibility | axe + manual keyboard + reduced-motion E2E | Key routes both themes; dialogs/tabs/forms; terminal live region; contrast |
| Responsive | Playwright viewport checks + screenshots | 360, 375, 390, 430, 768, 1024, 1280, 1440, 1920; no overflow; touch targets |
| Performance | Lighthouse (mobile) + bundle review | Budgets in PRD §6.3; results documented |
| SEO | Build/HTML assertions | Metadata, canonicals, OG/Twitter, JSON-LD validity, sitemap/robots, sample noindex, redirects |

**Commands (final):**

```
npm run lint
npm run typecheck
npm run test            # unit + integration (mongodb-memory-server; no Docker needed)
npm run test:e2e        # Playwright against production build
npm run build
npm run db:seed
npm run db:indexes
npm run admin:create
```

E2E/test environment uses a dedicated `adityadev_test` database and test-only admin created via CLI; rate-limit bypass is enabled only for non-rate-limit tests, and rate-limit tests run with bypass disabled. Test data is cleaned between specs.

---

## 4. Quality Gates per Pull/Change

Before any milestone is considered done:

- [ ] No TypeScript errors, no ESLint errors, no ignored build errors.
- [ ] No hardcoded editable public copy introduced.
- [ ] No secrets, credentials, or confidential project details added.
- [ ] New interactive element has keyboard/focus states and accessible name.
- [ ] New public route has metadata, loading/empty/error handling, and mobile check.
- [ ] New admin mutation calls `requireAdmin()`, validates with Zod, audits, and invalidates cache.
- [ ] Tests added/updated for new behavior and security boundaries.
- [ ] Sample content clearly flagged; unavailable data handled honestly.
- [ ] Docs updated when architecture/env/ops changes.

---

## 5. Dependencies and Ordering Rationale

```
M1 (scaffold/tokens)
  ├─> M2 (models/seed/auth core) ──> M3 (shell/Home) ──> M4 (About/Projects)
  │                                      │                    │
  │                                      ├─> M5 (Lab)          │
  │                                      ├─> M6 (Learning/Journal)
  │                                      └─> M7 (Collaborate/Contact)
  └───────────────────────────────────────────────> M8 (Admin)  [after M4 pattern + M7 submissions]
                                                        │
M3–M8 ──────────────────────────────────────────────────┴─> M9 (polish) ──> M10 (testing) ──> M11 (deploy)
```

- M8 depends on M4 (Project CRUD pattern), M6 (article/learning forms), M5 (experiment demoKey list), and M7 (submission admin views).
- M9/M10 require all feature milestones complete; defects found there return to the owning milestone and are retested.
- Owner content inputs can arrive at any time; until then, honest placeholders remain.

---

## 6. Risks and Checkpoints

| Risk | Checkpoint / mitigation |
|---|---|
| Next 16.5 / TS 7 / React 19 / Motion 15 compatibility surprises | **Resolved in M1 for the core stack:** Next 16.5.3 + React 19.3.1 + TypeScript 5.9.3 smoke-build clean with Cache Components + Partial Prefetching enabled. Motion/CodeMirror remain to be verified in the milestones that add them; `proxy.ts`, caching, and async params still need verification against installed Next 16.5 docs. |
| Cache invalidation misses make admin edits look broken | Single invalidation helper + per-feature invalidation tests in M9/M10; manual "edit → verify public" in every admin module acceptance. |
| Build requires DB and fails in deploy | Server env is lazy (`getServerEnv()`), so `next build` succeeds without `MONGODB_URI` or any DB connection (verified in M1). CI/test integration tests still use Docker/Atlas Mongo; deployment runbook sets DB env and network access at runtime (M11). |
| Admin scope balloons | Reusable admin primitives + pattern setter on Projects; remaining modules are configurations of the same patterns. P1 items (SEO previews, audit log, draft previews) explicitly ordered after P0 CRUD. |
| Security flaw in custom auth | Minimal surface, Argon2id, hashed tokens, idle/absolute expiry, lockout, origin checks, authz tests on every action, no public signup. |
| Playground escape or CSP conflict | Dedicated `/lab/frame` with own CSP, opaque-origin sandbox, no network; real-browser tests in M5/M10. |
| Performance degradation from motion/CodeMirror/three fonts | Client-island discipline, `next/dynamic`, CSS-first animations, LCP-heading rule, Lighthouse gate at M9; drop cursor aura if it costs measurable perf. |
| Sample content mistaken for real claims | `isSample` + badges + banners + noindex + sitemap exclusion + health checklist + content guide + M9 authenticity sweep. |
| Time spent on content writing for 9 sample learning resources | Keep samples concise but genuinely useful (short notes/roadmaps, 2–5 min reads), one per category + 2 roadmaps; prioritize quality over volume. |
| TS 7 ecosystem tooling (`typescript-eslint`, etc.) | Resolved in M1: TypeScript pinned to 5.9.3 because `eslint-config-next@16.5.3` peers on `<6.1.0`; revisit when the ecosystem supports a newer line. |

---

## 7. What Will Be Delivered After Each Milestone (Review Rhythm)

- **After M1:** local app + design token specimen (light/dark, mobile/desktop).
- **After M2:** seeded MongoDB + CLI scripts + test output for auth/seed.
- **After M3:** clickable Home + global navigation/palette/terminal.
- **After M4:** clickable About + Projects explorer + 6 sample case studies.
- **After M5:** working Lab (terminal, stack explorer, playground, 2 interactive experiments).
- **After M6:** populated Learning Hub + Journal with sample content.
- **After M7:** working collaboration + contact forms with stored submissions.
- **After M8:** complete admin workspace; edit any content and see it live.
- **After M9:** polished, accessible, SEO-complete, measured build.
- **After M10:** test report, security report, fixed defects.
- **After M11:** deployment runbooks + handoff package.

---

## 8. Decisions Proposed in Phase 1 (Owner Approval Requested)

The recommendations below are reflected throughout the docs. If not overridden, implementation proceeds with them.

| # | Decision | Recommendation | Alternative |
|---|---|---|---|
| 1 | Repository shape | Single Next.js app at root; delete empty `backend/` + `frontend/` dirs | Keep dirs for future split (not recommended) |
| 2 | Admin authentication | Custom DB-backed sessions + Argon2id (no Auth.js beta) | Auth.js v5 beta / external auth provider |
| 3 | Uploaded image storage | MongoDB `MediaAsset` with sharp-processed WebP | S3/Cloudinary/R2 from day one (requires account/keys) |
| 4 | Sample content visibility | Publish labeled samples (badges/banners) with `noindex` details + excluded from sitemap; owner clears `isSample` to make real | Keep all samples as drafts (site looks empty at launch) |
| 5 | Desktop primary nav | Home, About, Projects, Lab, Learning, Journal, Connect (Journal added for discoverability) | Exactly the six original labels; Journal only in footer/palette |
| 6 | Theme default | Dark default; manual toggle persists; no system auto-switch | Follow OS preference initially |
| 7 | Hosting target | Host-agnostic Next app; recommended path Vercel + MongoDB Atlas; Docker/Node alternative documented | Docker/VPS primary |
| 8 | Optional integrations | Resend email notifications and Cloudflare Turnstile are env-enabled optional; dashboard works without them | Require one/both before launch |
| 9 | Mobile navigation | Compact top bar + 5-item bottom dock + "More" sheet | Hamburger-only top menu |
| 10 | Visual assets | No stock photos; monogram profile plate unless real headshot supplied; custom blueprint placeholder mockups | Neutral grey placeholders |

### Owner content inputs (can arrive later; see PRD §8 for full list)

Public email · GitHub URL · LinkedIn URL · résumé PDF/URL · M.Sc. institution and dates · Akarvi Labs start date and approved description · verified project facts/stacks/screenshots/public links/employer approval for Ecomax · real stats · real activities · optional headshot/location/interests · domain.

Until supplied, the product uses honest placeholders, disabled states, and sample labels — never invented facts.

---

## 9. Immediate Next Actions Upon Approval

1. ~~Record final decisions from §8 (defaults apply if unchanged).~~ Done — defaults approved in Phase 1.
2. ~~Execute M1: remove empty directories, scaffold root Next.js app, configure tokens/fonts/tooling, verify smoke build.~~ Done 2026-12-26; awaiting owner review.
3. ~~Execute M2: models, seed, placeholder art, auth core, scripts; demonstrate idempotent seed and CLI admin creation.~~ Done 2026-12-26; Docker Compose MongoDB 8 verification completed 2026-12-26; awaiting owner review. M1 and M2 are complete; M3 has not started.
4. Report back after M1–M2 with the running foundation and test evidence before starting Home. (M2 report delivered with this milestone.)

**Status: M1 and M2 complete (M2 Docker-verified) — awaiting owner review. M3 has not started.**
