# Security notes — ADITYA.DEV

Operational summary of the implemented security design (details:
`docs/SITE_ARCHITECTURE.md` §9, `src/lib/security/*`, `src/proxy.ts`).

## Trust boundaries

- **Public visitors** reach only published, non-sample-or-labelled content through
  cached read services. Drafts/archived items are indistinguishable from missing
  (404 / not-found boundary).
- **Admin** is a separate trust zone: every Server Action and admin route handler
  calls `requireAdmin()` (`src/features/auth/require-admin.ts`) — the proxy cookie
  check is only an optimistic gate, never the boundary.
- **Playground user code** runs exclusively inside `/lab/frame`, an opaque-origin
  sandboxed iframe. There is no path for visitor JavaScript to execute on the
  parent origin.

## Authentication & sessions

- Argon2id password hashing (`@node-rs/argon2`), strength policy (12+ chars,
  3 of 4 classes, no email substring).
- DB-backed sessions: random tokens stored SHA-256-hashed; HttpOnly, SameSite=Lax
  cookie, `Secure` in production, explicit Max-Age from absolute expiry.
- Login throttling: per-IP and per-IP+email-pair fixed-window limits plus account
  lockout after 5 consecutive failures (15 min). Failures return one generic
  message; unknown emails still pay a constant-time verify.
- Logout revokes the session server-side; password change revokes other sessions;
  "sign out everywhere" revokes all. Every auth event and admin mutation writes an
  append-only audit log (actor, action, resource, sanitized summary — never secrets).

## Headers (enforced in `src/proxy.ts`)

- **Public:** baseline headers (`nosniff`, `X-Frame-Options: DENY`, strict-origin
  referrer, permissions-policy denial, COOP/CORP) + a static CSP
  (`default-src 'self'`, inline allowed for framework streaming, Turnstile hosts
  allow-listed, `frame-ancestors 'none'`).
- **Admin:** per-request nonce CSP with `strict-dynamic`, baseline headers, and
  `Cache-Control: no-store` on every admin response. The theme-init script carries
  the nonce via the admin segment's `ThemeProvider`.
- **Playground frame:** dedicated deny-all CSP (`default-src 'none'`,
  `connect-src 'none'`, `form-action 'none'`) + `no-store`; its own
  `unsafe-eval` is confined to the opaque-origin frame.

## Input handling

- Zod strict schemas on every mutation (unknown keys rejected — clients cannot
  smuggle `status`, `reference`, or ownership fields).
- Same-origin checks on all public/admin mutations (contact, collaboration,
  login, logout, media upload): missing/foreign `Origin` → 403.
- Markdown renders through `react-markdown` with no raw HTML; link URLs pass a
  sanitizer (https/mailto/anchors/internal only). Public form text is React-escaped
  everywhere it renders, including the admin inbox.
- Search queries are regex-escaped before use; Mongoose runs with
  `sanitizeFilter` + `strictQuery`.

## Abuse resistance (public forms)

- Honeypot field + minimum-fill-time/maximum-age time trap: silent generic success,
  nothing stored.
- Link-count heuristic, optional Cloudflare Turnstile (server-verified when a
  secret is configured), atomic MongoDB fixed-window rate limits per IP-hash and
  per email-hash (429 + `Retry-After`). Only salted IP hashes are persisted.
- Optional Resend owner notifications: enabled only when both
  `RESEND_API_KEY` and `ADMIN_NOTIFICATION_EMAIL` are set; failures never fail a
  stored submission, and `notificationSentAt` stamps only confirmed sends.

## Media pipeline

Uploads are MIME-sniffed (JPEG/PNG/WebP only), capped (5 MB in, pixel/dimension
limits), and re-encoded to WebP by `sharp` before storage — polyglots, SVGs, and
corrupt files never reach the database. Serving uses immutable cache headers +
ETag; deletion is blocked while any content references the asset.

## Secrets & environment

- Server secrets live only in `env.server.ts` (`server-only`); production refuses
  placeholder `IP_HASH_SECRET` values and `RATE_LIMIT_BYPASS=true`.
- Client bundles contain only `NEXT_PUBLIC_*` values (verified by grep in M10 —
  see `docs/TESTING.md`).
- The workspace `.env` (Atlas credentials) is never touched by tooling; local dev
  uses `.env.local` with the Docker MongoDB instance.

## Reporting

Found a vulnerability? Open a private report with reproduction steps against the
current production build.Please do not include real credentials or other users'
data in reports. Expected response posture: acknowledgement within a few days,
fix prioritized by exploitability (auth bypass / stored XSS / sandbox escape first).
