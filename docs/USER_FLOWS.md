# ADITYA.DEV — User Flows

- **Status:** Phase 1 proposal — awaiting approval
- **Version:** 1.0 (2026-12-25)
- **Actors:** Visitor, Student/Reader, Collaborator, Admin (Aditya), System (cache, email, rate limiter)

Each flow lists the happy path, alternate/edge paths, and acceptance checks. Flows map directly to the requirements in `PRODUCT_REQUIREMENTS.md`.

---

## 1. First-Time Visitor — Home Orientation

**Goal:** Understand who Aditya is, what he builds, and where to go next within one screen and one scroll.

```
Open / 
  → Hero text + status line + CTAs render immediately (no JS-gated content)
  → Terminal visual appears on the right (desktop) / below CTAs (mobile)
  → Scroll: Live Snapshot → Stats → Featured Projects → Current Focus → Latest Activity → Collaboration CTA → Footer
```

**Steps**

1. Visitor lands on `/`. Server-rendered cache returns page (or skeleton then content).
2. Navigation shows wordmark, links, availability pill (dot + label, tooltip/short label at narrower desktop widths), command trigger, theme toggle.
3. Hero shows:
   - status line ("Currently building and learning."),
   - heading "Building ideas into *digital* experiences.",
   - short intro, primary "Explore my work", secondary "Let's collaborate",
   - social links only for configured channels.
4. Visitor can type in terminal: `help` reveals commands; `about`, `projects`, `skills`, `contact`, `clear` work; responses come from DB content passed at render time.
5. Live Snapshot band shows current working status, focus, exploring tech, latest project link (if published), and updated timestamp with the label "Manually updated · not real-time tracking".
6. Stats strip shows honest values; placeholder stats show "Pending" treatment rather than invented numbers.
7. Featured Projects filter chips (All / Full Stack / Frontend / Backend / Mobile / AI / Experimental) filter the visible featured set with smooth layout animation (instant under reduced motion). "View all projects" navigates to `/projects`.
8. Current Focus list and Latest Activity timeline (with Sample badges when applicable) scroll into view with subtle reveal animation; content is never hidden without JS or motion.
9. Collaboration CTA → `/collaborate` or `/contact`.

**Edge / alternate paths**

- No published activities → designed empty state ("The next log entry is being written.") or section hidden per settings.
- Terminal input on mobile: keyboard opens; output region scrolls internally; page does not overflow horizontally.
- User with `prefers-reduced-motion` → all content visible immediately; no typing, pulsing, or layout animation.
- User without JS → hero, sections, links, project grid still render (server components); interactive terminal/playground/palette are enhancements. Mobile dock links are real `<a>` elements.

**Acceptance**

- Hero heading is LCP and visible on first paint (no opacity-0 entrance).
- No layout shift from terminal, badges, or dynamic labels.
- Every CTA navigates to a real route; no dead buttons.

---

## 2. Recruiter / Hiring Manager — Credibility Path

**Goal:** Evaluate fit, stack, and communication quality; download résumé; make contact.

```
/ → About (/about) → Experience & Education → Résumé download (if configured)
                ↘ Projects → Project detail (Overview, Problem, Solution, Architecture) → GitHub/Live (if public)
                ↘ Contact → Message form → Confirmation
```

**Steps**

1. From nav, open **About**. Masthead shows profile plate (monogram or real photo), role, company, degree, availability.
2. Scroll through: My Story → Professional Journey timeline → Education → Beliefs → Philosophy → Goals → Interests → Résumé panel.
3. Experience entries show "Present" for current role; missing start date renders as "Dates to be added" (admin sees `needsReview` flag).
4. Résumé button:
   - Configured: opens PDF URL in new tab (if external) or downloads from `/resume/...pdf`; external link carries `rel="noopener noreferrer"`.
   - Not configured: disabled button with explanation "Résumé is being finalized." (no broken link).
5. Open **Projects** → filter by Mobile or search "Spring" → open case study → read required sections → repository/live buttons only if public URLs exist; otherwise notes such as "Repository private" or omitted.
6. Go to **Contact** → choose email/LinkedIn/GitHub/social if configured, or submit contact form.

**Edge paths**

- Missing institution/dates omit those lines without leaving dangling punctuation.
- Project with `sanitizedNotice` shows a clear notice near the title/meta.
- Sample project/article shows Sample badge and page is `noindex`.

**Acceptance**

- About content fully readable in under ~2 minutes; sections scannable via headings.
- All external links are safe and open as indicated.
- No placeholder claims are presented as verified facts without a sample/placeholder marker.

---

## 3. Developer / Peer — Lab Exploration

**Goal:** See how Aditya builds and thinks; play with working tools.

```
/lab
  ├─ Terminal (default): help → projects → skills → etc.
  ├─ Stack Explorer: pick category → pick technology → details
  ├─ Playground: edit HTML/CSS/JS → Run → preview + console → Copy/Reset
  └─ Experiments: gallery → /lab/experiments/[slug] → interactive demo (if registered)
```

### 3.1 Terminal flow

