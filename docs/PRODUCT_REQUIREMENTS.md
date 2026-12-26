# ADITYA.DEV — Product Requirements

- **Status:** Phase 1 draft — awaiting owner approval
- **Version:** 1.0 (2026-12-25)
- **Owner:** Aditya Bapusaheb Chaudhari
- **Product:** ADITYA.DEV — a developer portfolio, learning hub, lab, journal, and collaboration platform in one editable system

---

## 1. Product Vision

ADITYA.DEV should feel like **the digital workspace of a developer**, not a brochure page. It combines:

1. A credible, editorial portfolio for recruiters and hiring managers.
2. A hands-on playground for developers who like to poke at things.
3. A friendly learning hub for students and early-career developers.
4. A collaboration surface for people who want to build something together.
5. A private admin workspace so Aditya can update every public word without touching source code.

The experience must be **distinctive, fast, accessible, honest, and maintainable**. Visual quality is a functional requirement, not a finishing step.

### Product principles

| Principle | What it means in practice |
|---|---|
| Honest by default | No invented awards, metrics, clients, testimonials, achievements, or "live" data. Unverified content is visibly marked as sample or omitted. |
| Content is data | Public copy, projects, resources, stats, links, and settings come from MongoDB and are editable in `/admin`. Code should not need editing for routine updates. |
| Workspace, not template | Editorial typography, asymmetric layouts, engineering-precision details, and purposeful motion. No generic card grids or default component-library look. |
| Mobile is designed, not squeezed | Layouts and navigation are purpose-built for 360–430 px screens. Nothing essential is hidden on small screens. |
| Public-safe professional work | Company work is represented only through sanitized, approved summaries. No confidential architecture, code, credentials, customers, or internal data. |
| Demonstrate, don't claim | The Lab, code playground, terminal, and learning content show capability instead of listing adjectives. |
| Secure and observable | Authorization is enforced server-side; failures are explicit; limits, validation, and tests exist before launch. |

---

## 2. Goals and Non-Goals

### Goals

- Launch a premium, memorable public site covering Home, About, Projects, Developer Lab, Learning Hub, Journal, Collaborate, and Contact.
- Make every public content type manageable through a secure admin dashboard with CRUD, publish/unpublish, previews, image uploads, taxonomy, and SEO fields.
- Store collaboration requests and contact messages in MongoDB with validation, spam protection, rate limiting, and optional admin email notifications.
- Provide genuinely working interactions: interactive terminal, tech stack explorer, sandboxed code playground, experiments, command palette, project filters, learning/Journal search, and forms.
- Achieve strong Core Web Vitals, WCAG 2.2 AA-oriented accessibility, and complete SEO fundamentals.
- Ship with idempotent seed data that is clearly identified where it is illustrative.
- Keep the codebase modular and documented enough for a single developer to maintain.

### Non-goals for v1

- A full LMS with payments, video streaming, cohorts, or student accounts.
- Public user registration or social features.
- Real-time GitHub activity sync, live presence, or analytics dashboards. (The Activity model is designed so GitHub sync can be added later.)
- Multi-tenant support or multiple independent portfolios.
- Rich-text WYSIWYG editing; Markdown is the content format.
- Native mobile applications.
- AI chat features or generative content in the product.
- Storing or processing payment information.

---

## 3. Personas and Jobs to Be Done

| Persona | Primary need | Key paths |
|---|---|---|
| **Recruiter / Hiring Manager** | Quickly judge credibility, stack fit, and communication quality; download résumé. | Home → About → Projects → Project detail → Contact / Résumé |
| **Senior Developer / Peer** | See how Aditya thinks and builds; inspect technical depth and experiments. | Home → Projects → Architecture sections → Lab → Terminal / Playground |
| **Student / Beginner Developer** | Find clear, practical learning paths and resources. | Learning → Category / Roadmap → Resource detail → Journal |
| **Potential Collaborator** | Understand what Aditya is open to and start a project conversation. | Home CTA → Collaborate → Opportunity → Request form |
| **Returning Visitor / Reader** | Read new journal entries and see recent activity. | Journal → Article → Related posts / Share |
| **Aditya (Owner/Admin)** | Update content, publish work, triage messages, manage links and settings without code changes. | `/admin/login` → Dashboard → Module → Save / Publish → Public page |

### Core visitor questions the site must answer quickly

1. Who is Aditya and what does he build?
2. What is he working on, learning, and exploring now?
3. What has he actually built, and what does the work look like?
4. Can I see him solve problems in the open? (Lab, Journal, Learning)
5. How can I learn from him or work with him?
6. Where can I find his verified profiles and contact him?

---

## 4. Content Authenticity Policy

This policy is binding for design, copy, seed data, and admin defaults.

### 4.1 Confirmed facts (safe to publish as seed content)

