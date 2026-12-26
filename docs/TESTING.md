# Testing report — ADITYA.DEV (M10)

Recorded 2026-12-26 on Node 24.22 / npm 12.2 / Linux against the production build
(`npm run build && npm run start`, Docker MongoDB 8 on `127.0.0.1:27017`).

## Suites and counts

| Suite | Runner | Count | Command |
| --- | --- | --- | --- |
| Unit | Vitest | included in 184 total | `npm run test` |
| Integration (in-memory MongoDB 8) | Vitest + `mongodb-memory-server` | included in 184 total | `npm run test` |
| **Vitest total** | | **184 passed** (25 files) | `npm run check` |
| E2E (production build, Chrome channel) | Playwright | **105 passed** across home/projects/lab/learning/journal/forms/admin/a11y/responsive specs | `PLAYWRIGHT_CHANNEL=chrome npm run test:e2e` |

`npm run check` = ESLint + `tsc --noEmit` + Vitest — all green.
`npm run format:check` — run before commits; Prettier covers the whole tree.

## E2E coverage highlights

- **Public flows:** home sections + terminal + palette search/focus restore, projects
  explorer (filters/search/sort/view persistence/mobile sheet/no-JS), case-study
  gallery lightbox keyboard + focus restore, lab terminal/stack tabs/playground
  sandbox (sample logs, thrown errors, blocked fetch/top-navigation/parent/cookie
  access), Easing Lab + Contrast Check interactions, learning/journal filters +
  TOC anchors + share copy, contact/collaborate validation + success references +
  honeypot API behavior.
- **Admin:** auth redirects, generic login failure, safe `next` handling, sign-out
  revocation, overview/shell, mobile drawer, project lifecycle
  (create → preview → publish → public → unpublish → delete), taxonomy
  create/delete, media upload → WebP serve → delete, inbox triage
  (submit via public API → read in admin → mark read), account session controls.
- **Accessibility:** `@axe-core/playwright` (WCAG 2.0/2.1 A+AA) on 15 public routes
  in dark theme + home/projects/contact in light theme — zero critical/serious
  violations; skip-link, palette keyboard, and reduced-motion spot checks.
- **Responsive matrix:** 12 key routes × widths 360/390/768/1024/1440/1920 —
  no horizontal overflow (`scrollWidth <= clientWidth`), H1 visible throughout,
  in both themes for spot routes.
- **No-JS:** projects/learning/journal/lab surfaces render complete content and
  GET-form filtering works with JavaScript disabled.

## Lighthouse (mobile, production server)

| Route | Performance | Accessibility | SEO | Notes |
| --- | --- | --- | --- | --- |
| `/` | 99 | 100 | 69 | LCP 0.9 s, CLS 0, TBT 100 ms |
| `/contact` | 100 | 100 | 66 | |

The SEO category loss is a single audit — `is-crawlable` — because the local build
runs with `ALLOW_INDEXING=false` (robots disallow-all + `noindex` + empty sitemap),
which is the intended staging posture. With `ALLOW_INDEXING=true` on the canonical
domain the same pages are crawlable; no other SEO audit failed.

## Bundle review

Production client JS totals ~1.9 MB across all chunks in `.next/static/chunks`
(shared framework/vendor chunks dominate; the largest single chunk is ~232 KB).
Route-level splitting keeps heavy surfaces lazy: the Playground editor chunk loads
only on `?tool=playground`, admin chunks only under `/admin`, and `react-markdown`/
Radix dialogs load with the surfaces that use them. No cursor-aura or Motion
runtime was added (CSS-first motion per DESIGN_SYSTEM v2.1; aura cut at M9 review).

## Security checklist — verified outcomes

| Check | Result |
| --- | --- |
| Public baseline headers (CSP, `X-Content-Type-Options`, `X-Frame-Options: DENY`, referrer, COOP/CORP) | Present on public routes via proxy (M9) |
| Admin CSP nonce + `no-store` | Present on `/admin/*` and `/api/admin/*` |
| Playground frame CSP | `default-src 'none'`, `connect-src 'none'`, `no-store`; iframe `sandbox="allow-scripts"` (opaque origin) |
| CSRF / same-origin on mutations | Contact, collaboration, login, logout, media upload reject foreign origins (403) — integration + curl verified |
| NoSQL operator injection | Login rejects `{"$gt":""}` shapes via Zod email validation (400, generic message) |
| Rate limits | IP + email buckets on submissions (429 + `Retry-After`), login pair/IP limits, search, media upload — integration-tested |
| Honeypot + time trap | Filled/too-fast submissions get generic 202 and store nothing — integration-tested |
| Markdown XSS | `react-markdown` without raw HTML; URL sanitizer allows only https/mailto/anchors/internal paths — unit-tested |
| URL scheme injection | Public/admin URL fields validated (https/internal only); `javascript:` rejected |
| Upload polyglot/SVG/oversize | MIME sniffing + sharp re-encode to WebP, 5 MB cap, pixel caps — media pipeline in M2 + E2E upload/delete |
| Secrets in client bundle | Grep of `.next/static/chunks`: zero hits for `mongodb+srv`, `IP_HASH_SECRET`, `RESEND_API_KEY`, `TURNSTILE_SECRET` |
| Authz on admin actions | Every mutation calls `requireAdmin()` via the shared helper; unauthenticated dashboard/API probes redirect/401 — E2E-verified |
| Session cookie flags | HttpOnly, SameSite=Lax, Secure in production, explicit Max-Age (`src/features/auth/cookies.ts`) |

## Known behaviors (by design, documented)

- **Soft-404 streaming:** with Cache Components, request-time `notFound()` on
  dynamic detail routes streams a 200 shell containing the noindex not-found page;
  prerendered misses return a literal 404. E2E asserts content + noindex.
- **Admin E2E is serial** (`mode: "serial"`): the account test revokes other
  sessions, which would kill parallel tests sharing the one admin account.
- **Login rate limits in E2E:** the suite logs in via the API with a unique
  `x-real-ip` per test; form-logins (2 tests) share the fallback-IP bucket
  (5/15 min), so rapid full-suite reruns within one window can trip the limiter.
- **Cache invalidation** is service-level (tags + paths) and code-audited per
  module; the project publish→public and settings/profile paths are also covered
  end-to-end (lifecycle E2E + overview counts). `cachedPublic` bypasses caching
  under Vitest by design, so tag behavior itself is verified by inspection + E2E.