1. Land on `/lab` (tool=terminal default). Terminal greets with host `aditya@workspace` and a short hint: "Type `help`."
2. Visitor enters `help` → command list with one-line descriptions.
3. `whoami` / `about` → name, role, company, education, short bio.
4. `skills` → grouped stack; `stack` → same/summary with categories (commands documented in `help`; aliases clear).
5. `projects` → published project titles, one-liners, slugs; terminal text shows how to open `/projects/<slug>` (links clickable).
6. `focus` → current focus areas from settings; `social` → configured social links; `contact` → public email/social/collaborate link.
7. `clear` empties output. Unknown command prints "command not found: x — type `help`" and does not error.
8. Up/Down arrows cycle history; output region announces new lines politely via `aria-live`.

**Edge paths:** empty skills/projects sections print "Nothing published yet." and link to relevant page. HTML-like input is rendered as text, never interpreted.

### 3.2 Stack Explorer flow

1. Select a tool tab → Stack Explorer loads categories (Frontend, Backend, Database, Mobile, Tools, AI / Other).
2. Default selects first category and first visible skill. Category tabs follow ARIA tabs pattern (arrow keys).
3. Selecting a technology updates the detail panel (name, category, description, optional usage note, related projects count if derivable). Transition is a short crossfade; reduced motion instant.
4. Category with no visible skills shows "Being documented" state.

### 3.3 Code Playground flow

1. Open Playground tab. Editors load lazily (CodeMirror) with a loading placeholder matching pane dimensions.
2. Starter example is loaded (unless a local draft exists → show "Local draft restored" notice with Reset option).
3. Visitor edits HTML/CSS/JS in three panes (desktop ≥1024) or tabbed single editor (mobile/tablet). Draft autosaves to `localStorage` (debounced).
4. Click **Run** (or `Ctrl/Cmd+Enter` while editor focused):
   - Parent disables Run briefly, generates `runId`, reloads/recreates iframe at `/lab/frame`.
   - On frame `ready`, parent posts `{ type:"run", runId, html, css, js }`.
   - Frame renders user content inside its own document; console methods and errors post serialized messages back.
   - Console panel shows logs/warnings/errors with level labels; preview shows result.
   - If user code loops infinitely, only the frame is replaced on next Run/Reset; parent remains responsive. A "Stop" action remounts the frame if needed.
5. **Reset** restores starter code, clears draft, clears console, resets preview.
6. **Copy** copies active editor content or all code (design: per-editor copy icon in desktop; "Copy code" copies all with section comments) and shows toast + check state.

**Edge paths / safety checks**

- Code with `fetch('https://…')`, `window.top.location=…`, `parent.document`, `document.cookie`, `<form action>` is blocked by sandbox + frame CSP; error appears in console where surfaced; app shows no side effects.
- Oversized pasted code: enforce max length (e.g., 50,000 chars per editor) client + frame-side ignore with friendly error.
- JS syntax errors show in console; page JS never breaks.
- localStorage unavailable/quota → silently skip autosave, show non-blocking note.
- Switching tool tabs unmounts Playground; draft remains in localStorage. Returning restores it.
- Reduced motion: no animated transitions; preview runs normally (user-authored motion is user choice).

### 3.4 Experiments flow

1. Experiments tab lists published experiments with card badges (Interactive / Prototype, type, sample).
2. Click → `/lab/experiments/[slug]` (dedicated page, indexable only if non-sample).
3. If `demoKey` is registered → interactive demo panel renders (e.g., Easing Lab: drag cubic-bezier control points, preview a dot/card with chosen easing, copy CSS; Contrast Check: pick foreground/background colors, show contrast ratio and pass/fail AA/AAA for normal/large text).
4. If no `demoKey` → media/placeholder + write-up + links; no fake interactive controls.
5. Unknown/unregistered `demoKey` in DB → treated as no demo, page still renders write-up (defensive).
6. Back link returns to `/lab?tool=experiments`.

**Acceptance**

- All required terminal commands work.
- Playground executes sample and user edits; network/DOM escapes blocked and tested.
- Lab works at 360 px: tab strip scrolls within its own container, preview and console stack vertically, no page overflow.

---

## 4. Student / Early-Career Developer — Learning Path

**Goal:** Find a relevant resource or roadmap quickly, read it comfortably, and know where to go next.

```
/learning → filter/search (URL updates) → resource card → /learning/[slug]
          → read content/roadmap → references → related resources
          → CTA to collaborate / contact
```

**Steps**

1. Land on `/learning`. Masthead explains purpose. Featured roadmap band (if a featured roadmap exists).
2. Browse by category chips (Java Development, Spring Boot, MERN Stack, Next.js, React Native, Git and GitHub, Docker and DevOps, System Design, AI Development) or search.
3. Open filters (inline desktop; "Filters" sheet on mobile) → choose difficulty/kind → Apply. URL updates; result count and active chips reflect state; back button restores prior filters.
4. Empty results → "No resources match…" with Clear filters. JS-disabled → GET form still submits filters.
5. Open resource → detail:
   - breadcrumb, meta (category, kind, difficulty, reading time), title, summary;
   - sample notice if applicable;
   - sticky TOC on wide screens; prose content;
   - roadmap steps timeline when `kind === "roadmap"` with step titles/descriptions and any linked resource slugs;
   - external references list (official docs links);
   - related resources (same category) → CTA to collaborate/contact.
