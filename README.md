# ADITYA.DEV

The digital workspace of **Aditya Bapusaheb Chaudhari** — a portfolio, developer lab, learning hub, journal, collaboration hub, and secure admin dashboard built as one full-stack Next.js application.

> **Current state — M10 complete (2026-12-26).** The full workspace ships: public
> Home/About/Projects/Lab/Learning/Journal/Contact/Collaborate, the sandboxed
> playground + interactive demos, both public submission APIs with spam/rate-limit/
> notification plumbing, and the complete admin dashboard (content CRUD, taxonomy,
> media library, inbox triage, account security). Verified with `npm run check`
> (184 Vitest tests), the full Playwright suite (67+ specs incl. axe + responsive
> matrix), production build, and Lighthouse (mobile: Performance 99–100,
> Accessibility 100). While `ALLOW_INDEXING=false`, metadata keeps every page out
> of search indexes (robots disallow-all + empty sitemap). Next: **M11 deployment
> preparation** (production env/Atlas, domain, hosting) — see
> `docs/IMPLEMENTATION_PLAN.md`.

---

## Stack

| Layer         | Choice (locked in `package.json`)                                                                                                                                |
| ------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Framework     | **Next.js 16.5.3** — App Router, Turbopack, Cache Components + Partial Prefetching enabled, React Compiler off                                                   |
| UI runtime    | **React 19.3.1** / React DOM 19.3.1                                                                                                                              |
| Language      | **TypeScript 5.9.3**, `strict` (pinned because `eslint-config-next@16.5.3` peers on TypeScript `<6.1.0`)                                                         |
| Styling       | **Tailwind CSS 4.3.5** via `@tailwindcss/turbopack`, semantic CSS custom properties, CVA + `tailwind-merge` + `clsx`                                             |
| Type          | Instrument Serif (display), Manrope (UI/body), JetBrains Mono (technical) — self-hosted through `next/font/google`                                               |
| Primitives    | Radix Dialog + Tabs, Lucide icons, `next-themes` (manual light/dark), Sonner toasts                                                                              |
| Data          | **MongoDB** with **Mongoose 9.13.6** (`sanitizeFilter`, `strictQuery`, buffering off, 5 s server selection / 10 s connect timeouts)                              |
| Validation    | **Zod 4.6.7** — shared primitives and per-feature input/query schemas                                                                                            |
| Auth          | **`@node-rs/argon2` 2.2.2** (Argon2id), SHA-256-hashed session tokens, HttpOnly cookie, MongoDB-backed sessions, lockout + rate limits                           |
| Media / seed  | **`sharp` 0.35.6** (WebP upload pipeline + placeholder art), **`slugify` 1.6.9**, **`@inquirer/prompts` 10.0.2** (hidden password prompts)                       |
| Tooling       | **`tsx` 4.23.16** (scripts), **Vitest 5.1.2** (unit + integration with `mongodb-memory-server` 12.1.0), Playwright 1.66.1, ESLint 10, Prettier 3                 |
| Planned (M3+) | Motion (only if justified for complex layout/filter transitions; CSS-first per DESIGN_SYSTEM v2.1), React Hook Form, CodeMirror — installed with their milestone |

Runtime deps added in M2 and why:

- `@node-rs/argon2` — prebuilt Argon2id hashing for admin passwords; no native compile step.
- `sharp` — converts uploaded raster images to bounded WebP and renders the checked-in placeholder mockups.
- `slugify` — deterministic slug normalization shared by validation and seed data.
- `@inquirer/prompts` — interactive CLI with hidden password masked prompts for `admin:create` / `admin:reset-password`.

Dev deps added in M2: `tsx` (run TypeScript CLI scripts with `--conditions=react-server`), `mongodb-memory-server` (isolated real-MongoDB integration tests; binary cached at `~/.cache/mongodb-binaries`, no Docker needed).

---

## Requirements

- **Node.js ≥ 20.19** (developed and verified on Node 24.22)
- **npm** (the committed `package-lock.json` is the source of truth)
- **MongoDB 8** — Docker Compose for local development (`docker-compose.yml`), or a MongoDB Atlas connection string. Integration tests use `mongodb-memory-server` and need no Docker daemon.
- A Chromium-based browser for Playwright (`PLAYWRIGHT_CHANNEL=chrome`) or Playwright's bundled Chromium.

---

## Quick start

```bash
npm install
cp .env.example .env.local     # defaults work for local Docker MongoDB
npm run db:up                  # MongoDB 8 on 127.0.0.1:27017 (Docker Compose)
npm run db:ping                # verify connectivity
npm run db:seed                # idempotent sample/settings content (96 docs)
npm run admin:create           # interactive; hidden password prompt
npm run dev                    # http://localhost:3000
```

The public specimen and `next build` still work **without** a database or credentials. The database scripts load `.env.local` first, then `.env` (never overwriting variables already set in the shell), and run server modules with `tsx --conditions=react-server`.