- Name: Aditya Bapusaheb Chaudhari.
- Current role: Junior Software Developer at Akarvi Labs Pvt. Ltd.
- Company website: `https://akarvi.com`.
- Education: M.Sc. Computer Science.
- Professional identity / stacks listed by owner: Full-Stack Software Developer; Java; Spring Boot; React; Next.js; Node.js; React Native; AI-assisted development.
- Tools listed by owner for the Lab: JavaScript, TypeScript, Tailwind CSS, Express, MongoDB, MySQL, PostgreSQL, Git, Docker, Linux, AWS.
- Focus areas named by owner: System Design, Cloud Infrastructure, AI-powered development, Full-stack architecture, React Native.
- Project names supplied by owner: Ecomax E-Care CRM, Maison Luxora, MediPulse, SentinelX, plus experimental work.
- Learning categories named by owner: Java Development, Spring Boot, MERN Stack, Next.js, React Native, Git and GitHub, Docker and DevOps, System Design, AI Development.

Anything beyond these facts is **not** confirmed unless the owner supplies it or approves seeded copy.

### 4.2 Content states

Every editable content record carries explicit flags so honesty is visible in both admin and, where relevant, the public UI.

| Flag / state | Meaning | Public behavior |
|---|---|---|
| `status: "published"` | Approved to appear publicly. | Rendered. |
| `status: "draft"` | Work in progress. | Never rendered publicly; admin-only. |
| `status: "archived"` | Retired content kept for history. | Not listed; detail route returns `404` (or `410` behavior handled by not-found). |
| `isSample: true` | Illustrative seed content written to demonstrate the system, not a verified claim. | Rendered with a visible **Sample** badge/banner. Sample detail pages are `noindex` and excluded from the sitemap. |
| `needsReview: true` | Admin-only flag on seed facts derived from the owner's prompt that still need details or confirmation (e.g., institution name, start date). | Not shown as a public warning unless fields are missing; missing fields are omitted gracefully. Dashboard health checklist surfaces the count. |
| Missing optional fields | Data the owner has not supplied (GitHub URL, LinkedIn URL, email, résumé URL, dates, institution, live links). | Field is omitted; CTA shows an honest non-broken state (hidden or clearly disabled) and never links to a fake URL. |

### 4.3 Statistics and activity

- Stats are editable records. Seed values are only used where they can be derived honestly from confirmed facts; otherwise they are stored as placeholders (`value: null`) and display as "Pending" / hidden rather than as invented numbers.
- Activities seeded to demonstrate the timeline are `isSample: true`.
- "Live Developer Status" is a **manually curated snapshot**, labeled with its last-updated timestamp. The UI must not imply real-time tracking, presence, or automatic syncing.

### 4.4 Professional / employer work

For any project connected to employment or clients (including Ecomax E-Care CRM unless the owner confirms otherwise):

- Use a sanitized overview only; no proprietary architecture, internal URLs, code, customer data, credentials, or business metrics.
- Mark seeded descriptions, stacks, links, and architecture sections as sample/placeholder until the owner confirms them.
- Support a visible "sanitized public overview" notice field on projects.
- GitHub and live links are optional and omitted when private.

### 4.5 Journal and learning samples

- Sample articles and resources are realistic examples written to demonstrate the reading experience. They are flagged `isSample: true`, carry a visible sample notice, and are not written as first-person claims of events that did not happen.
- The owner can edit a sample into real content and clear the flag in admin.

---

## 5. Functional Requirements

Priorities: **P0 = required for launch**, **P1 = required unless explicitly deferred**, **P2 = nice-to-have / later**.

### 5.1 Global shell and navigation

| ID | Requirement | Priority |
|---|---|---|
| NAV-01 | Desktop floating glass navigation contains logo `ADITYA.DEV`, links Home, About, Projects, Lab, Learning, Journal, Connect, theme toggle, availability indicator, and a command-palette trigger. Journal is added to the owner's requested six links for discoverability. | P0 |
| NAV-02 | Mobile/tablet (<1024 px) uses a compact top bar (logo, availability indicator, theme toggle, menu button) plus an accessible bottom dock (Home, Work, Lab, Learn, More). "More" opens a sheet listing every route, availability label, résumé, and theme control. | P0 |
| NAV-03 | Active route is indicated visually and via `aria-current="page"`; mobile dock marks the active section. | P0 |
| NAV-04 | Footer provides a large brand statement, sitemap, social links (only configured ones), availability snapshot, and dynamic copyright year. | P0 |
| NAV-05 | Skip-to-content link, visible focus rings, and landmark regions exist on every public page. | P0 |
| NAV-06 | Command palette opens with `Ctrl+K` / `Cmd+K`, supports keyboard navigation, Escape to close, focus trap, focus restore, and actions: navigate, search projects/learning/journal/experiments, open Lab, open Contact, toggle theme, view résumé. | P0 |
| NAV-07 | Theme toggle switches dark-first default to light theme, persists preference, has no flash of incorrect theme, and respects contrast requirements. | P0 |

### 5.2 Module 1 — Interactive Home