6. Mobile: TOC collapsible `<details>` above content or omitted if short; body single column; code blocks scroll internally.

**Edge paths**

- Category with no published resources → category chip hidden or disabled with empty-state explanation (hidden from filters; if navigated directly via URL, list shows empty state).
- A roadmap with steps but short prose shows steps prominently.
- Sample resources show banner and are excluded from sitemap/`noindex`.
- Unknown slug → 404 page with learning links.

**Acceptance**

- Filters/search/sort are shareable via URL and keyboard operable.
- Reading time shown is computed, not fabricated.
- Resource detail is readable at 360 px; tables/code don't force page-level horizontal scroll.

---

## 5. Reader — Journal Flow

**Goal:** Discover and read an article comfortably, share it, and find related writing.

```
/journal → featured article or list → filter/search/category → /journal/[slug]
         → read with TOC → share/copy link → related posts → newsletter? (none in v1) → CTA
```

**Steps**

1. Land on `/journal`. Featured article band (if any) + filter/search toolbar + editorial article rows + pagination.
2. Search/filter updates URL; no-result state offers Clear filters.
3. Open article:
   - breadcrumb, category, publish date, reading time;
   - title, deck/excerpt, author line (Profile), sample banner if sample;
   - cover image if present (lazy, responsive) else no blank space;
   - desktop ≥1280: sticky TOC (from H2/H3, ignores H1) alongside prose; below 1280: collapsible TOC `<details>` at top;
   - prose: headings, paragraphs, lists, blockquotes, tables (scrollable), code blocks with copy button, inline links;
   - optional reading progress hairline (CSS scroll-driven; not required, absent under reduced motion).
4. Share row: native share (if supported) / X / LinkedIn / copy link. Copy → clipboard + toast; failure → selectable URL fallback toast.
5. Related posts (same category, then shared tags, excluding current; max 3) → navigate. Tags displayed as non-interactive labels or link to search query.
6. Bottom CTA → `/collaborate` or `/projects`.

**Edge paths**

- Article without cover → text-led editorial layout; no placeholder needed.
- Article with code fences containing HTML/script → displayed as escaped text, copyable, never executed.
- Unknown or draft slug → 404; previous slug → 308 permanent redirect to canonical.
- Very long article → TOC and heading anchors remain usable; no performance issue (server-rendered Markdown).

**Acceptance**

- TOC links jump accurately with sticky-nav offset (`scroll-margin-top`), keyboard accessible.
- Reading time and dates are accurate and semantic `<time>`.
- Article metadata/JSON-LD render in page source; sample pages noindex.

---

## 6. Collaborator — Collaboration Request Flow

**Goal:** Understand options, find an opportunity, submit a clear request, and know it was received.

```
/ (CTA) or /collaborate
  → read "Ways to collaborate" / filter opportunities
  → "Start a request" (optional type preselection + scroll to form)
  → fill form → client validation → POST /api/collaborations
  → server validation → spam checks → rate limit → save (CollaborationRequest)
  → optional email notification → 201 + reference → success panel
```

### 6.1 Happy path

1. Visitor lands on `/collaborate`.
2. Six collaboration types are explained (Student Project, Open Source, Hackathon, Technical Discussion, Startup Idea, Learning Group).
3. Opportunities list shows published items with progress filters (All/Open/In Progress/Completed). Clicking "Start a request" on an opportunity sets the form's collaboration type to that opportunity's category and moves focus/scroll to the form heading.
4. Form fields:
   - Name, Email, Role (text inputs),
   - Collaboration Type (select from collaboration categories),
   - Project Description (textarea, character counter, 30–3000),
   - Relevant Links (one URL per line or repeatable fields, up to 5, optional),
   - Consent checkbox ("I agree that this information is stored so Aditya can respond.").
5. On blur/submit, React Hook Form + Zod show field errors inline with `aria-invalid`/`aria-describedby`; on failed submit, focus moves to error summary and first invalid field.
6. Submit → button pending ("Sending…", disabled) → `POST /api/collaborations` JSON.
7. Server: Zod re-validation → honeypot/time-trap/Turnstile(optional) → rate limit → insert record with reference → optional notification email (non-blocking) → `201 { ok:true, data:{ reference:"REQ-…" } }`.
8. Success panel replaces form (focus moved to heading, `role="status"`): "Request received. Reference `REQ-…`. I read every serious request; replies may take a few days." + "Send another request" button (resets form + honeypot/timestamp).
9. In admin, request appears under Collaboration Requests with status `new` and increments sidebar badge; optional email sent.

### 6.2 Validation and failure paths