Production-style run:

```bash
npm run build
npm start
```

> `.env` / `.env.local` are never committed. The repository's `.gitignore` excludes every `.env*` file except `.env.example`.

### Using MongoDB Atlas instead of Docker

Set `MONGODB_URI=mongodb+srv://<user>:<password>@<cluster-host>/<optional-db>` and `MONGODB_DB_NAME=adityadev` in `.env.local` (or the host's environment variables). Use a least-privilege database user with read/write access to only this database. `MONGODB_DB_NAME` always selects the database, even when the SRV URI includes a path. Never run `db:seed` against production unless you intentionally set `ALLOW_PRODUCTION_SEED=true`.

---

## Scripts

| Script                          | What it does                                                                                            |
| ------------------------------- | ------------------------------------------------------------------------------------------------------- |
| `npm run dev`                   | Start the Next.js dev server (Turbopack)                                                                |
| `npm run build`                 | Production build (type-checked; Cache Components enabled; no DB required)                               |
| `npm start`                     | Serve the production build                                                                              |
| `npm run lint`                  | ESLint over the repository (`lint:fix` applies safe fixes)                                              |
| `npm run typecheck`             | `tsc --noEmit`                                                                                          |
| `npm run test`                  | Vitest unit + integration tests, single run (`test:watch` for watch mode)                               |
| `npm run test:e2e`              | Playwright smoke tests against the production build                                                     |
| `npm run format`                | Prettier write, including Tailwind class sorting (`format:check` in CI)                                 |
| `npm run check`                 | `lint` → `typecheck` → `test`                                                                           |
| `npm run db:up`                 | `docker compose up -d mongo`                                                                            |
| `npm run db:down`               | `docker compose down` (keeps the `adityadev-mongo-data` volume)                                         |
| `npm run db:logs`               | Follow MongoDB container logs                                                                           |
| `npm run db:ping`               | Connect, ping, disconnect; safe readable failure message, non-zero exit on error                        |
| `npm run db:seed`               | Idempotent seed; runs `createIndexes()` first, then `$setOnInsert` upserts. Accepts `-- --only=<group>` |
| `npm run db:indexes`            | Create/update every declared model index via `Model.createIndexes()` (non-destructive)                  |
| `npm run admin:create`          | Interactive owner/admin creation with hidden password prompt (`-- --email=… --name=…` optional)         |
| `npm run admin:reset-password`  | Rotate a password, clear lockout, revoke all sessions (`-- --email=…` optional)                         |
| `npm run generate:placeholders` | Regenerate the checked-in blueprint placeholder WebPs under `public/images/`                            |

**Seed groups** (`--only=` accepts a comma-separated list): `categories`, `profile`, `settings`, `social`, `skills`, `experience`, `education`, `projects`, `activities`, `articles`, `learning`, `experiments`, `collaboration`.

**E2E browsers:** install once with `npx playwright install chromium`, or reuse an installed Chrome with `PLAYWRIGHT_CHANNEL=chrome npm run test:e2e`. The Playwright `webServer` builds and starts the app unless a server is already listening at `PLAYWRIGHT_BASE_URL` (default `http://localhost:3000`, matching the canonical origin the same-origin checks compare against). The admin E2E suite expects a seeded local admin: create one with `npm run admin:create` (the suite uses `admin@test.local` — override in `tests/e2e/admin.spec.ts` if yours differs) and runs serially because its account test revokes other sessions.

---

## Environment variables

Copy `.env.example` to `.env.local` and adjust. Never commit real values.

| Variable                         | Scope  | Required                     | Notes                                                                                          |
| -------------------------------- | ------ | ---------------------------- | ---------------------------------------------------------------------------------------------- |
| `NEXT_PUBLIC_SITE_URL`           | Both   | Yes (defaults to localhost)  | Canonical origin for metadata and absolute URLs; must be `http(s)://…`                         |
| `ALLOW_INDEXING`                 | Server | No — default `false`         | Staging stays `noindex`; final robots/sitemap wiring lands in M9                               |
| `MONGODB_URI`                    | Server | Yes from M2                  | `mongodb://…` or `mongodb+srv://…`; validated lazily, so `next build` needs no database        |
| `MONGODB_DB_NAME`                | Server | No — default `adityadev`     | Database name override (required for clarity with Atlas SRV URIs)                              |
| `IP_HASH_SECRET`                 | Server | Yes in production            | Random ≥ 32 chars; dev fallback exists outside production; placeholders rejected in production |
| `TRUST_PROXY_HEADERS`            | Server | Prod behind proxy            | Trust `x-forwarded-for` for client IP                                                          |
| `RESEND_API_KEY`                 | Server | Optional                     | Enables admin email notifications when set (used from M7)                                      |
| `NOTIFY_FROM_EMAIL`              | Server | With Resend                  | Verified sender address                                                                        |
| `ADMIN_NOTIFICATION_EMAIL`       | Server | Optional                     | Fallback notification recipient                                                                |
| `TURNSTILE_SECRET_KEY`           | Server | Optional                     | Cloudflare Turnstile server verification                                                       |
| `NEXT_PUBLIC_TURNSTILE_SITE_KEY` | Client | Optional                     | Renders the Turnstile widget when paired with the secret                                       |
| `RATE_LIMIT_BYPASS`              | Server | No — must be `false` in prod | Local/E2E convenience only; rejected when `NODE_ENV=production`                                |
| `ALLOW_PRODUCTION_SEED`          | Seed   | No — leave unset/false       | `db:seed` refuses `NODE_ENV=production` unless this is exactly `true`                          |

**How env access is structured**

- `src/lib/env.ts` — browser-safe public variables only (`NEXT_PUBLIC_*`), parsed once at import time so Next.js can inline them.
- `src/lib/env.server.ts` — imports `server-only`; `getServerEnv()` validates and freezes server variables lazily on first use. Errors list field names and guidance but never raw values. Production requires a real `IP_HASH_SECRET` and rejects `RATE_LIMIT_BYPASS=true`.
- Standalone `tsx` scripts import server modules with `--conditions=react-server` so `server-only` resolves as a no-op outside Next.js. Scripts load env through `scripts/lib/script-env.ts` (existing process env wins over `.env.local`, which wins over `.env`).
- Vitest aliases `server-only` to `tests/stubs/server-only.ts`.

---

## Project structure (through M2)

```text
.
├── docs/                            # Product, design, architecture, schema, flows, plan
├── public/images/
│   ├── projects/                    # 6 blueprint "PLACEHOLDER MOCKUP" WebPs
│   ├── experiments/                 # 3 experiment placeholder WebPs
│   └── og/placeholder-og.webp       # Default OG placeholder
├── scripts/
│   ├── db-ping.ts                   # Connectivity check
│   ├── seed.ts                      # Seed CLI (loads env, enforces production guard)
│   ├── seed/run.ts                  # Seed engine: groups, args, guard, runSeed()
│   ├── seed/data/*.ts               # Honest sample content (96 docs total)
│   ├── sync-indexes.ts              # db:indexes CLI
│   ├── create-admin.ts              # admin:create CLI (hidden prompts)
│   ├── reset-admin-password.ts      # admin:reset-password CLI
│   ├── generate-placeholders.ts     # Regenerates checked-in placeholder WebPs
│   └── lib/script-env.ts            # Next-like .env.local → .env loader
├── src/
│   ├── app/                         # M1 root shell + temporary specimen at `/`
│   ├── components/                  # M1 design-system components (unchanged)
│   ├── config/
│   │   ├── auth.ts                  # Cookie name, TTLs, lockout thresholds, password bounds
│   │   ├── content.ts               # Enums shared by models/schemas (statuses, kinds…)
│   │   ├── limits.ts                # Rate-limit scopes + page sizes
│   │   ├── demo-registry.ts         # Static allowlist of experiment demo keys
│   │   └── icons.ts                 # Curated icon key map
│   ├── features/
│   │   ├── auth/                    # password, token, session, cookies, audit, service, require-admin
│   │   ├── taxonomy/                # categories CRUD + usage + cascade/delete guards
│   │   ├── profile/, settings/, social-links/, skills/, experience/, education/
│   │   ├── projects/, activities/, articles/, learning/, experiments/
│   │   ├── collaboration/           # opportunities + request intake/admin
│   │   ├── contact/                 # message intake/admin
│   │   ├── media/                   # upload/process/store/alt/delete guard/reference scan
│   │   └── shared/                  # slug/date/error helpers, mappers, query parsing, submission refs
│   ├── lib/
│   │   ├── db/mongodb.ts            # Cached connection, health, safe errors, index sync
│   │   ├── cache/                   # cachedPublic, CACHE_TAGS, invalidateContent + tag helpers
│   │   ├── rate-limit/              # Mongo fixed-window limiter + client IP extraction
│   │   ├── security/                # origin, headers/CSP, request hashing, spam, turnstile
│   │   ├── markdown/                # word count, reading time, slugger/TOC, plain text
│   │   ├── media/                   # sharp image pipeline + size/url helpers
│   │   ├── validation/              # Zod primitives (slug, URL, SEO, ImageRef…) + rules
│   │   ├── env.ts, env.server.ts, errors.ts, constants.ts, reference.ts, serialization.ts, utils.ts
│   ├── models/                      # 20 Mongoose models + shared field helpers + ALL_MODELS registry
│   ├── types/common.ts              # Shared DTO types
│   └── proxy.ts                     # Optimistic admin cookie gate + admin CSP/headers (no DB)
├── tests/
│   ├── unit/                        # 6 files: env, errors, utils, validation/markdown, auth primitives, media
│   ├── integration/                 # 8 files: db, db-failure, models, seed, auth, rate-limit, bypass, services
│   ├── helpers/mongo.ts             # Isolated MongoMemoryServer per test file + env setup
│   ├── e2e/foundation.spec.ts       # M1 Playwright smoke tests
│   └── stubs/server-only.ts         # Vitest alias stub
├── docker-compose.yml               # mongo:8.0, loopback port, named volume, healthcheck
├── .env.example
├── next.config.ts / eslint.config.mjs / .prettierrc.json / vitest.config.mts / playwright.config.ts
└── package.json
```

---

## Database infrastructure

`src/lib/db/mongodb.ts` (server-only) exports:

- `connectDB()` — one shared connection promise cached on `globalThis` so hot reloads and warm invocations reuse the pool. Reads validated env via `getServerEnv()`, sets `sanitizeFilter` + `strictQuery`, and connects with `bufferCommands: false`, `maxPoolSize: 10`, `minPoolSize: 0`, `serverSelectionTimeoutMS: 5000`, `connectTimeoutMS: 10000`, and `autoIndex` only outside production. A rejected promise is cleared so later calls can retry. Failures become a typed `AppError` (`code: "DB_UNAVAILABLE"`, `status: 503`) with credentials scrubbed.
- `disconnectDB()` — closes the connection and clears the cache (scripts/tests).
- `getDatabaseStatus()` — `disconnected | connected | connecting | disconnecting | unknown`.
- `describeDatabaseError()` / `toSafeDatabaseMessage()` — translate auth failure, DNS failures, refused connections, timeouts/server selection, invalid URIs, and resets into actionable messages without echoing raw connection strings.
- `checkDatabaseHealth()` — never throws; returns `{ ok, status, latencyMs, error }` (safe error text only).
- `pingDatabase()` — ping or throw typed error; used by `db:ping` and future `/api/health`.
- `syncAllIndexes()` — calls `Model.createIndexes()` for all models and returns `{ models, indexes, perModel }`.

**Sanitize filter and trusted operators:** `mongoose.set("sanitizeFilter", true)` is enabled globally. Code-constructed field-level operator objects (for example `{ _id: { $ne: … } }`) are wrapped explicitly with `mongoose.trusted(...)` where needed, rather than disabling the sanitizer. No request data is spread into filters or updates.

**Indexes:** 20 models declare **71 indexes** (plus MongoDB's implicit `_id`). Production does not rely on `autoIndex`; run `npm run db:indexes`. `db:seed` also calls `createIndexes()` first.

**Local vs Atlas:** `docker-compose.yml` runs `mongo:8.0` bound to `127.0.0.1:27017` with a named volume and `mongosh` ping healthcheck. Atlas is supported through the same env variables with a least-privilege user.

---

## Data models (20)

All models live in `src/models/` with strict TypeScript interfaces, Mongoose validation, timestamps (except append-only `AdminAuditLog` and TTL `RateLimit`), declared indexes, and duplicate-safe registration across Next.js hot reloads (`defineModel` + registry). `src/models/index.ts` exports `ALL_MODELS`.

| Model                      | Collection                   | Notable rules                                                                                    |
| -------------------------- | ---------------------------- | ------------------------------------------------------------------------------------------------ |
| `AdminUser`                | `adminusers`                 | Unique lowercase email; `passwordHash` `select: false`; roles `owner`/`admin`; lockout fields    |
| `AdminSession`             | `adminsessions`              | Unique SHA-256 `tokenHash`; TTL index on `expiresAt`; revocation fields; never stores raw tokens |
| `AdminAuditLog`            | `adminauditlogs`             | Append-only, immutable explicit `createdAt` only (no `updatedAt`)                                |
| `Profile`                  | `profiles`                   | Singleton `key: "main"`; resume URL/timestamp; honest nullable fields                            |
| `SiteSettings`             | `sitesettings`               | Singleton `key: "main"`; validation of `latestProjectId`; `notificationEmail` `select: false`    |
| `Category`                 | `categories`                 | Unique `(kind, slug)`; per-kind ordering; visibility                                             |
| `SocialLink`               | `sociallinks`                | Unique `seedKey`; URL optional until configured; hidden when no URL                              |
| `Project`                  | `projects`                   | Unique slug; `previousSlugs`; publish-readiness checks; sample/noindex flags                     |
| `Skill`                    | `skills`                     | Unique slug; category reference by slug                                                          |
| `Experience`               | `experiences`                | Date ordering (`endDate >= startDate`, current roles without end date)                           |
| `Education`                | `educations`                 | Date ordering                                                                                    |
| `Activity`                 | `activities`                 | Partial unique `sourceRef` (non-empty); category reference                                       |
| `Article`                  | `articles`                   | Unique slug; `previousSlugs`; publish readiness; word count/reading time computed by service     |
| `LearningResource`         | `learningresources`          | Unique slug; `previousSlugs`; roadmap/step rules; publish readiness                              |
| `Experiment`               | `experiments`                | Unique slug; `previousSlugs`; `demoKey` allowlist; publish readiness                             |
| `CollaborationOpportunity` | `collaborationopportunities` | Unique slug; publish readiness                                                                   |
| `CollaborationRequest`     | `collaborationrequests`      | Generated unique reference (`REQ-XXXXXX`); admin status/notes                                    |
| `ContactMessage`           | `contactmessages`            | Generated unique reference (`MSG-XXXXXX`); admin status/notes                                    |
| `MediaAsset`               | `mediaassets`                | Binary WebP in Mongo (`data` `select: false`); bounded size; MIME allowlist; uploader ref        |
| `RateLimit`                | `ratelimits`                 | Unique `key`; TTL index on `expiresAt`; no Mongoose timestamps                                   |

Feature modules separate concerns:

- `*.schema.ts` — Zod input/query validation for untrusted input.
- `*.service.ts` — server-only business operations (validation, uniqueness, publish readiness, slug history, cascade/cleanup, cache invalidation, reference checks).
- `*.queries.ts` — cached public reads built on `cachedPublic` + cache tags.
- `*.types.ts` — plain DTOs safe for client imports.
- `src/models/*` — schema only; `src/lib/*` — reusable infrastructure.

Service-level integrity rules implemented include: unique slug conflict detection; previous-slug history redirected permanently and cleared for reused slugs; publish readiness errors (`PUBLISH_NOT_READY`); category existence validation; category rename cascading to content and category delete blocking while referenced (`CATEGORY_IN_USE`); project deletion clearing `SiteSettings.liveStatus.latestProjectId`; media delete blocked while referenced (`MEDIA_IN_USE`); generated submission references; date ordering; and strict field-by-field updates.

---

## Seed system

Command: `npm run db:seed [-- --only=<group>[,<group>]]`.

- Connects, runs `createIndexes()` for all models, then upserts documents in dependency order with `updateOne({ seedKey|key }, { $setOnInsert: doc }, { upsert: true })`.
- **Idempotent:** first run inserts **96 docs**; rerun inserts 0 and skips 96. Existing docs are never modified — owner edits survive. A deleted seeded doc is restored on rerun (documented in the CLI output).
- **Group contents:** categories 43, profile 1, settings 1, social links 2, skills 18, experience 1, education 1, projects 6, activities 5, articles 3, learning resources 9, experiments 3, collaboration opportunities 3. Summary shape: `{ inserted, skipped, collections, durationMs, groups, latestProjectLinked }`.
- **Conditional link:** the featured seeded project is linked as `SiteSettings.liveStatus.latestProjectId` only when still `null`, and only if both `projects` and `settings` groups are processed. Admin replacements are never overwritten.
- **Honesty:** every illustrative project/article/learning resource/experiment/opportunity is marked `isSample: true`; unverified facts are `needsReview: true`; stats are placeholders with `value: null`; social links have no invented URLs and stay hidden; placeholders use blueprint "PLACEHOLDER MOCKUP" art. No fabricated awards, testimonials, user counts, or achievements, and no confidential employer/client information.
- **Not seeded:** admin users, sessions, audit logs, requests, messages, media assets, rate-limit rows. Admin creation is CLI-only.
- **Production guard:** `NODE_ENV=production` refuses to run unless `ALLOW_PRODUCTION_SEED=true` (non-zero exit, message explains the risk).
- Arguments are parsed strictly (`--only=` with known group names); unknown args/groups fail before any write.

---

## Authentication and security core

Architecture (server-side only; no public signup or seeded credentials):

- **Passwords** (`src/features/auth/password.ts`): Argon2id via `@node-rs/argon2` with `memoryCost: 19_456` KiB (19 MiB), `timeCost: 2`, `parallelism: 1`, 32-byte output. Policy: 12–128 chars, no control chars, at least 3 of 4 character classes, must not contain the account email/local part. Verification for unknown emails runs a dummy hash to keep timing similar. Hashes are never logged or returned.
- **Tokens** (`token.ts`): 32 random bytes → base64url (43 chars); stored only as SHA-256 hex `tokenHash`. A structural check rejects malformed tokens before lookup.
- **Sessions** (`session.ts`): `AdminSession` has a 12-hour **absolute** expiry and a 4-hour **idle** timeout (revoked when exceeded); `lastUsedAt` is updated at most once per 5 minutes; validation also requires an active admin; `revokeSessionByToken` powers logout and is idempotent; `revokeAllSessionsForAdmin` supports password reset/security actions. TTL index cleans expired rows.
- **Cookie** (`cookies.ts`): name `aditya_admin_session`, `HttpOnly`, `SameSite=Lax`, `Path=/`, explicit `Max-Age` derived from session expiry, `Secure` when `NODE_ENV=production`; cleared with `Max-Age=0` on logout; token is never logged.
- **Login** (`service.ts`): per-IP `loginIp` 20/15 min and per-IP+email `loginPair` 5/15 min fixed-window limits run before account checks; 5 consecutive failures lock the account for 15 minutes (`failedLoginAttempts`, `lockedUntil`); success clears counters and sets `lastLoginAt`. All credential failures return the generic **"Invalid email or password."** (no account enumeration); locked/rate-limited responses use a generic retryable message with retry seconds.
- **Authorization** (`require-admin.ts`): `getCurrentAdmin()` / `getCurrentSession()` for optional reads; `requireAdmin()` / `requireAdminSession()` throw `AppError("Authentication required.", { code: "UNAUTHORIZED", status: 401 })`. Every future admin layout, Server Action, and Route Handler must call one of these directly at the top — the proxy is never the authorization boundary.
- **Proxy** (`src/proxy.ts`): optimistic cookie-presence gate only (no DB) for `/admin*` and `/api/admin*`; redirects unauthenticated page requests to `/admin/login?next=…`, returns JSON 401 for admin API requests without a cookie; attaches a per-request CSP nonce + admin CSP/security headers and `Cache-Control: no-store`. Targeted-server-side checks still required on every route. `/admin/login` and the login API path are allowed through.
- **Audit log** (`audit.ts`): append-only entries for `create` (admin), `login`, `login_failed` (known accounts only), `logout`, `password_change`; summaries sanitized (control chars stripped, max 240 chars); logging failures never block the security operation.
- **Rate limiting** (`src/lib/rate-limit`, `src/config/limits.ts`): MongoDB fixed-window buckets with atomic upsert and concurrent-insert retry; scopes from the schema doc: contact 3/10 min per IP + 5/day per email, collaboration 3/hour per IP + 5/day per email, search 60/min per IP, login pair 5/15 min, login IP 20/15 min, media upload 30/hour per admin. TTL index expires old rows. `RATE_LIMIT_BYPASS=true` is honored only outside production and is rejected by env validation in production.
- **Other helpers:** `lib/security` (same-origin check, security headers/CSP builder, IP/email hashing with `IP_HASH_SECRET`, normalized user agent, honeypot/time-trap checks, optional Turnstile verifier stub); `lib/markdown` (word count, reading time, heading slugger, TOC, plain-text); `lib/media` (sharp pipeline: MIME allowlist, pixel/dimension limits, WebP output, processed-byte bound, original filename sanitization, media URL builders); `lib/cache` (`cachedPublic` with tags/revalidation bypassed under tests, `CACHE_TAGS`, invalidate helpers); `lib/reference` (unique `REQ-`/`MSG-` references).

### Admin CLI

```bash
npm run admin:create               # prompts for name, email, hidden password + confirmation
npm run admin:create -- --email=owner@example.com --name="Aditya"
npm run admin:reset-password       # prompts for email + hidden new password + confirmation
npm run admin:reset-password -- --email=owner@example.com
```

- Passwords are **never** accepted as CLI flags; prompts are masked. Duplicate email is rejected (`EMAIL_IN_USE`). Password reset updates the hash, clears lockout counters, and revokes all existing sessions.
- Both write audit entries and print only non-secret identifiers (id, email, role/status). No admin credentials, hashes, or tokens exist in code, seed data, or docs.

### Known limitations / remaining security considerations (M2)

- Admin UI, login/logout route handlers, session cookie wiring on responses, and `/api/health` are intentionally deferred (M8/M7); services and helpers are tested directly.
- `login_failed` audit entries are written only for existing accounts because `AdminAuditLog.adminUserId` is required; unknown-email attempts are rate-limited and timing-equalized but not audited. A future admin security view should treat unknown-email probing via rate-limit records/metrics if needed.
- MongoDB standalone (local Docker) does not support multi-document transactions; cascade operations (category rename, slug cleanup) are sequential writes, not atomic. The schema's idempotent/repair-friendly design and unique indexes reduce risk; Atlas replica sets can add transactions later if required.
- CSP is attached by `src/proxy.ts` to admin routes only; site-wide headers/CSP and nonce integration into rendered admin pages remain for admin milestones.
- IP hashing protects raw IPs only when `IP_HASH_SECRET` is a real secret in production; devices/proxies without `TRUST_PROXY_HEADERS` configured may all appear as the proxy IP for rate limiting.
- Email notifications (Resend) and Turnstile are stubbed/env-gated; their network paths are unused until forms land in M7.
- **Docker verified; Atlas not yet exercised.** Local Docker Compose MongoDB 8 is verified live on 2026-12-26 (ping, index sync, idempotent seed, edit preservation, targeted restore, production guard, and PTY admin CLI create/duplicate/reset). Remote **Atlas connectivity was not exercised** in this environment; integration tests and smoke runs never touched the `.env` Atlas database.

---

## Design foundation (M1, preserved)

> **Design review (2026-12-26):** `docs/DESIGN_SYSTEM.md` **v2.1 — THE LIVE WORKSPACE** is approved for the future homepage (M3): Manrope-led headings with controlled Instrument Serif accents, lime/cyan/violet semantic roles, fixed hero headline with dynamic role/availability/technologies, 7/5 Workbench Ledger project showcase, verified-data-only `NOW BUILDING` card, CSS-first motion. The current `/` page remains the temporary M1 specimen until M3 begins.

- **Direction:** dark charcoal (`#090B0A`) with electric lime (`#C4F55A`); warm bone text (`#F3F5EC`); editorial serif + engineering mono. Dark is the default expression; light is a designed paper theme (`.light`), selected manually and persisted in `localStorage` under `aditya-theme` (system preference is not followed).
- **Tokens:** semantic custom properties in `src/app/globals.css` bridged to Tailwind through `@theme inline`. Components use semantic utilities (`bg-surface-1`, `text-text-muted`, `font-display`, `text-display-2`) — never raw hex values.
- **Typography:** `display-1`, `display-2`, `display-3`, `h3`, `body-lg`, `body`, `body-sm`, `label`, `mono-sm`, `code`, `quote`. `*asterisks*` in headings render as italic serif accents via a tiny safe parser (`AccentText`); HTML stays literal.
- **Surfaces/details:** hairline borders, 4 px radii, flat panels, corner crop ticks + lime signal hairline (`.corner-ticks`), route-progress hairline (`template.tsx`), blueprint/noise backdrop. Glass is reserved for floating chrome (e.g., dialog).
- **Motion:** CSS-only in M1; `prefers-reduced-motion` collapses animations/transitions and hides the status pulse. The hero heading (LCP in M3) must never be hidden/animated.
- **Contrast:** all text pairings ≥ 4.5:1 in both themes (lowest `text-muted` 5.76:1 dark / 5.94:1 light on canvas); `text-faint` is decorative/disabled only.
- **Icons:** Lucide only, decorative icons `aria-hidden`, icon-only controls labelled.

---

## Verification (M2, recorded 2026-12-26; Node 24.22, npm 12.2, Linux)

- `npm run format:check` — clean.
- `npm run lint` — 0 errors, 0 warnings.
- `npm run typecheck` — clean (TypeScript 5.9.3 strict).
- `npm run test` — **14 test files, 116 tests passed** (6 unit files / 61 tests; 8 integration files / 55 tests) using real MongoDB via `mongodb-memory-server`, including:
  - DB connect/reuse/health/index sync; unreachable DB failure typing + credential scrubbing + friendly messages.
  - All 20 models registered with expected collections, timestamps, indexes, validation failures, unique constraints, date ordering, email normalization, hot-reload safe registration.
  - Seed first run 96 inserted / 0 skipped; rerun 0 / 96; owner edits preserved; deleted seed restored; `--only` groups; `latestProjectId` linking behavior; production guard + arg parsing; no admins/private records seeded.
  - Argon2id hash/verify + parameter checks, token format/hash, session creation/validation/expiry/idle/touch throttling/revocation/logout, generic login failures, rate limits, account lockout, authorization helpers, audit entries.
  - Rate limiter fixed windows, reset, concurrent upserts, 429 `RateLimitExceededError`, all scopes, bypass outside production.
  - Feature services: public queries/home data, project publish/slug/deletion cleanup, taxonomy rename cascade + referenced-delete block, article/learning/experiment publish rules + redirects, activity source uniqueness, collaboration/contact submission lifecycle, media processing/reference-block/delete, profile/settings singletons and reference validation.
- `npm run build` — clean production build (`/`, `/_not-found`, `/icon.svg` static; proxy compiled; no DB needed).
- **Script smoke against a real local `mongod` 8.0.12 on an isolated scratch DB (never the `.env` Atlas database):**
  - `db:ping` OK; `db:indexes` synced 20 models / 71 declared indexes.
  - `db:seed` inserted 96 (0 skipped), rerun inserted 0 (96 skipped); edited a skill name + deleted a project → `db:seed -- --only=skills,projects` restored 1 project, kept the owner-edited skill name and 6 projects total.
  - Production guard: `NODE_ENV=production npm run db:seed` exited 1 with the `ALLOW_PRODUCTION_SEED` message.
  - Interactive `admin:create` over a PTY (hidden prompt) created the owner; duplicate email exited 1 with `EMAIL_IN_USE`; `admin:reset-password` rotated the hash (verified old password fails, new passes; hash prefix `$argon2id$v=19$m=19456,t=2,p=1$`), revoked sessions, and wrote audit entries.
  - `next start` smoke: `GET /` 200; `GET /admin` → `307 /admin/login` with `no-store`; `GET /api/admin/ping` → `401 {"ok":false,"error":"Authentication required."}`; cookie-bearing `/admin/login` response carries admin CSP + `X-Frame-Options: DENY` (page itself 404 until admin UI lands).
- **Playwright M1 smoke suite:** 5/5 passed against the M2 build (`PLAYWRIGHT_CHANNEL=chrome npm run test:e2e`), confirming the design-system specimen is unchanged.
- **Docker Compose MongoDB 8 — live verification (2026-12-26, `mongo:8.0` container `adityadev-mongo` healthy on `127.0.0.1:27017`, database `adityadev`; commands run with `MONGODB_URI=mongodb://127.0.0.1:27017/adityadev` and `MONGODB_DB_NAME=adityadev`):**
  - `npm run db:ping` → `MongoDB ping OK · database="adityadev"`.
  - `npm run db:indexes` → `Indexes synced · models=20 · indexes=71`.
  - `npm run db:seed` first run → `Seed complete · inserted=96 · skipped=0`; second and third runs → `inserted=0 · skipped=96`. Docker collection counts confirm 96 seed documents total (43 categories, 1 profile, 1 settings, 2 social links, 18 skills, 1 experience, 1 education, 6 projects, 5 activities, 3 articles, 9 learning resources, 3 experiments, 3 collaboration opportunities) and **0** admin users/sessions/audit logs/requests/messages/media/rate-limit docs in the seeded DB. `liveStatus.latestProjectId` links to the published `Ecomax E-Care CRM`; all 6 seeded projects are flagged `isSample` + `needsReview`.
  - Scratch Docker DB: owner edit to a skill name survived reruns; deleting a project and rerunning full seed restored it (`1 inserted, 95 skipped`); deleting it again then `npm run db:seed -- --only=skills,projects` restored **1 project** (`1 inserted, 23 skipped`, 6 projects total) while keeping the edited skill name. Unknown group → exit 1 before writes. `NODE_ENV=production npm run db:seed` → exit 1 with the `ALLOW_PRODUCTION_SEED` refusal.
  - Scratch Docker DB, PTY-driven CLI (`pexpect`): `npm run admin:create` exit 0 (owner created), duplicate email exit 1 (`An admin account with this email already exists.`), `npm run admin:reset-password` exit 0. Result: 1 admin, password hash prefix `$argon2id$v=19$m=19456,t=2,p=1$`, old password fails / new password verifies, `failedLoginAttempts=0`, `lockedUntil=null`, `passwordChangedAt` set, **0 sessions**, and audit entries `create` + `password_change`. No password text appeared in CLI output. Scratch DBs were dropped afterwards; the Docker volume `adityadev-mongo-data` keeps the clean seeded `adityadev` DB.
  - **Access note:** Docker socket access on this machine required a session with the `docker` group (`/etc/group` lists `aditya03`; existing shells need `newgrp docker` or a re-login before plain `docker`/`npm run db:up` works). Commands here were run through `sg docker -c '…'`.
- **Remote Atlas connectivity** was **not** exercised; the workspace `.env` points at Atlas and was not modified. `.env.local` was created from `.env.example` (local `mongodb://127.0.0.1:27017/adityadev`, gitignored, no real secrets), so plain `npm run db:*` commands now target the Docker database — confirmed with `npm run db:ping` OK and `npm run db:seed` reporting `inserted=0 · skipped=96`. `mongodb-memory-server` and the cached `mongod` binary also provided real MongoDB 8 for integration tests and the earlier standalone smoke run.
- **Not verified in M2 (out of scope until later milestones):** interactive browser login/logout flows and admin UI (M8), form submissions over HTTP (M7), live email/Turnstile integrations, production deployment with real Atlas credentials.

---

## Documentation

| Document                       | Contents                                                                             |
| ------------------------------ | ------------------------------------------------------------------------------------ |
| `docs/PRODUCT_REQUIREMENTS.md` | Brief interpretation, user stories, authenticity/non-disclosure rules, NFRs, SEO     |
| `docs/DESIGN_SYSTEM.md`        | Tokens, typography, spacing, components, page blueprints, motion rules, QA checklist |
| `docs/SITE_ARCHITECTURE.md`    | Folder tree, rendering/caching strategy, security, env, deployment, governance       |
| `docs/DATABASE_SCHEMA.md`      | Collections, fields, indexes, seed requirements, implemented-service rules           |
| `docs/USER_FLOWS.md`           | Visitor and admin flows, terminal, playground sandbox                                |
| `docs/IMPLEMENTATION_PLAN.md`  | Milestones M0–M11, exit gates, test matrix, risks, decisions                         |
| `docs/TESTING.md`              | Suites, counts, Lighthouse/bundle results, security checklist outcomes               |
| `docs/SECURITY.md`             | Threat model, header/auth/sandbox design, operational notes                          |
| `docs/CONTENT_GUIDE.md`        | Replacing sample content, honest-absent fields, publishing checklist                 |

## Next milestone

**M11 — Deployment preparation and handoff** (see `docs/IMPLEMENTATION_PLAN.md`): production environment + Atlas credentials, canonical domain and `NEXT_PUBLIC_SITE_URL`, `ALLOW_INDEXING=true` cutover, Resend/Turnstile keys when ready, and deploy verification. Testing/security/content operations live in `docs/TESTING.md`, `docs/SECURITY.md`, and `docs/CONTENT_GUIDE.md`.