| ID | Requirement | Priority |
|---|---|---|
| HOME-01 | Asymmetric hero: status line, editable large heading (default: "Building ideas into digital experiences."), short introduction, primary CTA "Explore My Work" → `/projects`, secondary CTA "Let's Collaborate" → `/collaborate`, and social links (only configured). | P0 |
| HOME-02 | Hero right side contains an original, lightweight developer identity visual: an interactive terminal window ("aditya.os") with a profile/system card and working commands `help`, `about`, `skills`, `projects`, `contact`, `clear`, `whoami`, `stack`, `focus`, `social`. | P0 |
| HOME-03 | Terminal supports keyboard input, command history (Up/Down), accessible live output, and meaningful responses sourced from database content. No secrets or admin-only data are exposed. | P0 |
| HOME-04 | Live Developer Status widget displays: current working status, current focus, technologies being explored, latest published project, and last-updated timestamp, all editable from admin. Labels itself as a manually updated snapshot. | P0 |
| HOME-05 | Quick statistics strip renders editable stats (value, prefix/suffix, label, note, placeholder flag, visibility). Missing/placeholder values are presented honestly. | P0 |
| HOME-06 | Featured Projects section shows an asymmetric editorial grid with category filter: All, Full Stack, Frontend, Backend, Mobile, AI / Experimental. Filters animate smoothly, respect reduced motion, and handle empty states. | P0 |
| HOME-07 | Each project card shows title, short description, category, stack, thumbnail (or custom placeholder mockup with placeholder label), and stage/status. Sample badge shown when `isSample`. | P0 |
| HOME-08 | Current Focus section displays editable "What I am currently exploring" items with title, description, icon, and optional note; sticky editorial heading on desktop. | P0 |
| HOME-09 | Latest Activity timeline displays published activities (type, title, description, date, optional link), with sample badges for sample entries and an honest empty state when none exist. | P0 |
| HOME-10 | Collaboration CTA panel: "Have an idea? Let's build something meaningful." with "Start a Collaboration" → `/collaborate` and "Contact Me" → `/contact`. | P0 |
| HOME-11 | Home sections tolerate missing/empty data without breaking layout: each section either renders its designed empty state or is hidden based on settings. | P0 |

### 5.3 Module 2 — About

| ID | Requirement | Priority |
|---|---|---|
| ABOUT-01 | Editorial hero with profile plate (monogram/portrait if uploaded), role, company, degree, and availability. No stock photography. | P0 |
| ABOUT-02 | Sections: My Story; Professional Journey timeline; Education; What I Believe About Software Development; My Development Philosophy; My Goals; Personal Interests. Empty optional sections show a graceful fallback or are omitted. | P0 |
| ABOUT-03 | Journey timeline supports company, company URL, role, duration (or "Present" / "Dates to be added"), description, skills, and achievements. Achievements are rendered only when owner-entered. | P0 |
| ABOUT-04 | Education entries support institution (optional until supplied), degree, field, dates, description, and highlights. | P0 |
| ABOUT-05 | Downloadable résumé section uses a configurable PDF URL; if unset, the control is clearly disabled with an explanation instead of a broken link. | P0 |
| ABOUT-06 | All About copy, timeline entries, education, and beliefs/philosophy/goals/interests are editable in admin. | P0 |

### 5.4 Module 3 — Project Explorer and Project Details

| ID | Requirement | Priority |
|---|---|---|
| PROJ-01 | `/projects` lists published projects with server-backed search (title, summary, stack, tags), category filter (All + categories), technology filter, sort (Featured, Newest, A–Z, Recently updated), pagination, and clear-filters action. | P0 |
| PROJ-02 | Grid/list view toggle persists in `localStorage`; state and filters are represented in the URL for shareability and back-button support. | P0 |
| PROJ-03 | Filtering/searching produces a smooth transition (and is instant/no-JS-safe via GET form fallback where practical), with loading indicator and empty state. | P0 |
| PROJ-04 | Project detail page contains: breadcrumb, title, summary, category, stage, sample/sanitized notice, tech stack, links, hero visual, Overview, Problem Statement, Solution, Architecture (decisions/diagram), Technologies, Key Features, Challenges, Screenshots gallery (accessible lightbox), GitHub link, Live deployment link, next-project CTA. Missing sections are omitted cleanly. | P0 |
| PROJ-05 | Private/unavailable links are not rendered as dead buttons; project can show an optional note such as "Repository private". | P0 |
| PROJ-06 | Slug changes preserve old URLs via `previousSlugs` → permanent redirect to canonical slug. | P1 |
| PROJ-07 | Seed projects: Ecomax E-Care CRM, Maison Luxora, MediPulse, SentinelX, plus at least two experimental/lab projects, all flagged as sample/sanitized until owner verifies. | P0 |
| PROJ-08 | Project detail pages generate SEO metadata, canonical URL, Open Graph/Twitter tags, JSON-LD, and are included in the sitemap only when published, non-sample, and indexable. | P0 |

### 5.5 Module 4 — Developer Lab