| Case | Client behavior | Server behavior |
|---|---|---|
| Missing/short description | Inline error + summary | `422` with `fieldErrors` (never persisted) |
| Invalid email | Inline error | `422` |
| Invalid/too many links | Inline error on links field | `422` |
| Honeypot filled or submitted < 3 s | Hidden | Return generic `201`-like success, do **not** persist/notify |
| Turnstile enabled and token invalid | Widget error | `422` generic "Verification failed. Please retry." |
| Rate limited | Disabled during request | `429` + `Retry-After`; user message "Too many requests. Try again in X minutes." |
| DB/network error | Toast/inline error; **inputs preserved** | `500` generic JSON; error logged with request context |
| Email send fails | Success unaffected | Submission persisted; `notificationSentAt` stays null; error logged |
| Double-click submit | Disabled while pending | Idempotency not guaranteed; pending guard prevents normal duplicates; rate limit mitigates abuse |

### 6.3 Admin triage flow

1. Admin logs in → sidebar badge shows new requests count.
2. Opens Collaboration Requests → list with status filter, search by name/email/reference/role, date sort. New items at top.
3. Opens request detail → full message text (escaped, line breaks preserved), role, type, links (clickable external with `rel="noopener noreferrer nofollow"`), metadata (reference, timestamp, notification status).
4. Admin changes status via select (new → reviewing → accepted/declined/archived/spam) and saves notes. Action requires auth; audit log records change.
5. Reply is handled outside the app (email client via `mailto:` link prefilled with subject, no auto-send to submitter in v1).
6. Delete permanently available in overflow menu with confirm dialog (names reference); archive preferred.

**Acceptance**

- Submission stored and reference displayed.
- Rate limiting and honeypot verified via tests.
- No user-supplied content is ever rendered on public pages; admin view is text-escaped.

---

## 7. Visitor — Contact Flow

```
/contact → view channels + availability → fill form → POST /api/contact
        → validate → rate limit → save ContactMessage → optional email → success reference
```

**Steps**

1. `/contact` shows left column: availability pill, intro, channel rows for Email (if `publicEmail`), GitHub/LinkedIn/other socials (visible + configured), collaboration CTA. Unconfigured channels show as disabled rows with honest copy ("Email coming soon") rather than broken links.
2. Form: Name, Email, Subject, Message, consent. Honeypot + timestamp + optional Turnstile.
3. Validation identical in pattern to collaboration flow: client RHF/Zod, server authoritative, error summary, inline errors, pending state, success panel "Message received. Reference `MSG-…`."
4. Rate limits: 3/10 min per IP, 5/day per email hash.
5. Admin: Contact Messages list with status `new` badge; detail page with status (`new`, `read`, `replied`, `archived`, `spam`), notes, `mailto:` reply link, delete/archive.

**Edge paths**

- No public email configured → email channel disabled, but form still works (submission goes to admin dashboard/notification email).
- Contact form subject/message prefill from nowhere (no query prefill in v1; avoids abuse/spam injection).
- Honeypot/time trap → generic success, no persistence.
- Rate-limited → 429 with wait message; inputs preserved.

---

## 8. Admin — Login, Session, and Logout

### 8.1 First-time setup (owner/operator)

1. Operator runs `npm run admin:create` locally with production/local `MONGODB_URI`.
2. CLI prompts: name (default Aditya), email, password (hidden) + confirm. Enforces min 12 chars and simple strength rules (length + character variety; rejects email-as-password).
3. CLI creates `AdminUser` with Argon2id hash, role `owner`, logs audit entry `create admin`. If an active admin with that email exists, CLI exits with guidance to use `reset-admin-password` or `--force`? (reset script is the documented path; no silent overwrite).
4. No default credentials exist in docs, seed, or UI.

### 8.2 Login flow

```
/admin (or any admin URL) → proxy sees no session cookie → redirect /admin/login?next=/admin
→ enter email + password → POST /api/admin/auth/login (same-origin)
→ rate limit check → find active admin → verify Argon2id
→ success: create session (token hash in DB, token in cookie) → audit login → 200 { ok:true }
→ client redirects to safe `next` (validated internal admin path) or /admin
```

**Failure / security paths**

| Case | Server response | UI |
|---|---|---|
| Wrong email or password | `401 { ok:false, error:"Invalid email or password." }`; increment account failure only if account exists; audit `login_failed` without password | Same generic inline error, focus returns to email/password |
| 5 consecutive failures for account | Lock account for 15 min (`lockedUntil`); generic `401` until lock expires, then `429` with generic "Too many attempts. Try again later." (does not confirm account existence? Rate-limited IP+account key covers this) | Generic message with retry time |
| IP limit exceeded | `429` + `Retry-After` | Show wait message |
| Inactive admin | Generic `401` | Generic error |
| Cross-origin/missing Origin | `403` | Network-style error; no detail |
| DB error | `500` generic | "Login temporarily unavailable. Try again." |

**Post-login landing:** if `next` is a valid internal path starting with `/admin` (not `//`, no scheme), redirect there; otherwise `/admin`. Invalid `next` is ignored (prevents open redirect).