| ID | Requirement | Priority |
|---|---|---|
| LAB-01 | `/lab` presents a tool switcher for Terminal, Tech Stack Explorer, Code Playground, and Experiments Gallery. Tool state is deep-linkable (`?tool=` / hash); CodeMirror is loaded only when needed. | P0 |
| LAB-02 | Full Interactive Terminal supports `help`, `whoami`, `about`, `skills`, `stack`, `projects`, `contact`, `clear`; includes command history, accessible output, and a mobile-friendly input. | P0 |
| LAB-03 | Tech Stack Explorer groups skills by category (Frontend, Backend, Database, Mobile, Tools, AI / Other) and shows name, description, and role/usage note on selection. Category/tech state is keyboard operable. | P0 |
| LAB-04 | Code Playground provides HTML, CSS, and JavaScript editors with Run, Reset, Copy, console output, and responsive preview. On mobile, editors are tabbed. Draft can persist locally in `localStorage`. | P0 |
| LAB-05 | Playground output executes only inside a dedicated sandboxed iframe (`sandbox="allow-scripts"`, opaque origin, no same-origin/top-navigation/popups/forms) with restrictive local CSP, no network access, no access to app cookies/DOM, and no `eval` in the main app. | P0 |
| LAB-06 | Experiments Gallery lists published experiments with type, status, tech, and interactive preview marker. Each has a dedicated page `/lab/experiments/[slug]`. | P0 |
| LAB-07 | Experiments whose `demoKey` maps to a registered in-app interactive component render that component. Experiments without an interactive component show a complete write-up/media/links view without pretending to be interactive. | P0 |
| LAB-08 | Admin can create, edit, publish/unpublish, delete experiments and choose a registered `demoKey` from a fixed list (never arbitrary code execution from the DB). | P0 |
| LAB-09 | Seed experiments include at least two genuinely interactive in-app demos (e.g., an easing/typography/color/contrast mini-tool) flagged as sample, plus one prototype case study. | P1 |

### 5.6 Module 5 — Learning Hub

| ID | Requirement | Priority |
|---|---|---|
| LEARN-01 | `/learning` lists published resources with search, category filter (nine seeded categories), difficulty filter, resource-kind filter, sort, and pagination; state in URL. | P0 |
| LEARN-02 | Categories seeded: Java Development, Spring Boot, MERN Stack, Next.js, React Native, Git and GitHub, Docker and DevOps, System Design, AI Development. Admin can add/rename/hide categories. | P0 |
| LEARN-03 | Resource kinds: Roadmap, Tutorial, Note, Resource, Tool, Project Idea, Interview Prep. Learning roadmaps render structured steps. | P0 |
| LEARN-04 | Resource cards show title, summary, category, difficulty, kind, estimated reading time, and sample badge when applicable. | P0 |
| LEARN-05 | Resource detail page shows title, metadata, Markdown content with safe rendering, table of contents for long content, roadmap steps (if any), external references, sample notice, related resources, and a collaboration CTA. | P0 |
| LEARN-06 | Admin can create, edit, publish/unpublish, delete learning resources, manage categories, references, roadmap steps, and SEO. | P0 |
| LEARN-07 | Initial seed includes at least one sample resource or roadmap per category, flagged as sample. | P1 |
| LEARN-08 | Architecture remains extensible for future learning paths, progress tracking, or video without implementing them now. | P1 |

### 5.7 Module 6 — Journal / Developer Log

| ID | Requirement | Priority |
|---|---|---|
| JRN-01 | `/journal` lists published articles with featured article treatment, search, category filter (Development Journey, Technical Articles, Lessons Learned, Project Development, Career Growth, Experiments), pagination, and reading time. | P0 |
| JRN-02 | Article page provides editorial layout, author block, reading time, table of contents, Markdown content, sample notice when applicable, social sharing (native share where supported, X/LinkedIn/copy link), related posts, and prev/next or back link. | P0 |
| JRN-03 | Markdown rendering is sanitized by default (no raw HTML execution); heading IDs power the table of contents. | P0 |
| JRN-04 | Admin can manage articles with write/preview Markdown editor, category, tags, cover image, status, publish date, featured flag, SEO fields, and reading time. | P0 |
| JRN-05 | Seed includes at least three realistic sample articles across categories, flagged as sample and shown with a notice. | P0 |
| JRN-06 | Article pages provide article-specific metadata, canonical URL, Open Graph/Twitter tags and `Article` JSON-LD. | P0 |

### 5.8 Module 7 — Collaboration Hub

| ID | Requirement | Priority |
|---|---|---|
| COLLAB-01 | `/collaborate` explains collaboration opportunities across six types: Student Projects, Open-Source Projects, Hackathons, Technical Discussions, Startup Ideas, Learning Groups. | P0 |
| COLLAB-02 | Collaboration opportunities are DB-driven with title, summary, description, type, status (Open, In Progress, Completed), skills needed, and optional link; users can filter by status. | P0 |
| COLLAB-03 | Collaboration request form fields: Name, Email, Role, Collaboration Type, Project Description, Relevant Links (up to 5), consent checkbox. Client-side validation via React Hook Form + Zod; server-side Zod validation; accessible errors and success state with reference ID. | P0 |
| COLLAB-04 | Submissions persist to MongoDB as `CollaborationRequest` with status `new`, IP hash, user agent, timestamps. Rate limit per IP and email. Honeypot + minimum completion time + link-count limits block basic spam. Optional Turnstile integration can be enabled by env keys without code changes. | P0 |
| COLLAB-05 | Optional admin notification email is sent when configured (Resend API); failure to send never loses the stored submission. | P1 |
| COLLAB-06 | Admin can list, search, filter, view, update status, add private notes, and delete/archive requests; sidebar shows unread/new counts. | P0 |
| COLLAB-07 | Admin can CRUD collaboration opportunities with Open/In Progress/Completed status and publish state. | P0 |

### 5.9 Module 8 — Contact & Connect

| ID | Requirement | Priority |
|---|---|---|
| CONTACT-01 | `/contact` shows availability status, public email, GitHub, LinkedIn, other configured social links, and collaboration CTA. Unconfigured channels show clear non-broken states. | P0 |
| CONTACT-02 | Contact form fields: Name, Email, Subject, Message, consent checkbox. Client + server validation, honeypot/time-trap, rate limiting, DB persistence as `ContactMessage`, accessible confirmation with reference ID. | P0 |
| CONTACT-03 | Optional admin notification email mirrors collaboration notifications. | P1 |
| CONTACT-04 | Admin can list, search, filter, view, update status (New, Read, Replied, Archived, Spam), add notes, and delete/archive messages. | P0 |

### 5.10 Admin Dashboard

| ID | Requirement | Priority |
|---|---|---|
| ADM-01 | `/admin` is protected by secure authentication. Unauthenticated page requests redirect to `/admin/login`; unauthenticated admin API requests return `401`; unauthorized server actions are rejected server-side. | P0 |
| ADM-02 | Dashboard shell: sidebar navigation, topbar with breadcrumbs, "View site", admin menu, logout; responsive drawer on tablet/mobile; accessible keyboard navigation. | P0 |
| ADM-03 | Overview shows published/draft counts, new/read messages, recent submissions, recent admin activity, quick actions, and a **Content Health** checklist (placeholder stats, missing email/social links/résumé, sample content still published, entries needing review). | P0 |
| ADM-04 | Modules: Overview, Profile, Projects, Skills, Experience, Education, Activities, Learning Resources, Articles, Experiments, Collaboration Requests, Collaboration Opportunities, Contact Messages, Social Links, Categories & Tags, Media Library, Website Settings, Account (password change). | P0 |
| ADM-05 | CRUD module pattern: searchable/filterable list, create/edit forms, delete with confirmation, publish/unpublish, preview (for Markdown/learning/article content), unsaved/success/error feedback, and validation errors mapped to fields. | P0 |
| ADM-06 | Markdown editor with Write/Preview tabs, minimal formatting toolbar, word count/reading time, and accessible textarea fallback. | P0 |
| ADM-07 | Reusable repeatable-field editor for arrays (features, challenges, roadmap steps, stats, focus areas, references, beliefs, philosophy, achievements, etc.) with add, remove, and reorder controls. | P0 |
| ADM-08 | Image uploader validates type by magic bytes and size, re-encodes with `sharp` to WebP, strips metadata, caps dimensions, stores in MongoDB `MediaAsset`, and serves via cacheable `/api/media/[id]`. No SVG uploads. Alt text supported. | P0 |
| ADM-09 | Category management per taxonomy kind; tag management supports rename and delete across content; used categories cannot be deleted without reassignment. | P0 |
| ADM-10 | Profile/settings forms cover hero, availability, short bio, stats, focus areas, CTAs, beliefs/philosophy/goals/interests, résumé URL, contact email, footer note, SEO defaults, and notification email. | P0 |
| ADM-11 | SEO fields (title, description, OG image, noIndex) are available on Projects, Articles, Learning Resources, and Experiments, with character-count guidance and previews of search/social appearance. | P1 |
| ADM-12 | Admin actions are audit-logged (who, what, when). Passwords are never logged. | P1 |
| ADM-13 | Initial admin is created only through a CLI setup script with hidden password input or generated strong password; no default credentials exist in code, seed, docs, or UI. | P0 |
| ADM-14 | Account page allows changing password (requires current password) and revoking all other sessions. | P1 |

### 5.11 Authentication and sessions

| ID | Requirement | Priority |
|---|---|---|
| AUTH-01 | Passwords hashed with Argon2id (`@node-rs/argon2`) with sane memory/time parameters. | P0 |
| AUTH-02 | Sessions are random 256-bit tokens; only a SHA-256 hash is stored in `AdminSession`; cookie is `HttpOnly`, `SameSite=Lax`, `Secure` in production, path `/`, with explicit expiry. | P0 |
| AUTH-03 | Login rate limited per IP and account; repeated failures trigger a temporary lockout with generic error messaging. | P0 |
| AUTH-04 | Logout revokes the session server-side and clears the cookie. Deactivated admins and revoked sessions lose access immediately. | P0 |
| AUTH-05 | CSRF protection: Next.js Server Actions origin checks, plus explicit same-origin validation on mutating admin route handlers; cookies are not accepted for cross-site state changes. | P0 |
| AUTH-06 | `src/proxy.ts` performs optimistic redirects/401s using cookie presence only; authoritative session verification is repeated in server layouts, every admin server action, and every admin route handler. | P0 |
| AUTH-07 | Security headers (CSP tuned, HSTS in production, frame-ancestors none, nosniff, referrer policy, permissions policy) are configured and tested. | P0 |