### 8.3 Authenticated navigation

1. `/admin` layout calls `requireAdmin()`:
   - loads session by token hash; rejects missing/expired/revoked/idle > 4 h/inactive admin;
   - redirects to `/admin/login?next=<current path>` (server-side) if invalid; clears cookie in redirect response where possible;
   - updates `lastUsedAt` throttled; passes minimal admin DTO to `AdminShell`.
2. Sidebar highlights active module; badges show new request/message counts.
3. Any direct visit to an admin route after session expiry → redirect to login; after login, returns to intended page via validated `next`.
4. Admin API/route calls with expired cookie → `401` (client forms handle by redirecting to login with a toast "Session expired. Please sign in again.").

### 8.4 Logout

1. Admin opens account menu → Logout → `POST /api/admin/auth/logout` (origin checked).
2. Server sets `revokedAt = now` on current session, audit logs `logout`, clears cookie (`Max-Age=0`).
3. Client redirects to `/admin/login`. Back button does not reveal cached admin pages (`no-store`).
4. "Sign out of all sessions" from Account page revokes every session for the admin and redirects to login.

### 8.5 Password change / recovery

- **Change password (authenticated):** Account page → current password + new + confirm. Verify current hash; store the new Argon2id hash; update `passwordChangedAt`; revoke all other sessions and rotate the current session token; audit log; toast confirmation while keeping the admin signed in.
- **Forgot password:** no self-service email reset in v1 (no user email infra assumed). Local recovery: operator runs `npm run admin:reset-password -- <email>` with hidden new password prompt (requires DB access). Documented in admin guide; no security-theater reset endpoint.

**Acceptance**

- Unauthenticated `/admin/*` page → redirect; `/api/admin/*` → 401.
- Session revocation works immediately server-side.
- Open redirect attempts via `next` are rejected.
- Lockout and rate limit tested.

---

## 9. Admin — Content Lifecycle (Example: Project)

This pattern applies to Projects, Articles, Learning Resources, Experiments, Activities, and Opportunities.

```
Login → /admin/projects → "New project"
  → FormShell: main fields + side "Publishing" panel (status, sample, needs review, featured, order, SEO)
  → Save draft → validation → create (status=draft) → audit → revalidate → toast → redirect to edit
  → [Optional] Preview draft at /admin/preview/projects/[id]
  → Publish → publish-readiness validation → status=published + publishedAt → audit → revalidate tags/paths → public page live
  → Edit published → save → revalidate → public reflects on next request
  → Unpublish → status=draft (publishedAt retained) → audit → revalidate → public 404, sitemap updated
  → Archive → status=archived → audit → revalidate
  → Delete → confirm dialog (type/name item) → delete → audit → revalidate → list
```

### 9.1 Create / edit details

1. List page: search, status filter (All/Published/Drafts/Archived), category filter, flags filter (Sample/Needs review); columns: title + slug, category, status pill, flags, updated date, quick actions. Mobile: stacked cards.
2. Create form:
   - Auto-slug from title until manually edited; slug preview shown; server checks uniqueness.
   - Markdown editor for overview/solution/etc. Write/Preview tabs; preview uses public renderer; word count/reading time where applicable.
   - Repeatable editors for features, challenges, gallery images, architecture decisions, references, roadmap steps.
   - Tech/tag inputs with suggestions; category select limited to correct kind.
   - Image uploader: upload → `/api/admin/media` → returns media URL; preview + alt field; save blocked if image used without alt.
   - Side panel: Status (Save as draft / Publish / Unpublish / Archive), Flags (`isSample`, `needsReview`, `featured`), `order`, `publishedAt` (auto but editable), SEO fields with counters and previews, "Preview page" link when saved.
3. Validation & errors:
   - Field errors mapped from server `fieldErrors` to RHF `setError` + error summary; inputs preserved; pending state prevents double submit.
   - Publish attempt with missing required fields → inline errors + summary; record stays draft; no partial publish.
   - Slug conflict → field error with suggested suffix; no silent overwrite.
4. Save success:
   - Action writes, audit logs, calls `invalidateContent(tags, paths)`, returns `{ ok:true, data:{ id, slug } }`.
   - Client shows toast ("Project published" / "Draft saved"), updates local state, redirects to edit page on create, calls `router.refresh()` for server data.
   - Public page reflects change on next request (cache invalidated).
5. Slug change on published doc: save pushes old slug to `previousSlugs`; old URL permanently redirects to new URL; both cache tags invalidated.
6. Draft preview: authenticated preview route renders draft using the same presentational components with a preview banner ("Draft preview — not public") and noindex; never cached publicly; returns 404 if unauthenticated or not found.
7. Deleting: dialog names item, explains consequences (slug 404, removed from sitemap); typed confirmation optional for projects/articles; on confirm, server deletes, clears `latestProjectId` if needed, audits, revalidates, returns to list with toast.

### 9.2 Flag behavior