### 5.12 Content and taxonomy

| ID | Requirement | Priority |
|---|---|---|
| CNT-01 | All public content is read from MongoDB through server-only service/query functions; no module depends on hardcoded copies of editable content. Static UI labels and design copy may stay in code. | P0 |
| CNT-02 | Seed script is idempotent: upserts by stable `seedKey`/singleton key with `$setOnInsert`, never overwrites edited content, and can be re-run safely. | P0 |
| CNT-03 | Content types support draft/published/archived states and `publishedAt` where public. | P0 |
| CNT-04 | All URL slugs are unique, normalized, immutable-safe with `previousSlugs` redirects on routable content. | P1 |
| CNT-05 | Categories are DB-driven by taxonomy kind with seeded defaults; tags are normalized slugs. | P0 |
| CNT-06 | Public reads use tag-based caching; admin mutations invalidate affected tags/paths so edits appear on the next request. | P0 |

---

## 6. Non-Functional Requirements

### 6.1 Responsive design

- Must be intentionally designed and visually verified at **360, 375, 390, 430, 768, 1024, 1280, 1440, and 1920 px** widths (plus ultrawide >1920).
- No horizontal page scrolling at any tested width; code blocks, terminal, tables, and long tokens wrap or scroll within their own containers.
- Touch targets ≥ 44×44 px on touch layouts; bottom dock respects `env(safe-area-inset-bottom)`.
- Essential content and navigation remain available at 360 px (via the mobile sheet and dock).

### 6.2 Accessibility target: WCAG 2.2 AA-oriented

- Semantic landmarks, one `h1` per page, logical heading order, skip link.
- Keyboard access to all interactive controls; visible 2 px focus indicators with sufficient contrast.
- Accessible names, labels, descriptions, and error associations on forms; error summary announced.
- Dialogs/palette/sheet/menu: focus trap, Escape closes, focus returns to trigger.
- Status is never conveyed by color alone.
- Contrast targets: body text ≥ 4.5:1, large text and UI boundaries ≥ 3:1. Accent lime is not used for small body text on light backgrounds without a darker token.
- `prefers-reduced-motion`: removes typing animations, pulses, parallax-like movement, layout animations, cursor effects, and long transitions; content is immediately visible.
- Automated axe checks on key routes plus manual keyboard and screen-reader spot checks.

### 6.3 Performance budgets (mobile, production build)

| Metric | Target |
|---|---|
| Lighthouse Performance (mobile) | ≥ 90 |
| Lighthouse Accessibility / Best Practices / SEO | ≥ 95 each |
| LCP (field-lab proxy, mobile) | ≤ 2.5 s |
| CLS | ≤ 0.1 |
| INP | ≤ 200 ms |
| Initial client JS on Home (gzip, first load) | Target ≤ 180 KB; investigate if >220 KB |
| Fonts | Self-hosted via `next/font`, subset `latin`, `display: swap` |
| Images | Next Image optimization, responsive `sizes`, lazy below fold, priority only for true LCP image |

Techniques: Server Components by default; client islands only where interaction demands; `next/dynamic` for CodeMirror; Motion's `LazyMotion`/`m` where practical or CSS transitions; no charting library; lean DB projections; parallel queries; cached public reads.

### 6.4 SEO

- Dynamic metadata for every route; title template; canonical URLs from `NEXT_PUBLIC_SITE_URL`.
- Open Graph and Twitter card tags; static branded default OG image plus generated per-item OG images where feasible.
- `sitemap.xml` and `robots.txt` generated from code; `/admin` disallowed; preview/staging blocked via env.
- JSON-LD: `Person` + `WebSite` (home), `BreadcrumbList`, `CreativeWork`/`SoftwareSourceCode` (projects), `Article` (journal), `LearningResource` (learning). Serialized safely.
- Sample detail pages `noindex, follow` and excluded from sitemap; lists remain indexable.
- Semantic HTML and descriptive internal links.

### 6.5 Security

- Validate all untrusted input with Zod on the server; never pass request objects into Mongoose queries; allowlist update fields; escape regex input.
- No secrets in client bundles; only `NEXT_PUBLIC_*` values reach the browser. `.env*` ignored except `.env.example`.
- No raw HTML rendering; Markdown without raw HTML; URL protocol allowlist (`https:`, `http:` for links, `mailto:` for email); JSON-LD escaping.
- Uploaded files: 5 MB raw limit, MIME + magic-byte validation, `sharp` decode and re-encode to WebP, dimension cap, no SVG/GIF, no original filename path use, stored in DB, served with `nosniff` and immutable caching.
- Media library delete checks references first.
- Database user has least privilege on the app database.
- Rate limits are MongoDB-backed and survive serverless instances: login, contact, collaboration, search, and upload protections.
- No claim of security without tests; Phase 6 includes explicit authz/CSRF/injection/upload tests documented in the test report.

### 6.6 Reliability and error handling