- Toggling `isSample` off is an explicit owner confirmation that content is real/approved; server allows it; sample badges disappear; page may become indexable subject to SEO flags.
- `needsReview` is admin-only; shown in lists and health checklist; toggling it off is part of review.
- Publishing sample content is allowed (for demo/showcase) but stays visibly labeled and `noindex` on detail pages.

**Acceptance**

- Every admin form validates on client and server; publish readiness enforced server-side.
- After save/publish/unpublish/delete, public pages and sitemap reflect change without rebuild.
- Drafts and archived content never appear publicly.
- Preview of Markdown matches public rendering.

---

## 10. Admin — Profile, Settings, Stats, and Status

### 10.1 Profile update

```
/admin/profile → edit identity / about sections / contact / résumé → Save
→ Zod parse → service update (singleton) → audit → invalidate profile + settings? → toast
→ public About/Home/Footer/terminal reflect on next request
```

- Repeatable fields: beliefs, philosophy `{title, body}`, goals, interests. Add/remove/reorder buttons; empty lists allowed (public sections show fallback/omit).
- `publicEmail`: empty string stored as `null` → public channels disabled. Invalid email rejected.
- Résumé URL: either upload PDF manually into `/public/resume/` and enter internal path `/resume/aditya-chaudhary.pdf`, or enter external `https://` URL. UI hint explains both. Save validates path shape and warns if internal file is missing? Server cannot reliably check public file at build; helper reports in health checklist by fetching own origin? Keep client-side validation only + note.
- Avatar upload uses image uploader; monogram shown if empty.

### 10.2 Settings update

- **Hero:** status line, heading lines (1–5, `*accent*` allowed), intro, CTA labels/hrefs. Admin preview shows accent parser result.
- **Availability:** status (open/limited/closed), label, note, acceptingCollaborations. Saving updates `availability.updatedAt`; nav pill/contact/collaborate update.
- **Live status:** work status, current focus, exploring list, latest project select (published projects) → Set `liveStatus.updatedAt = now`. UI shows "Updated [date]" on home. Saving unrelated fields does not change `liveStatus.updatedAt`.
- **Stats:** repeatable rows: key (auto from label), label, value (optional), prefix/suffix, note, placeholder toggle, visible. Removing value sets placeholder/pending state. Home stats show `—` + "Pending verified value" for placeholder/null visible stats; hidden omitted.
- **Focus areas:** repeatable title/description/iconKey/note/visible. Icon select from allowlist.
- **Home CTA copy:** collaboration heading/body/button labels.
- **SEO defaults, contact intro, footer note, notification email.**
- All updates invalidate `settings` + layout-level caches so nav availability updates sitewide.

### 10.3 Content Health checklist (Overview)

Computed from data on each Overview load (not cached):

- Profile: public email missing, résumé URL missing, avatar optional (not a warning), no visible social links, needsReview.
- Stats with `isPlaceholder: true` or `value: null` visible.
- Experience/Education entries `needsReview: true`.
- Published sample content count (projects/articles/resources/experiments/activities/opportunities) with link to filtered lists.
- Published content missing SEO description (optional warning).
- Published projects with null repository + live links (info, not error).
- Media used without alt (should be prevented; flag if found).
- New/unread submissions count.

Each item: severity (action needed / review / info), description, deep link to filtered admin list. No fabricated score.

**Acceptance**

- Changing hero/availability/stats updates Home and navigation without deploy.
- `needsReview` flags visible only in admin.
- Placeholder stats are never converted into misleading numbers automatically.

---

## 11. Admin — Categories, Tags, Social Links, Media

### 11.1 Categories

1. `/admin/taxonomy?tab=categories` → grouped by kind; shows name, slug, visible toggle, order, usage count.
2. Create: kind + name → slug auto-generated/editable; unique per kind; order; visible. Validation errors shown.
3. Rename display name → simple save.
4. Change slug → dialog warns it will update N links/content items; server cascades in a transaction-like sequence (Mongo transaction where supported, otherwise careful ordered updates with rollback/repair guidance; tests cover), invalidates affected caches. If references include request records and cascading is blocked by policy, show explanation. (Plan: cascade all referencing documents including requests for consistency.)
5. Delete → blocked with usage count/list unless zero references; admin reassigns content first or hides category instead.
6. Visibility toggle hides from public filters; content remains accessible; warning shows affected published count.

### 11.2 Tags

- Tags are normalized slugs stored on documents; `/admin/taxonomy?tab=tags` aggregates counts by tag across Projects, Articles, LearningResources, Experiments (and Opportunities if used).
- Rename tag → updateMany across collections (add normalized replacement, remove old, dedupe); report affected count; invalidate all domain caches. Block merge into invalid tag.
- Delete tag → remove from all documents after confirmation showing count; caches invalidated.
- No empty/duplicate tags persisted.

### 11.3 Social links

- List with visibility toggle, inline edit or form (platform, label, URL, order, visible). URL must be https (not empty if visible). GitHub/LinkedIn seeds start empty + hidden; setting URL + visible publishes them in footer/contact/terminal/JSON-LD.
- Delete allowed; seed keys prevent recreation only if doc missing on rerun (documented).