- Every data-backed route has loading skeleton, empty state, and error boundary/fallback.
- Server errors are logged with context server-side; user-facing messages are generic and actionable.
- Forms never lose user input on a server error; disable submit while pending; prevent duplicate submissions.
- Database outages produce branded error states, not stack traces.
- Health/diagnostic info is server-only.

### 6.7 Maintainability and documentation

- Strict TypeScript (no ignored build errors), ESLint clean, reusable feature modules, no giant monolithic page components.
- README, environment guide, content guide, deployment guide, security notes, and testing notes added during implementation.
- Seed and setup scripts documented and runnable.

---

## 7. Seed Content Policy (Concrete)

| Content | Seed approach |
|---|---|
| Profile | Confirmed name, role, company, company URL, degree, short bio derived only from confirmed facts. `needsReview: true` until owner reviews. No location/photo invented. |
| Skills | Confirmed stack and tools from prompt, grouped into categories with generic factual descriptions; `needsReview: true`. |
| Experience | One entry: Akarvi Labs Pvt. Ltd., Junior Software Developer, current, start date null ("Start date to be added"), no achievements seeded, `needsReview: true`. |
| Education | One entry: M.Sc. Computer Science; institution and dates null; `needsReview: true`. |
| Social links | GitHub, LinkedIn entries with empty URL, `visible: false`, admin prompt to configure. Public UI hides/non-links them honestly. |
| Stats | Derived honest value where possible (e.g., count of core technologies supplied); unknown metrics stored as placeholder `value: null`; no invented counts of projects, years, or articles. |
| Projects | Ecomax E-Care CRM, Maison Luxora, MediPulse, SentinelX + 2 experimental projects. All `isSample: true`, no metrics/testimonials/clients, sanitized placeholder architecture, links null unless owner supplies. Local branded placeholder mockups flagged as placeholder. |
| Activities | 4–6 sample timeline items with `isSample: true`, generic types, no fake employer/client outcomes. |
| Journal | 3 sample articles across categories, `isSample: true`, clearly labeled, with real educational content rather than fabricated personal stories. |
| Learning | Initial 9 categories; at least one sample resource/roadmap per category (or a clear subset if content volume becomes excessive, with remaining categories visible as browseable categories). All samples labeled. |
| Experiments | 2–3 entries, at least 2 with working in-app demos, `isSample: true`. |
| Collaboration opportunities | 3–4 sample opportunities derived from the six collaboration types, `isSample: true`; owner can replace. |
| About editorial sections | Story, beliefs, philosophy, goals, interests seeded only from prompt-implied themes and phrased as general professional philosophy; `needsReview: true`. No invented childhood, hobbies, awards, or personal events. |
| Site settings | Hero copy from prompt, CTAs, availability "Open to collaboration" (owner-editable), focus areas from prompt, sample SEO defaults. |

---

## 8. Owner Inputs Required (Non-Blocking, Needed for Real Launch Content)

These are not needed to build the product; the UI handles their absence honestly. They are needed to replace placeholder/sample content before public launch.

| Input | Used in | Current seed handling |
|---|---|---|
| Public contact email | Contact, footer, terminal, JSON-LD | Null; shown as "Email coming soon" / hidden |
| GitHub profile URL and LinkedIn URL | Nav/social links, contact, JSON-LD `sameAs` | Disabled seed entries, not linked |
| Other social links (X, etc.) | Contact, footer | Not seeded |
| Résumé PDF URL/file | About, command palette, mobile sheet | Null; résumé disabled with note |
| Location (optional) | Footer/about/contact | Omitted |
| Professional headshot (optional) | About/profile | Monogram profile plate |
| Akarvi Labs start date, location, approved description | Experience timeline | Start date omitted; `needsReview` |
| M.Sc. institution, dates, field details | Education | Institution/dates omitted; `needsReview` |
| Verified project facts, public tech stacks, screenshots, repo/demo links, employer approval for Ecomax | Projects | Sample/sanitized entries with placeholder visuals |
| Real statistics (projects built, months/years experience, resources published) | Home stats | Placeholder until supplied |
| Real activities | Home timeline | Sample activities |
| Personal interests (non-work) | About | Editable general themes only, flagged for review |
| Domain and canonical site URL | SEO | `http://localhost:3000` in dev; env-driven |
| Notification email / Resend keys (optional) | Admin email alerts | Feature disabled gracefully when absent |

---

## 9. Assumptions and Constraints