### 11.4 Media library

1. `/admin/media` grid of uploaded assets (thumbnails via `/api/media/<id>`), metadata, alt status, usage count, upload date; drag/drop or button upload.
2. Upload → validation (type/size/magic bytes/sharp) → progress → success card; errors specific ("PNG/JPEG/WebP only", "Max 5 MB", "Image could not be decoded").
3. Edit alt text inline → save (audit).
4. Delete → service scans references. Used → dialog lists where used with links, cannot delete. Unused → confirm → delete (audit).
5. Orphan assets from removed content become deletable after references cleared.

---

## 12. Keyboard, Command Palette, Navigation, and Theme Flows

### 12.1 Command palette

1. Anywhere on public pages: `Ctrl+K` (Windows/Linux) or `Cmd+K` (macOS) opens palette; clicking nav trigger does the same. Opening does not fire when focus is in an input? — Requirement: still opens from anywhere except when an IME composition is active; if focus is inside terminal input, `Ctrl/Cmd+K` opens palette (standard) and terminal retains its own text.
2. Dialog opens; focus lands in search input; background inert; recent/static groups shown immediately:
   - **Navigate:** Home, About, Projects, Lab, Learning, Journal, Collaborate, Contact
   - **Actions:** Toggle theme, Open Terminal (→ `/lab?tool=terminal`), Open Playground, View Résumé
3. Typing "sent" → debounced `/api/search?q=sent` → groups (Projects, Learning, Journal, Experiments) with title, meta, Sample badge if sample. Up/Down moves active item; Enter navigates; Esc closes and returns focus to trigger/previous element.
4. Empty query hides search groups; short query (<2 chars) shows hint. No results → "No matches for '…'" plus navigation still available.
5. Search error → inline "Search unavailable right now. Navigation still works." Static commands remain functional.
6. Toggle theme executes immediately and closes the palette with the new theme applied; focus returns to the palette trigger. The changed theme is the feedback (no toast).
7. View Résumé: if configured, opens URL in new tab; if not, disabled item with hint "Résumé not configured yet" (no dead click); alternatively navigates to `/about#resume` where disabled state explains. Plan: disabled + hint.

### 12.2 Mobile navigation flow

1. Top bar: wordmark, availability dot (link to `/contact` with `aria-label`), theme toggle, menu button (44 px).
2. Bottom dock: Home, Work (Projects), Lab, Learn (Learning), More. Active route highlights matching section (e.g., `/projects/[slug]` → Work active). Tapping More opens bottom sheet with all routes + availability label + résumé + social links + theme switch.
3. Opening sheet: focus trap; background `inert`; Escape/overlay/close button closes; focus returns to More button. Bottom dock hidden beneath modal overlay.
4. Navigating closes sheet and moves focus/scroll to top of new page; `aria-current` updates.
5. On 768–1023 px, dock layout still used (touch-friendly), content grids expand to 2 columns.
6. At ≥1024 px, desktop floating nav replaces top bar + dock; no hydration flash of wrong nav (CSS media queries control visibility where possible; `useMediaQuery` only for behavior like keyboard label).

### 12.3 Theme flow

1. First visit: dark theme (server/html has `class="dark"` or default tokens; no flash). next-themes with `defaultTheme="dark"`, `enableSystem={false}`, `attribute="class"`, storage key `aditya-theme`.
2. Toggle in nav / mobile sheet / palette → class switches on `<html>`, `color-scheme` updates, preference persists in localStorage.
3. All components use semantic tokens; code/terminal surfaces stay dark; placeholder art and OG unaffected. Charts/icons inherit currentColor.
4. No transition flash: optional 150 ms color transition only when `prefers-reduced-motion` is not set; content never re-animates or shifts. Focus remains on toggle.

### 12.4 Keyboard shortcuts summary

| Shortcut | Context | Action |
|---|---|---|
| `Ctrl/Cmd+K` | Global public | Open command palette |
| `Esc` | Palette, dialogs, sheet, lightbox | Close topmost overlay, restore focus |
| `↑` / `↓` | Terminal, palette | Command history / move active result |
| `Enter` | Terminal, palette | Run command / select result |
| `Ctrl/Cmd+Enter` | Playground editors | Run preview |
| `←` / `→` | Tabs, category chips (roving), gallery lightbox | Move between items |
| Tab / Shift+Tab | Everywhere | Standard focus order; focus trapped only inside modal surfaces |

Single-key shortcuts (other than when a control has focus and arrows/Enter are expected) are avoided so screen-reader and typing users are not disrupted.

---

## 13. Error, Empty, Offline, and Degraded Flows

| Scenario | Visitor experience | System behavior |
|---|---|---|
| Unknown route | Branded 404 ("command not found") with links to Home/Projects/Lab/Learning/Contact | `notFound()` / `not-found.tsx`; 404 status |
| Unknown/draft/archived slug | Same 404 (no info leak) | Service returns null; notFound |
| Renamed slug | Permanent redirect to new URL | `previousSlugs` lookup + `permanentRedirect` |
| DB down on public page | Route error boundary with "Couldn't load this section" + Retry + Home link | Error logged server-side; no stack trace; `error.tsx` reset; health check 503 |
| DB down on form submission | Inline error + toast "Couldn't send right now. Please try again." Inputs preserved | 500 generic JSON; log |
| Command palette search fails | Inline "Search unavailable; navigation still works." | Non-2xx/timeout → catch; static commands unaffected |
| Playground frame fails to load | Preview area shows "Preview couldn't start. Run again."; console empty | iframe `onerror`/timeout; Run retries |
| Lab experiment demo throws | Demo panel error boundary with fallback and write-up still visible | Client error boundary around demo; logs |
| Admin action fails validation | Field errors + summary; form state preserved | ActionResult with `fieldErrors` |
| Admin session expires mid-edit | On save, 401 → redirect to login with toast; unsaved form state may be lost — warn via beforeunload guard while dirty | `requireAdmin` throws/redirects; client detects 401 |
| Network lost while editing | Browser offline; submit fails with retryable toast; inputs preserved | Fetch rejects; no partial server write |
| Image broken/unavailable | `SmartImage` fallback panel with project initials / neutral placeholder art; alt preserved | Error state in image component (client) or onError; layout not shifted |
| Empty lists | Designed empty state + action (clear filters, create, browse all) | Server pages render EmptyState component |
| Missing optional settings | Section omitted or honest disabled state; no layout collapse | Components handle nulls; health checklist nudges admin |
| Rate limited | Clear message with wait time; submission preserved; try later | 429 + `Retry-After`; no record created |
| Honeypot triggered | Bot sees generic success | No persistence, no notification, no audit noise beyond counter |

**Error copy rules:** Say what happened, what to do next, and preserve user work. Never show stack traces, Mongo errors, IDs of internals, or blame the user.

---

## 14. Operator Flows (Setup, Seed, Testing, Deploy)

### 14.1 Local start

```
npm install
cp .env.example .env.local        # set MONGODB_URI, IP_HASH_SECRET, NEXT_PUBLIC_SITE_URL
docker compose up -d mongo
npm run db:indexes
npm run db:seed                   # idempotent; inserts sample content
npm run admin:create              # interactive; hidden password
npm run dev                       # http://localhost:3000
```

Expected seed output: categories inserted (≈ 40 across kinds), profile/settings 2, social links 2, skills 18, experience 1, education 1, projects 6, activities 5, articles 3, learning 9–12, experiments 3, opportunities 3; no admin; rerun inserts 0.

### 14.2 Content update flow after launch

Admin edits → save → audit → cache invalidation → verify public page. For emergency content changes, same flow; no deploy required. Design/code changes follow normal git/deploy pipeline; content lives in DB (not overwritten by deploy).

### 14.3 Seed rerun policy

Running `npm run db:seed` against production is blocked unless `ALLOW_PRODUCTION_SEED=true`; docs advise against running on production after launch because missing sample records would be restored. Owner edits are never overwritten. To remove all sample content for launch, admin deletes/archives sample items and does not rerun seed (or uses a future explicit cleanup script, out of scope).

### 14.4 Deployment smoke flow (Phase 7)

1. Build succeeds with production env and DB reachable.
2. `GET /` 200, correct CSP/security headers, assets load, no console errors.
3. `/projects`, a detail page, `/learning`, `/journal`, `/lab`, `/collaborate`, `/contact` render correctly with seeded data.
4. `/admin` redirects to `/admin/login`; login works with created admin; CRUD save reflects publicly.
5. Submit a test contact + collaboration request → records visible in admin → delete test records.
6. Playground blocks network/parent access; sample edits run; console works.
7. `/sitemap.xml`, `/robots.txt`, OG image, JSON-LD valid; `/api/health` 200.
8. Mobile viewport checks (360, 390, 768) and keyboard checks pass.
9. Backup verified/restore plan documented.

---

## 15. Flow-to-Requirement Traceability

| Flow | Primary requirements |
|---|---|
| 1 Home orientation | HOME-01…11, NAV-01…07 |
| 2 Recruiter path | ABOUT-01…06, PROJ-01…08, CONTACT-01…04 |
| 3 Lab | LAB-01…09 |
| 4 Learning | LEARN-01…08 |
| 5 Journal | JRN-01…06 |
| 6 Collaboration | COLLAB-01…07 |
| 7 Contact | CONTACT-01…04 |
| 8 Auth/session | AUTH-01…07, ADM-01, ADM-13, ADM-14 |
| 9 Content lifecycle | ADM-03…12, CNT-01…06 |
| 10 Settings/profile | ADM-04, ADM-10, HOME-04, HOME-05, HOME-07 |
| 11 Taxonomy/media/links | ADM-08, ADM-09, CNT-05 |
| 12 Keyboard/nav/theme | NAV-01…07, LAB-01, LAB-02 |
| 13 Degraded states | NFR 6.3, 6.6; all error/empty requirements |
| 14 Operator flows | NFR 6.7, ADM-13, CNT-02, deployment criteria |