- The repository is currently empty except for empty `backend/` and `frontend/` directories. The recommended build is **one Next.js full-stack application at the repository root**; those empty directories would be removed during scaffolding.
- Node.js 24 LTS is available locally (satisfies Next 16's ≥20.19 requirement). npm is the package manager.
- MongoDB is not installed as a local daemon, but Docker is available; local development uses a Docker MongoDB service. Production assumes MongoDB Atlas (or any reachable MongoDB deployment).
- Baseline package versions observed on npm on 2026-12-25: Next `16.5.3`, React `19.3.1`, TypeScript `7.1.2`, Tailwind CSS `4.3.5`, Motion `15.0.3`, Mongoose `9.13.6`, Zod `4.6.7`, `@node-rs/argon2` `2.2.2`, `sharp` `0.35.6`. Exact versions will be locked after a compatibility smoke build in Phase 2.
- Auth.js/NextAuth v5 is still tagged `beta` while v4 targets an older Next.js generation; the plan therefore uses a small, auditable, DB-backed session implementation rather than a beta dependency. No admin registration or OAuth is needed.
- Email delivery is an optional integration (Resend HTTP API) and not a hard dependency for storing submissions.
- Initial hosting recommendation is Vercel + MongoDB Atlas; the app remains portable to a Node/Docker host.

---

## 10. Risks and Mitigations

| Risk | Impact | Mitigation |
|---|---|---|
| Sample seed content looks like real claims | Credibility / honesty | Mandatory `isSample` badges, sample banners, `noindex` sample details, admin health checklist, content guide. |
| Confidential employer information leaks into project content | Legal/ethical | Seed sanitized fields only; neutral sample copy; no internal links; `sampleNotice` field; owner approval before clearing sample flag. |
| Custom auth has a security flaw | Admin compromise | Minimal attack surface, Argon2id, hashed session tokens, DB expiry checks, rate limits/lockouts, origin checks, tests for authz/CSRF/session revocation. |
| Next.js 16 / React 19 / TS 7 ecosystem friction | Build delays | Smoke scaffold in Phase 2, lock working versions, verify APIs (proxy, caching, params) against installed docs before feature work. |
| Strict CSP blocks sandboxed playground | Broken Lab | Playground uses a dedicated framed document route with its own restrictive local CSP and opaque-origin sandbox; test script execution and network blocking explicitly. |
| Serverless upload persistence | Lost images | Store processed images in MongoDB; no local filesystem writes at runtime; document object-storage migration path. |
| Motion/JS bloat hurts mobile performance | Poor CWV | Client-island discipline, CSS-first micro-interactions, `LazyMotion`, dynamic CodeMirror, bundle review, Lighthouse budget gate. |
| Database unavailable during `next build` for statically generated routes | Failed deploy | Document DB availability requirement at build; render fallback or dynamic rendering path; Phase 7 deployment runbook. |
| Empty editable content leaves awkward pages | Poor first impression | Every section has a designed empty state; seed content populates layouts; health checklist guides completion. |
| Scope creep across 8 modules + admin | Delays | Milestone gates, P0/P1 separation, non-goals list, no extra services/libraries without justification. |

---

## 11. Definition of Done / Launch Acceptance

The product is complete only when all of the following are evidenced:

1. All public routes render from MongoDB-backed content: `/`, `/about`, `/projects`, `/projects/[slug]`, `/lab`, `/lab/experiments/[slug]`, `/learning`, `/learning/[slug]`, `/journal`, `/journal/[slug]`, `/collaborate`, `/contact`, plus 404/error states.
2. Desktop, tablet, and mobile designs are visually verified at the required widths with no overflow or inaccessible essential content.
3. Every admin module works end-to-end: create, read, update, delete, publish/unpublish, validation, image upload, taxonomy, settings; changes reflect on public pages after revalidation.
4. Admin setup, login, logout, session revocation, route protection, CSRF/origin checks, rate limits, and upload validation are tested.
5. Collaboration and contact submissions persist, validate client/server, resist basic spam, show confirmations, and are manageable in admin; optional email notifications work when configured.
6. Terminal commands, playground sandboxing, stack explorer, experiments, command palette, filters, search, view toggle, sorting, theme toggle, and mobile navigation are functional and tested.
7. `npm run lint`, `npm run typecheck`, `npm run test`, `npm run test:e2e` (as applicable), and `npm run build` pass; no major console errors on tested routes.
8. SEO deliverables exist and render correctly: metadata, canonicals, OG/Twitter tags, JSON-LD, sitemap, robots, 404 handling, `noindex` for sample/preview content.
9. Accessibility checks (axe + manual keyboard pass) show no critical/serious issues on key routes, and reduced-motion mode is verified.
10. Performance budget is measured on the production build; regressions are addressed or explicitly documented with rationale.
11. Documentation is complete: README, `.env.example`, content/admin guide, deployment/runbook, security notes, test report, seed/admin scripts.
12. No placeholder button is non-functional; unavailable features/data are honestly hidden or disabled with explanation.

---

## 12. Traceability to Source Brief

| Brief area | Requirements |
|---|---|
| Module 1 Home | HOME-01…11, NAV-01…07 |
| Module 2 About | ABOUT-01…06 |
| Module 3 Projects | PROJ-01…08 |
| Module 4 Developer Lab | LAB-01…09 |
| Module 5 Learning Hub | LEARN-01…08 |
| Module 6 Journal | JRN-01…06 |
| Module 7 Collaboration | COLLAB-01…07 |
| Module 8 Contact | CONTACT-01…04 |
| Admin dashboard | ADM-01…14, AUTH-01…07 |
| Content/database | CNT-01…06; see `DATABASE_SCHEMA.md` |
| SEO/performance/accessibility | NFR 6.1–6.4, 6.6 |
| Security | NFR 6.5, AUTH-01…07, ADM-08, LAB-05 |
