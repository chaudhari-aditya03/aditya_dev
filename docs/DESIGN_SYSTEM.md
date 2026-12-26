# ADITYA.DEV — Design System

- **Status:** **Approved and locked for M3 (2026-12-26)** — owner-approved v2 direction with final decisions recorded in §13. M1 implementation and tests are untouched; M2 is the current milestone and M3 is not started.
- **Version:** 2.1 (2026-12-26) — approved v2.0 direction plus locked hero, showcase, micro-card, and animation decisions
- **Creative name:** **THE LIVE WORKSPACE** — *a premium creative developer's command center, with an editorial soul*
- **Scope of this revision:** the direction for the **actual homepage** (M3) and the token/component changes it requires. The current `/` page remains the temporary M1 foundation specimen until M3 begins.

---

## 1. Creative Direction

### 1.1 How the M1 foundation differs from this direction

The M1 specimen did its job: it proved tokens, typography, and primitives. But shipped as a homepage it communicates the wrong thing, and the owner review named the problem accurately.

| Dimension | M1 specimen (current `/`) | v2 direction — THE LIVE WORKSPACE |
|---|---|---|
| **Subject** | The design system introduces itself: "A foundation built to hold _the work_", a "Build manifest" data panel, chapter navigation, specimen swatches and forms. | **Aditya introduces himself**: name, role, what he builds, proof of work, how he works, and how to work with him. The design system is invisible infrastructure. |
| **Typography** | Serif is the voice of every heading (`display-1`/`display-2` everywhere). Manrope is mostly body copy; mono is labels. Result: magazine/design-agency feel. | **Balanced pairing.** Headlines are a confident, tight **Manrope ExtraBold**; **Instrument Serif italic appears as a deliberate accent** — one phrase, a pull quote, a journal headline — never as the default heading voice. Mono stays functional. |
| **Layout** | One editorial column with tall whitespace, numbered chapters, and a single data table. Calm, restrained, sparse. | **Composed, layered, contrast-driven.** A split hero with a real workstation visual; asymmetric bento bands; dense "instrument" moments set against quiet editorial breathing room. |
| **Color** | One accent (lime) on charcoal/bone. Elegant but low-energy; reads monochrome. | **Lime stays the signature.** **Cyan** joins as the "data/output/runtime" accent; **violet** as a rare "lab/experiments" marker. Each has a defined job and a strict budget. |
| **Energy** | Static specimen sheet. Interactions exist only as component demos below the fold. | **Alive before animation**: terminal window, status readouts, project previews, stack map, and activity log create visual interest in a still screenshot. Motion is a small, purposeful layer on top. |
| **Identity** | Product wordmark `ADITYA.DEV` with a lime dot — good, but no person behind it. | Wordmark **plus personal identity**: role line, availability, monogram/portrait plate, GitHub/LinkedIn links, stack, current focus, working style. |
| **Projects** | Not present. | **Featured work** is the first thing after the hero: large previews, rich cards, honest placeholder/sample treatment. |
| **Community** | Not present. | Learning hub, student resources, experiments, and collaboration are first-class homepage sections, not footer links. |

**One-line diagnosis:** M1 is an **editorial field guide about a system**; v2 is **a creative developer's live workspace that happens to use an excellent system**.

### 1.2 The idea

ADITYA.DEV should feel like opening a carefully designed machine that belongs to one specific engineer:

1. **A premium creative developer portfolio** — art-directed, memorable, confident.
2. **A futuristic developer workstation** — terminal, editor chrome, status readouts, stack maps, blueprint marks.
3. **An interactive digital identity** — hero data is real profile/settings/skills/projects data; the terminal answers real read-only commands.
4. **A professional software engineer's personal brand** — clear role, readable copy, recruiter-safe structure, no gimmicks.
5. **A community-driven developer ecosystem** — learning notes, experiments, student resources, and collaboration are visible from home.

Guiding tension:

> **Editorial soul × engineered surface × living identity.**

- **Editorial** — a human voice, a well-placed serif phrase, strong headline rhythm, curated statements, generous pauses between dense bands.
- **Engineered** — monospaced metadata, editor/terminal chrome, measured spacing, grid hairlines, readouts, diagrams, precise states.
- **Living** — an interactive terminal/code surface, availability signal, current focus, real project previews, meaningful micro-interactions.
- **Never fake** — no invented metrics, no fake live viewers, no fake contribution heatmaps, no decorative telemetry, no lorem-ipsum personality.

### 1.3 Visual principles

1. **Person first, system second.** Every viewport should answer "who is this and what can they do?" before "what a nice grid". The design system never becomes the subject of the page.
2. **Lime is the signature; cyan is the data; violet is the lab.**
   - **Lime** (`--accent`): primary CTAs, active states, online/availability signals, focus, the key serif accent word, one signal line per composition.
   - **Cyan** (`--accent-cyan`): terminal output/values, code keys and file names, inline data links, "live/snapshot" readouts, learning metadata, diagrams. The color of *information in motion*.
   - **Violet** (`--accent-violet`): experiments, lab markers, occasional "new idea" chips and one bento edge. **At most one violet element per major section**, and never both violet and cyan competing in the same component.
   - **Budget:** one dominant accent per section; supporting accent only where its meaning applies; never all three in one component. Most of the page is still warm bone/charcoal and muted greens.
3. **Serif with a budget.** At most **one serif headline moment per section**, plus optional italic accent words inside sans headlines. Hero headline is sans with one serif italic phrase. Journal features, pull quotes, and the collaboration headline may be fully serif.
4. **Contrast cadence.** Alternate dense, instrument-like bands (hero workstation, project bento, stack map, activity log) with quiet editorial bands (journey, collaboration). Do not give every section the same heading + 3-card row rhythm.
5. **Engineered details must mean something.** Index numbers, corner ticks, status dots, line numbers, coordinates, and readouts encode real order or state. No decorative ticker tape.
6. **Sharp, not bubbly.** Default radius 4 px; 8 px for media frames/editor windows, 14 px for terminal/dialog surfaces, pill only for nav shell, chips, and status pills.
7. **Dark-first, light-capable.** Dark is the default expression; the warm-paper light theme keeps the same structure with re-tuned tokens. Terminal/editor surfaces stay dark in both themes.
8. **Honest surfaces.** Sample content, placeholder mockups, missing links, and unverified metrics each have a designed, visible treatment — or are omitted.
9. **Motion earns its place.** Motion explains cause and effect (terminal response, filter change, overlay, hover reveal). It never delays the LCP headline, never loops meaningless decor, and always defers to `prefers-reduced-motion`. **Every section must look finished with JavaScript and animations disabled.**

### 1.4 Avoid list (updated)

- A wall of oversized serif headings or serif used for UI controls.
- Purple/blue "AI SaaS" gradient soup, aurora blobs, glow on every card.
- Glassmorphism on content cards (restricted to floating nav, palette, sheets, dialogs — same as v1).
- Bootstrap rows of identical cards; bento grids where every cell is the same size and weight.
- Fake dashboards, fake live viewers, fake GitHub contribution heatmaps, invented years/percentages, proficiency bars.
- Stock photography, Lottie blobs, random 3D shapes, floating icon confetti.
- Continuous marquees, typing effects on essential copy, scroll-jacking, heavy parallax, horizontal page scroll.
- Tiny low-contrast mono text carrying essential information.
- Reusing the M1 specimen layout ("build manifest" panel, chapter nav) as the real homepage.

---

## 2. Brand and Personal Identity

### 2.1 Wordmark (retained)

- **`ADITYA.DEV`** in JetBrains Mono 600, uppercase, tracking `-0.01em` to `0.02em`.
- The dot is the only lime character by default: `ADITYA` + lime `.` + `DEV`.
- Minimum clear space: height of the "A". Minimum size: 96 px wide (digital).
- Favicon/app icon: existing `src/app/icon.svg` (lime-tile `A.` monogram) — retained.
- The wordmark appears in the nav, mobile top bar, and as a clipped footer watermark on desktop only.

### 2.2 Personal lockup (new)

The real homepage must put a person behind the wordmark:

- **Monogram plate:** `AC` (Aditya Chaudhari) in a 44–56 px rounded-sm plate, lime hairline on `--surface-2`, mono 600. If the owner uploads a real headshot (`profile.avatarUrl`), the plate becomes a 56 px portrait with 8 px radius; until then the typographic plate is the designed state.
- **Name:** `Aditya Chaudhari` in display UI contexts; `Aditya Bapusaheb Chaudhari` where legal/full-name context helps (about, footer, metadata).
- **Role line:** `Full-Stack Software Developer` (headline) with `Junior Software Developer @ Akarvi Labs` as supporting context. Always real profile data, never invented seniority.
- **Availability pill:** `Available — open to collaboration` derived from site settings; lime pulse dot, text label always present. If unavailable, label changes and dot stops pulsing.
- **Social links:** GitHub and LinkedIn icon links (44 px targets, accessible labels) rendered **only when configured URLs exist**. Email is shown as a copy/email action only when `profile.publicEmail` is set.

### 2.3 Voice and signature vocabulary

Voice stays clear, curious, humble, helpful, and technical when useful. New home-oriented vocabulary:

- Section labels: `01 / SELECTED WORK`, `02 / JOURNEY`, `03 / TECH ECOSYSTEM`, `04 / CURRENT SIGNAL`, `05 / ACTIVITY`, `06 / FOR BUILDERS`, `07 / COLLABORATE`.
- Terminal host: `aditya@workspace`. Prompt glyph `$` in lime; output values and paths in cyan; comments in `--terminal-muted`.
- Status language: `OPEN TO COLLABORATION`, `NOW BUILDING`, `MANUAL SNAPSHOT`, `SAMPLE`, `PLACEHOLDER MOCKUP`.
- Buttons are action-led: `Explore my work`, `Start a collaboration`, `Run whoami`, `Copy email`, `Browse the lab`.

### 2.4 Current content reality (important for design)

Seed data already provides real name, role, company, headline, short bio, long story, skills, projects (marked sample/needs-review), learning resources, experiments, and collaboration opportunities. **Still missing from the owner:** public email, GitHub/LinkedIn URLs, résumé file, location, headshot, verified project details/screenshots/links, real stats, and final Akarvi description. The homepage must therefore be designed for **absent links** (omit, never render dead `#` buttons) and **sample/placeholder flags** (visible labels), not only for a fully populated profile.

---

## 3. Design Tokens

Tokens remain CSS custom properties in `src/app/globals.css` exposed through `@theme inline`. Components consume semantic utilities only. **All v1 tokens and values below are retained**; additions are marked **NEW**.

### 3.1 Color — dark theme (default)

| Token | Value | Role |
|---|---|---|
| `--bg` | `#090B0A` | Deep charcoal canvas, faint green undertone |
| `--bg-elevated` | `#0E120F` | Alternating bands |
| `--surface-1` | `#121712` | Panels, bento cells, inputs |
| `--surface-2` | `#181E18` | Hover surfaces, nested panels |
| `--surface-3` | `#202720` | Active/pressed, code gutters, editor line rail |
| `--text` | `#F3F5EC` | Primary warm bone |
| `--text-secondary` | `#B3BCAD` | Supporting copy |
| `--text-muted` | `#8A9487` | Metadata, captions (AA on `--bg`) |
| `--text-faint` | `#5B6559` | Decorative/disabled only |
| `--accent` | `#C4F55A` | Electric lime — signature signal |
| `--accent-hover` | `#D4FF77` | Hover on lime fills |
| `--accent-text` | `#C4F55A` | Lime text/icons on dark |
| `--accent-ink` | `#0B1006` | Ink on lime fills (≈15:1) |
| `--accent-soft` | `rgba(196,245,90,0.10)` | Tinted chips, active backgrounds |
| `--accent-line` | `rgba(196,245,90,0.30)` | Signal edges, highlights |
| **NEW** `--accent-cyan` | `#5EE1EE` | Cyan text/icons/lines on dark |
| **NEW** `--accent-cyan-hover` | `#7BEAF5` | Hover on cyan text links |
| **NEW** `--accent-cyan-ink` | `#031316` | Ink on cyan fills (≈12:1) |
| **NEW** `--accent-cyan-soft` | `rgba(94,225,238,0.10)` | Tinted info/data chips |
| **NEW** `--accent-cyan-line` | `rgba(94,225,238,0.32)` | Data edges, chart strokes, link underline |
| **NEW** `--accent-violet` | `#B3A1FF` | Violet text/icons/lines on dark |
| **NEW** `--accent-violet-ink` | `#120A2A` | Ink on violet fills |
| **NEW** `--accent-violet-soft` | `rgba(179,161,255,0.12)` | Experiment/lab tinted chips |
| **NEW** `--accent-violet-line` | `rgba(179,161,255,0.34)` | Lab edges, active experiment frame |
| `--success` | `#7FE3A1` | Positive confirmation |
| `--warning` | `#F3C562` | Sample/needs-review notices |
| `--danger` | `#FF7F70` | Destructive/errors |
| `--info` | `#86CDF7` | Informational notices (kept for system states) |
| `--border` | `rgba(243,245,236,0.09)` | Hairlines, cell borders |
| `--border-strong` | `rgba(243,245,236,0.18)` | Inputs, emphasized panels |
| `--focus-ring` | `#C4F55A` | 2 px outline + 2 px offset |
| `--selection-bg` | `rgba(196,245,90,0.28)` | Text selection |
| `--terminal` | `#0A0E0B` | Terminal/editor surfaces (both themes) |
| `--terminal-text` | `#EDF2E4` | Terminal output |
| `--terminal-muted` | `#9AA793` | Terminal comments/secondary |
| `--terminal-border` | `rgba(243,245,236,0.12)` | Terminal frame |
| `--glass` | `color-mix(in srgb, var(--surface-1) 76%, transparent)` | Allowed glass surfaces only |

Atmosphere stays restrained: one lime radial glow in the hero/CTA, a 1 px blueprint grid at ~4% opacity masked toward the top, fine SVG noise at 2–3%. Cyan may appear as a faint horizontal scan-line or terminal glow inside the workstation; violet never as a background wash.

### 3.2 Color — light theme (`.light`)

| Token | Value | Role |
|---|---|---|
| `--bg` | `#F3F4ED` | Warm paper canvas |
| `--bg-elevated` | `#ECEFE5` | Alternating bands |
| `--surface-1` | `#FBFBF7` | Panels, cells, inputs |
| `--surface-2` | `#F0F2EA` | Hover/nested |
| `--surface-3` | `#E3E7DC` | Active/code gutters |
| `--text` | `#10140E` | Primary ink |
| `--text-secondary` | `#333D31` | Supporting copy |
| `--text-muted` | `#566053` | Metadata (≥ 5:1) |
| `--text-faint` | `#8A9487` | Decorative only |
| `--accent` | `#C4F55A` | Lime fill (brand recognition) |
| `--accent-hover` | `#B4EA45` | Hover on lime fills |
| `--accent-text` | `#3D6510` | Lime text/icons on paper |
| `--accent-ink` | `#0B1006` | On lime fills |
| `--accent-soft` | `rgba(61,101,16,0.09)` | Tinted chips |
| `--accent-line` | `rgba(61,101,16,0.32)` | Signal edges |
| **NEW** `--accent-cyan` | `#0B6570` | Cyan text/icons/lines on paper (6.1:1 on bg) |
| **NEW** `--accent-cyan-hover` | `#0E7A88` | Hover |
| **NEW** `--accent-cyan-ink` | `#031316` | Ink on cyan fills (fills are rare in light) |
| **NEW** `--accent-cyan-soft` | `rgba(11,101,112,0.09)` | Data/info tint |
| **NEW** `--accent-cyan-line` | `rgba(11,101,112,0.32)` | Data edges |
| **NEW** `--accent-violet` | `#5B3DC8` | Violet text/icons/lines on paper (6.4:1) |
| **NEW** `--accent-violet-soft` | `rgba(91,61,200,0.10)` | Lab tint |
| **NEW** `--accent-violet-line` | `rgba(91,61,200,0.32)` | Lab edges |
| `--success` / `--warning` / `--danger` / `--info` | `#1C7C45` / `#8A5A06` / `#B42318` / `#1B5E86` | Unchanged |
| `--border` / `--border-strong` | `rgba(16,20,14,0.12)` / `0.24` | Unchanged |
| `--focus-ring` | `#3D6510` | Unchanged |
| `--terminal*` | unchanged dark values | Terminal/editor blocks stay dark for contrast and familiarity |

Light theme is not an inversion: glows become faint warm-grey washes, shadows get shorter/softer, cyan/violet are used as **text, lines, and soft tints** rather than large solid fills.

### 3.3 Accent usage matrix

| Surface / moment | Lime | Cyan | Violet |
|---|---|---|---|
| Hero identity CTA row | Primary button, availability dot, serif accent word | — | — |
| Hero workstation | Prompt glyph, window accent, active tab indicator | Output values, paths, inline data, cursor | — |
| Project bento | Title hover sweep, `View all` arrow, active filter chip | Stack/role metadata ticks, year/data | — |
| Tech ecosystem | Core-stack markers | Category counts, hover tick, group connectors | — |
| Learning teaser | CTA link | Difficulty/kind metadata, reading time | — |
| Experiments | Demo link | — | Type badge, card edge, hover frame |
| Activity log | Type icons (published/build), date tick | Commit/log hashes, links | — |
| Collaboration CTA | Headline accent, panel wash, primary button | Terminal command text in decorative prompt | — (or a single violet chip for "student ideas") |
| Focus ring | Always `--focus-ring` (lime) | — | — |

Rules: **never** use cyan and violet together in one component; **never** exceed one violet moment per section; **never** apply accent-colored body copy (body stays `--text-secondary`; inline links use `--accent-text` on prose or `--accent-cyan` inside code/terminal/data contexts).

### 3.4 Typography

Families, loading, and fallbacks are unchanged (`Instrument Serif` 400 + italic, `Manrope` variable 400–800, `JetBrains Mono` 400/500/600; self-hosted via `next/font/google`, `display: swap`). What changes is **who leads**:

| Role | Family / weight | Size & rhythm | Where |
|---|---|---|---|
| **NEW** `hero-display` | Manrope 800, tracking `-0.04em`, line-height `0.95` | `clamp(2.85rem, 7vw, 7rem)` | Homepage H1 (mixed with one serif italic phrase) |
| **NEW** `display-sans-1` | Manrope 800, tracking `-0.035em`, lh `1.0` | `clamp(2.25rem, 5vw, 4.5rem)` | Major section headings (new default) |
| **NEW** `display-sans-2` | Manrope 750, tracking `-0.03em`, lh `1.05` | `clamp(1.75rem, 3.2vw, 2.75rem)` | Sub-section headings, project/feature titles |
| `display-serif-1` (existing `display-2`) | Instrument Serif 400, tracking `-0.015em`, lh `0.96` | `clamp(2.5rem, 5.4vw, 5.25rem)` | Journal feature, collaboration headline, pull quotes (budgeted) |
| `display-serif-2` (existing `display-3`) | Instrument Serif 400 | `clamp(2rem, 3.6vw, 3.5rem)` | Editorial feature cards, detail-page titles |
| `h3` | Manrope 650 | `clamp(1.35rem, 2vw, 1.75rem)` | Card/detail headings (unchanged) |
| `body-lg` / `body` / `body-sm` | Manrope 400 | 18 / 16 / 14 px, lh 1.65 / 1.65 / 1.55 | Lead copy / body / compact |
| `label` | JetBrains Mono 500, uppercase, `0.12em` | 12 px min (never < 11 px mobile) | Kickers, frame headers, status |
| `mono-sm` / `code` | JetBrains Mono 400/500 | 13 / 14 px, lh 1.5–1.6 | Metadata, terminal, code |
| `quote` | Instrument Serif italic | `clamp(1.5rem, 2.8vw, 2.5rem)` | Pull quotes |

Rules:

- **Hero H1 structure:** sans ExtraBold for the statement, one phrase in **Instrument Serif italic** (`*asterisks*`) in `--accent-text` (lime). Example shape — *"Full-stack developer building _useful things_ for the web."* No line-by-line typing animation.
- **Section headings** default to Manrope ExtraBold; `SectionHeading` gets an `editorial` variant (serif) used sparingly for journal, CTA, and quotes.
- **Body measure:** 62–68ch for intros; long-form prose 72ch max. Hero intro ≤ 52ch.
- **Stats/metrics:** Manrope 800 tabular numerals (`font-variant-numeric: tabular-nums`), not serif, so numbers read as instrument data. Serif italic is reserved for editorial statements.
- Never set buttons, chips, inputs, or labels in serif. Never use serif and mono as competing headline styles.

### 3.5 Spacing, grid, and layout (retained, with bento rules)

- Base unit **4 px**; existing scale retained (`0, 4, 8, 12, 16, 20, 24, 32, 40, 48, 64, 80, 96, 128`).
- Container `max-width: 1440px`, inline padding `clamp(20px, 4vw, 64px)`; content column `1280px`.
- 12-column grid, gap 16 px (<768), 24 px (768–1279), 32 px (≥1280).
- **Quiet section rhythm:** `clamp(72px, 9vw, 144px)` vertical padding (editorial bands such as Journey, Collaboration, Footer CTA).
- **Dense band rhythm:** `clamp(48px, 6vw, 96px)`; dense bands are bounded by hairlines and sit adjacent to quiet bands.
- **Bento grid:** 12 columns on ≥768 px. Cell spans come from a small set (`12`, `7`, `5`, `8`, `4`, `6`, `3`) with no random masonry. Each band has one "anchor" cell (largest or darkest), at most two supporting sizes, and one quiet cell. Cell gaps use the grid gap; inner padding 16 px mobile / 20–24 px desktop. **No cell is a plain white box** — every cell carries either data, a preview, or a clear action.
- Homepage rhythm: hero (dense) → projects (dense, image-rich) → journey (quiet, editorial) → tech ecosystem (instrument grid) → learning + experiments (bento) → activity (log band) → student resources (quiet, editorial) → collaboration CTA (dramatic quiet) → footer.
- Ultrawide: content stays centered at max width; background grid/glow may bleed. No stretched line lengths.

#### Breakpoints (retained)

| Name | Min width | Layout behavior |
|---|---|---|
| `xs` | 360 px | Single column, 20 px gutters, compact hero terminal, bottom dock |
| `sm` | 480 px | Slightly larger type, 2-up micro cards |
| `md` | 768 px | 12-col grid active; bento cells begin; bottom dock still used |
| `lg` | 1024 px | Desktop nav appears; bottom dock hides; hero 7/5 split; workstation layering starts |
| `xl` | 1280 px | Floating micro-cards allowed beside the terminal; full bento spans |
| `2xl` | 1440 px | Max container reached; 32 px grid gaps |
| `3xl` | 1920 px | Content centered; background bleed only |

### 3.6 Radii, borders, and elevation (retained)

- Radii: `2px` badges/tags, `4px` default buttons/panels/inputs, `8px` media frames/editor windows, `14px` terminal/dialog/sheets/palette, `pill` nav shell/chips/status.
- Borders are 1 px hairlines. Emphasis comes from `--border-strong`, a 2 px accent top/left signal line, or accent-tinted cell edges — never thicker boxes everywhere.
- Signature detail: **corner ticks** (existing `.corner-ticks`), at most once per viewport section, now allowed in any accent tone for editorial panels only.
- Shadows: existing `--elevation-panel`, `--elevation-float`, `--elevation-glow`. Bento cells default to **no shadow**; only the hero terminal and floating micro-cards use `--elevation-float`/`--elevation-panel`.
- Editor windows: title bar with file tab(s), 1 px bottom border, optional left line-number rail (`--surface-3`, mono 12 px, `--text-muted`, non-selectable).

### 3.7 Motion (retained tokens, revised budget)

Durations/easings unchanged: `--dur-fast 150ms`, `--dur-base 240ms`, `--dur-slow 480ms`, `--dur-reveal 640ms`, `--ease-out-cubic`, `--ease-snap-cubic`.

1. **Static-first, always.** Hero headline, intro, CTAs, terminal's initial output, and first project card render complete on the server with no JS and no reveal delay.
2. **Hero terminal:** a one-time boot/idle effect per session (≤ 1.2 s typing or a cursor blink), skipped under reduced motion and never blocking interaction. Command responses appear immediately (≤ 150 ms fade), with output announced via `aria-live="polite"`.
3. **Hover reveals (fine pointer only):** image scale ≤ 1.03 inside overflow-hidden frame; title underline sweep; arrow translate 3 px; project card border shifts to `--accent-line`. No 3D tilt, no magnetic buttons, no parallax.
4. **Bento/section reveals:** `IntersectionObserver` adds a class; translateY 16 px + opacity, 480–640 ms, stagger ≤ 3 items; only below the fold. Elements remain visible without JS and under reduced motion.
5. **CSS-first; Motion only when justified (approved):** build all hover, chip, terminal, reveal, and filter-state motion with CSS transitions/animations first. Introduce the `motion` package only where it delivers a meaningful improvement (e.g., complex layout transitions or project-filter reflow) and only after the CSS version is verified; keep the URL/query state as the source of truth and disable layout tweening under reduced motion.
6. **Route transitions:** existing `template.tsx` fade + top progress line, ≤ 350 ms. No curtains/loaders.
7. **Loop limit:** only the availability pulse and terminal caret may loop; both stop under reduced motion. No marquees, auto-rotating carousels, or ambient particle loops.
8. **Dropped from v1:** the optional custom cursor aura is cut from the v2 plan. It adds JS cost and distracts from the workstation; revisit only as an opt-in enhancement after performance is proven.

### 3.8 Iconography and imagery (retained + clarified)

- Icons: Lucide React, stroke 1.5–1.75, sizes 16/18/20/24. Decorative icons `aria-hidden`; icon-only controls need `aria-label` and 44 px hit targets.
- Custom motifs (CSS/SVG, code-drawn): terminal prompt, signal ticks, editor line numbers, stack-map connectors, project index numerals, corner ticks. No emoji as UI icons; no mixed icon packs.
- No stock photography. Hero visual is a code-drawn workstation, not a raster hero image.
- Project previews use real screenshots when provided; otherwise the **existing generated blueprint placeholders** in `public/images/projects/` (`ecomax-ecare-crm.webp`, `devatlas-lab.webp`, `limegrid-ui.webp`, `maison-luxora.webp`, `medipulse.webp`, `sentinelx.webp`) and `public/images/experiments/` (`contrast-check.webp`, `easing-lab.webp`, `grid-composer.webp`). Placeholder art is schematic (no fabricated metrics/customer UI) and must be paired with an **HTML `PLACEHOLDER MOCKUP` badge** in the media frame — never only baked into the image.
- Aspect ratios: project thumbnails `16:10`, experiment previews `4:3` or `16:10` consistently per band, article covers `16:9`, OG `1200×630`. Alt text describes the project/placeholder; decorative art gets empty alt.

---

## 4. The Actual Homepage — Section Blueprint (M3 target)

The real `/` replaces the M1 specimen entirely. It is an introduction to Aditya, not to the design system. Section order and data sources:

| # | Section | Purpose | Primary data | Accent job |
|---|---|---|---|---|
| 1 | **Hero — "The Desk"** | Introduce Aditya, role, availability, stack; offer project + collaboration CTAs; interactive workstation | `Profile`, `SiteSettings` (home/availability), `Skill` top stack, `SocialLink` (configured only), featured `Project` | Lime (identity), cyan (terminal output) |
| 2 | **Selected Work** | Prove capability through rich project previews | Published + featured `Project` (fallback: latest published) | Lime (active filter, title hover), cyan (stack/year data) |
| 3 | **Professional Journey** | Show current role, experience, and education in a scannable timeline | `Experience`, `Education`, `Profile` | Lime (current node only) |
| 4 | **Tech Ecosystem** | Show the working stack and what is being explored | `Skill` grouped by category | Cyan (counts, hover ticks), lime (core markers) |
| 5 | **Current Learning & Experiments** | Show momentum: what is being studied and built in public | `LearningResource` (in-progress/roadmap/latest), `Experiment` | Cyan (learning metadata), violet (experiment badges/edge only) |
| 6 | **Developer Activity** | Show recent public work as a real log | `Activity` + latest published `Article` / `Project` | Lime (type icons), cyan (hashes/links) |
| 7 | **Student Resources** | Serve students and early-career builders | `LearningResource` (guides/roadmaps/resources) | Lime (CTA) |
| 8 | **Collaboration Invitation** | Convert interest into a conversation | `SiteSettings` availability, `CollaborationOpportunity` types | Lime (headline accent, panel wash, primary CTA) |
| 9 | **Footer** | Navigation, socials, identity watermark | Configured `SocialLink` | Lime (dot, hover) |

Rules across sections:

- **No standalone stats strip by default.** The M1 blueprint's 4-column stats band is removed from the default homepage. Verified metrics may appear as small inline chips inside projects/journey (e.g., role, period, real team context) when real values exist. With fewer than two verified stats, nothing renders — never `0`, never `—` rows as a homepage band, never invented numbers.
- **No repeated section template.** Projects use a bento showcase; Journey uses a two-column editorial split; Tech Ecosystem uses a framed category grid; Learning/Experiments uses a mixed bento; Activity uses a log list; Student Resources uses an editorial split with compact cards; Collaboration uses one wide panel. Headings vary between left-aligned sans display and split layouts.
- **Section headings:** `SectionHeading` with `index` + `label` + sans display title + optional italic serif phrase; the right slot carries a single quiet link or control (e.g., `All projects ↗`, `Filter`). No heading has both a long description and multiple buttons.
- **Every section has a designed empty/limited-data state** (e.g., no featured projects → latest 4 published; fewer than 3 → smaller bento without empty holes; no experiments → hide band and keep learning; no activity → short honest line "The next log entry is being written.").
- **Data is read through existing `features/*.queries.ts` cached wrappers**; no new model fields are required by this design. Home settings fields (hero intro overrides, availability, featured selections) come from `SiteSettings`/`Profile` as already modelled.

---

## 5. The Hero Composition — "The Desk"

The first screen must look like a **creative developer's workstation**: personal on the left, alive on the right, complete even in a static screenshot.

### 5.1 Desktop (≥ 1024 px) — 7 / 5 split on the 12-col grid

```
┌──────────────────────────────────────────────────────────────────────────────┐
│ (floating glass nav: ADITYA.DEV  Work About Lab Learn Journal Collaborate   │
│                     ● Available   ⌘K   ◐                                  ) │
│                                                                              │
│  ● Available for collaboration   [AC] Aditya Chaudhari                      │
│                                                                              │
│  Building digital experiences that                 ╭─ desk sheet ─╮           │
│  make *ideas useful.*                               │ role · focus │           │
│  Junior Software Developer @ Akarvi Labs Pvt. Ltd. ┌┴──────────────┴────────┐ │
│  [Java] [React] [Next.js] [Spring Boot]            │ ● ● ● aditya@workspace  │ │
│                                                    │ $ whoami                 │ │
│  Short bio (≤52ch, from profile.shortBio)          │ aditya — full-stack dev… │ │
│                                                    │ $ stack --current        │ │
│  [ Explore my work ↗ ] [ Let's collaborate ]       │ Next.js · TypeScript …   │ │
│                                                    │ $ open --featured        │ │
│  [GitHub] [LinkedIn] [Email]   ⌄ Scroll            │ ecomax-ecare-crm →       │ │
│                                                    │ $ _                      │ │
│                                                    │ [about][projects][skills]│ │
│                                                    ╰──────────────────────────╯ │
│                                                       ╭ now building ─╮      │
└──────────────────────────────────────────────────────────────────────────────┘
```

**Left column — identity (spans 7 cols; 6 at 1024–1279 if needed, never narrower than 5):**

1. **Status row:** availability `StatusPill` (lime dot + text from `SiteSettings`, pulsing dot only when open) beside the **personal lockup** — `AC` monogram plate (or uploaded avatar) + `Aditya Chaudhari` in Manrope 650, 16–18 px, with a quiet note `· {location}` only when `Profile.location` is set. Approved open-state label: **`Available for collaboration`**; if the owner closes availability, the label changes and the dot stops pulsing (never shows "available" when unavailable). All of these fields are editable from the future admin dashboard.
2. **H1 (`hero-display`, one per page) — fixed, owner-approved headline:** sans ExtraBold statement with **one Instrument Serif italic lime phrase** (exact copy):
   - `Building digital experiences that make *ideas useful.*`
   - The phrase *"ideas useful."* is the only serif italic accent (including the sentence period); it is a fixed brand statement in the homepage component, not a database field or typing animation. Lines wrap naturally; at 360 px the headline must fit in ≤ 5 lines without overflow/widows. Never restyle it as a serif-led or separate stacked word wall.
3. **Dynamic role line (below the H1):** mono/Manrope 600, e.g. `Junior Software Developer @ Akarvi Labs Pvt. Ltd.` — composed from `Profile.role` + `Profile.company.name` (company name links to `company.url` when configured; omitted gracefully when role or company is missing). Editable from the admin dashboard; never hardcoded into the hero.
4. **Technologies row (dynamic):** compact stack chips for the owner-selected top technologies (4 visible at desktop, wrap or keep 4 + `+N` on mobile), e.g. `Java`, `React`, `Next.js`, `Spring Boot` — sourced from admin-editable skills/profile data, never hardcoded. Chips are static labels (not filters) with `aria-label` group context `Core technologies`.
5. **Intro paragraph (dynamic):** `Profile.shortBio` (trimmed if needed), 18 px Manrope, max 52ch, `--text-secondary`, editable in admin. Hidden if missing; never filler.
6. **CTA row:** primary lime **`Explore my work ↗`** (links to `#work` or `/projects`) + secondary **`Let's collaborate`** (links to `/collaborate`). One primary only. If a résumé URL exists, a text `signal` link `Résumé ↓` joins the row; if missing, it is **omitted** (no disabled ghost button in the hero). Full-width stacked buttons below 480 px; side-by-side wrapping at ≥ 480 px; 48–52 px tall.
7. **Social row (dynamic):** GitHub and LinkedIn icon links (20 px icons, 44 px hit areas, accessible labels, `rel="noopener noreferrer"`), plus a **copy email** icon button only if `publicEmail` exists — all sourced from editable `SocialLink`/`Profile` data. Unconfigured links are omitted entirely in the first pass (no dead buttons). A thin hairline separates this row from the CTA row at lg+.
8. **Scroll cue (optional, desktop only):** mono `SCROLL / 01` with a 1 px lime-to-transparent line — no bouncing mouse icon.

**Right column — the workstation (spans 5 cols; visual weight, not decoration):**

- **Layer 1 — Desk sheet (back, offset +20 px down/right, hidden below `lg`):** an `EditorialPanel`-style card (no glass) with mono header `WORKSPACE / READOUTS` and three `DataRow` lines: `ROLE` (from profile), `FOCUS` (from settings currentFocus), `STACK` (top 4–5 skills as compact tags). This is real seed/profile data. At 1024–1279 it is simplified to two rows so it never crowds the terminal.
- **Layer 2 — Interactive TerminalWindow (front, primary visual):**
  - Opaque `--terminal` surface, 14 px radius, hairline border, `--elevation-float`, title bar with three minimal signal dots (lime/cyan/muted — not the macOS traffic lights, or neutral dots), host label `aditya@workspace — zsh`, and a small `clear` icon button.
  - Body: mono 13–14 px, 12–14 lines. Server-rendered starting session:
    ```
    $ whoami
    aditya — full-stack developer @ Akarvi Labs
    $ stack --current
    Next.js · TypeScript · Node.js · MongoDB · Java
    $ open --featured
    ecomax-ecare-crm → /projects/ecomax-ecare-crm
    $ _
    ```
    Output values/paths in cyan; prompt `$` in lime; comments muted.
  - Interactive (client component): prompt input with blinking caret (stops under reduced motion / when unfocused), Up/Down history, local read-only command set `help`, `whoami`, `about`, `projects`, `skills`, `stack`, `contact`, `clear` (and `ls` alias). All output derived from real profile/settings/projects/skills data — no invented facts. Unknown command prints a helpful suggestion; no network calls.
  - **Command chips** inside the window footer: `about`, `projects`, `skills`, `contact` — real `<button>`s, 44 px touch height, horizontally scrollable *within the terminal* on mobile (no page overflow). Clicking runs the command.
  - Scrollable output region: `role="log"`, `aria-live="polite"`, `tabIndex=0`, visible focus. Short boot typing is once-per-session enhancement only; static output is complete without JS.
  - Terminal height ~420–480 px desktop; mobile ~320–360 px with same chips.
- **Layer 3 — Floating micro-card (≥ 1280 px only, positioned clear of text):**
  - **`NOW BUILDING` card (approved; part of the first M3 hero implementation):** latest **verified** in-progress project thumbnail (16:10, 8 px radius) + project name + real stage label + `View case →`; lime hairline top edge. It renders **only** when verified project or activity data exists (see §5.4). Never invented ongoing work, progress bars, percentages, or ETAs.
  - Optional `STATUS` card: one-line current focus from settings with cyan `live` dot and `MANUAL SNAPSHOT` note (title/hover/screen-reader text; not fake real-time).
  - On tablet/mobile the floating cards are hidden; on mobile the `NOW BUILDING` card (when verified data exists) becomes a compact full-width strip beneath the terminal instead.

**Background and framing:** hero sits on `--bg` with the site backdrop (grid + one lime radial glow top-right). A faint cyan hairline/scan glow may sit inside the terminal panel only. No full-bleed imagery, no hero video, no carousel.

### 5.2 Tablet (768–1023 px)

Single column, left-aligned: status/lockup row → fixed H1 → dynamic role line → technologies chips → short bio → CTA row → social row → desk sheet simplified to a 3-row readout strip → terminal card full width (max-width 720 px, height ~380 px). The `NOW BUILDING` card renders as a compact strip below the terminal only when verified data exists. Bottom dock remains visible, so the hero bottom padding accounts for it.

### 5.3 Mobile (360–767 px)

Independent composition, not a shrink:

1. Compact top bar (logo, availability dot, theme toggle, menu) — 56 px.
2. Hero content with 20 px gutters: availability pill + personal lockup (wrapping cleanly if needed); fixed H1 at `clamp(2.3rem, 10.5vw, 3.25rem)` (≈ 4–5 lines at 360 px); dynamic role line; technologies chips; short bio 16–17 px; **stacked full-width CTAs** (primary first, then secondary) below 480 px; social icon row beneath.
3. **Terminal card directly after social row**, full width, compact height; desk sheet and floating micro-cards are **hidden** (their data already appears in the terminal and status row). When verified project/activity data exists, the `NOW BUILDING` card appears as a compact full-width strip under the terminal; otherwise it is omitted. Command chips scroll horizontally inside the terminal footer.
4. Bottom dock appears after the hero; page bottom padding reserves dock height + safe area.
5. No absolutely positioned decorations, no overlapping text, no horizontal scroll at 360 px. The complete hero (identity + CTAs + terminal) fits within ~1.6–1.9 viewport heights on a 390×844 device.

### 5.4 Hero states

| State | Treatment |
|---|---|
| Links not configured (current seed) | GitHub/LinkedIn/email actions omitted; no dead buttons. Terminal `contact` prints the configured public channels or an honest line: `No public contact channels are live yet — use the collaboration form.` |
| No featured projects | `open --featured` prints `No published projects yet.` and hides the thumbnail micro-card. |
| `NOW BUILDING` with no verified data | The card is **hidden** (desktop and mobile). It renders only from a published, verified project (not sample/needsReview, with a real in-progress/maintained stage) or a verified published activity record. Sample projects, placeholder art, or `needsReview` content never power a "now building" claim; no progress bars, invented milestones, or ETAs. Applies to the current sample seed: the card stays hidden until real data exists. |
| Top skills / technologies missing | Terminal `stack --current` and the technologies row fall back to verified skill/profile data or the row is omitted; "Stack details coming soon." is terminal-only. Never invent stack names. |
| Reduced motion | No typing boot, no caret blink, instant command output, no floating pulse. |
| JS disabled / hydration pending | Full identity, CTAs (links), static terminal output, command chips rendered as inert labels or hidden progressively (do not show dead buttons). |

---

## 6. Project Showcase — "The Workbench Ledger"

The featured projects band is the first proof section after the hero and should feel like browsing a developer's **case-study shelf inside the workspace**: big previews, asymmetric rhythm, honest labels, real links.

### 6.1 Section header

- Left: kicker `01 / SELECTED WORK` (lime tick), sans display heading e.g. `Things I've built, *end to end*.` (serif italic accent), one-line description max 56ch.
- Right (desktop, aligned to bottom): compact filter chips (`All`, `Web`, `Mobile`, `AI` — only categories present in the featured set, max 5) + quiet `All projects ↗` link. On smaller screens, chips move below the heading and `All projects` becomes a full-width secondary link/button after the grid. Active chip: lime-soft background, lime border/check, `aria-pressed`.
- Filters operate client-side over the featured set; URL state on `/projects` (not required for home). Count in mono (`4 of 6`) appears only when a filter is active.

### 6.2 Desktop layout (≥ 1280 px) — asymmetric bento

- **Anchor row:** first project spans **7 cols** with a 16:10 preview; second spans **5 cols** with a slightly shorter preview (same aspect, tighter text). Row gap = grid gap; cards align to top with equal internal rhythm.
- **Second row (when ≥ 4 projects are available):** third project spans **5 cols**, fourth spans **7 cols** (mirror of row one) so the page has a deliberate zig-zag without random sizing.
- **Additional compact cards (only with sufficient content):** third row only when 5–6 featured projects exist — remaining two in 6/6, or 3-up equal cards at 4 cols each for compact projects. If fewer than 4 projects are available, render only the cards that exist without leaving empty grid holes; never repeat or invent projects to fill the 7/5 rhythm. Maximum **6 featured projects** on home; the rest live at `/projects`.
- Cards are **not boxed identically**: the anchor/smallest variant difference is padding, title size (`display-sans-2` on the 7-col cells, `h3` on the 5-col cells), and summary length (2 lines vs 3). Every card has a media frame, title, summary, stack tags, and link.

**Card anatomy (top to bottom):**

1. **Media frame** — 8 px radius, 1 px `--border`, `--surface-2` background, overflow hidden, aspect `16:10`. Top-left HTML badge row: `index` (`01`) mono + status chip from `stage` (`Completed`, `In progress`, `Concept`, `Maintained`, `Paused`). If the project is a sample or uses a placeholder image: `Sample` (warning) and/or `PLACEHOLDER MOCKUP` (neutral dashed) badges rendered in HTML **above/outside the `<img>`**, never only baked into the art. Image is a real screenshot when uploaded; otherwise the project's generated placeholder WebP.
2. **Meta row** — mono 12 px muted: category name · year/role if set. Data values may use cyan tick accents; keep text readable.
3. **Title** — Manrope 700–800, ink; whole card is clickable via a stretched link on the title (single accessible link per card, focus ring on the card/title). Hover (fine pointer): title underline sweeps in lime, arrow nudges, image scales ≤ 1.03.
4. **Summary** — 2–3 lines, `--text-secondary`, 14–16 px; never truncated mid-sentence without ellipsis.
5. **Stack row** — max 3 tech tags (mono 12 px, `--surface-2`, 2 px radius) + `+N`; overflow tags are summarized, not wrapped into a wall.
6. **Footer link** — `View case study ↗` in signal style with arrow; the whole card is one link target, so no nested interactive controls inside the card.

Image alt text: real screenshot → descriptive alt from media alt field; placeholder → `"Placeholder mockup for {project title}"` (badge text remains in HTML).

### 6.3 Tablet (768–1023 px)

- First project spans full 12 cols (image 16:10, text below at max 60ch).
- Remaining projects: 6/6 two-up grid with the same card anatomy, smaller title size. Filters/chips below heading; `All projects` link under grid.

### 6.4 Mobile (< 768 px)

- Single vertical column, full-width cards; no horizontal scroll or carousel. Gap 20–24 px between cards.
- Each card: media 16:10 with HTML badges (badge row may wrap; keep `index` left, badges right, max 2 status badges + `+N` if needed), title `1.25–1.4rem` Manrope 750, summary 3 lines max, stack tags wrap to one row with `+N`, footer link always visible (never hover-only).
- Section header stacks; filter chips scroll horizontally *within a padded chip rail* (with edge fade) or wrap to two lines; `All projects` becomes a full-width secondary button. Tap targets ≥ 44 px.
- The first card may use a slightly taller media ratio (`16:10` stays) and larger title to preserve hierarchy; no snap carousel.

### 6.5 Data and honesty rules

- Featured selection: published projects with `featured === true`, ordered by `order`/date; if fewer than 3, fall back to latest published; if zero, render a designed empty state ("No published case studies yet. The first build log is in progress." + link to `/projects`) — never placeholder cards pretending to be projects.
- Sample projects (currently the seeded set) show the `Sample` badge and `needsReview` note is handled in admin, not hidden on the card. Screenshots of real products must be owner-verified before removing the placeholder/sample labels.
- No invented metrics, client names, revenue, or user counts on cards. Stage chips come from real `Project.stage`.

---

## 7. Remaining Homepage Sections — Composition Notes

### 7.1 Professional Journey (`02 / JOURNEY`) — quiet editorial band

- Two-column split (5/7 on desktop): **left** sticky heading `Where I've worked & studied.` (sans display with one serif italic word) + current role card (company `Akarvi Labs Pvt. Ltd.`, role `Junior Software Developer`, period from data, location if set, profile monogram plate) + quiet `More about me ↗` link. **Right:** vertical timeline combining experience and education entries — mono period, role/degree title, organization, one-line description, up to 3 skill tags. Current role node uses a lime dot/hairline; past nodes are neutral with hairline separators. No cards inside the timeline.
- Mobile: heading → current role card → flat timeline list with a left hairline rail; period as mono label above title; no sticky behavior.

### 7.2 Technology Ecosystem (`03 / TECH ECOSYSTEM`) — instrument band

- Header: kicker + sans heading `The stack I *build with*.` + right-side quiet link `Explore the stack ↗` (to Lab stack view once available; omitted otherwise).
- Desktop: framed bento of **category cells** (Frontend, Backend, Database, Mobile, Tools, Exploring — only categories with skills render). Each cell: mono category header with count (`FRONTEND · 6`), core technologies as compact rows/pills (name + optional short context), and a subtle cyan hover tick. Highlight 4–6 "core" skills with a lime marker; everything else stays neutral. Uneven spans allowed (e.g., Frontend 5 / Backend 4 / Database 3 on row one; remaining categories 4/4/4).
- **No proficiency percentages, progress bars, radar charts, or continuous logo marquee.** Skills are not scored in data. No "years of experience" claims.
- Tablet: 2-up category cells. Mobile: stacked bordered cells or a two-column compact chip grid per category, all text ≥ 12 px mono; no horizontal scroll.

### 7.3 Current Learning & Experiments (`04 / CURRENT SIGNAL`) — mixed bento

- Header: kicker `04 / CURRENT SIGNAL`, sans heading `Learning in public, *shipping experiments*.` with right slot `Open the lab ↗` / `Learning hub ↗` depending on active focus.
- Desktop bento on 12 cols:
  - **Learning cell (7 cols):** framed panel with mono header `LEARNING / IN PROGRESS`; 2–3 current learning resources as rows: kind badge, title (`h3`), difficulty chip, reading time, arrow. One featured roadmap/resource may appear as a larger lead item. Cyan is used for metadata ticks and reading time only.
  - **Experiments stack (5 cols):** two experiment cards stacked or side-by-side depending on count, each with a 4:3 / 16:10 placeholder or real preview, `Experiment`/type badge in violet-soft, title, one-line summary, `Try the demo →` when `demoKey` exists. Violet appears here and **nowhere else on the homepage** as a section accent.
- If no learning resources exist, the learning cell becomes a compact "Currently exploring" note from settings; if no experiments exist, the band collapses to a single learning panel (no empty holes).
- Mobile: Learning panel first, experiments below as single-column cards with visible badges; no carousel.

### 7.4 Developer Activity (`05 / ACTIVITY`) — log band

- Concept: a developer log in the workspace, **not** a fake GitHub graph.
- Desktop: 4/8 split. Left: kicker `05 / ACTIVITY`, sans heading `Lately, in public.`, short line, and two quiet links (`Journal ↗`, `All projects ↗`). Right: bordered log panel with mono header `ACTIVITY / MANUAL SNAPSHOT` and 5–6 rows. Row anatomy: mono date (`18 DEC`), type icon in lime or neutral, activity title (Manrope 600, 16 px), optional one-line description, trailing arrow when a link exists. Hairline separators. Hover: row background `--surface-2`, arrow nudges.
- Rows are derived from real `Activity` records (published) and may interleave latest published articles only if the activity record already links them — no synthesized entries.
- **No contribution heatmap / commit graph** unless a real, verified GitHub integration exists (out of scope). No fake continuous timestamps or "live" counters. `MANUAL SNAPSHOT` note keeps honesty.
- Mobile: heading and links first, then the log list with date above title; rows are not cards, just hairlines.

### 7.5 Student Resources (`06 / FOR BUILDERS`) — editorial community band

- Desktop 5/7 split: **left** editorial panel — kicker `06 / FOR BUILDERS`, sans heading `Notes for students & *early-career builders*.` (generous type), short paragraph on why the learning hub exists, primary lime CTA `Browse the learning hub →` and optional secondary `Open roadmaps`. **Right:** 2×2 grid of compact resource cards: kind badge (Guide, Roadmap, Notes, Resource), title, difficulty + reading time in mono, arrow. Pull 4 items from published `LearningResource` (prefer guides/roadmaps); category chips or a category label on each.
- Accent: lime for CTA/arrow hover; cyan for difficulty/reading-time metadata only. No violet.
- Mobile: heading/CTA block first, then resource cards single column with full-width tap targets; 2-up only if titles are short (prefer single column).

### 7.6 Collaboration Invitation (`07 / COLLABORATE`) — dramatic close

- One wide `EditorialPanel`-style surface (no glass; background `--surface-1` with a restrained lime radial wash from the bottom-right and one 1 px lime top edge or corner ticks). Desktop 7/5 split:
  - **Left:** kicker `07 / COLLABORATE`, large heading — this is one of the few fully serif or serif-accented moments allowed: `Have an idea? Let's build something *useful*.` in Manrope ExtraBold with a serif italic accent, or full Instrument Serif display if approved visually. Short copy (max 48ch), two CTAs: primary lime `Start a collaboration`; secondary `See how I can work with you` (to `/collaborate#ways`).
  - **Right:** a compact dark "command strip" — terminal-style block or mono lines showing collaboration types as real chips/rows (Project collaboration, Mentoring, Student guidance, Open-source, etc. from `CollaborationOpportunity` / settings) and a decorative prompt `$ start --collaboration` where `--collaboration` is cyan. Purely supplementary; not a second interactive terminal.
- Mobile: stacked; heading and copy first, CTAs full-width stacked below 480 px, command strip simplified to a bordered list or hidden if it crowds. Bottom padding clears the mobile dock.

### 7.7 Footer

- Retains the large closing line but mixes type: sans bold statement with one serif italic phrase, e.g. `Let's make something *worth shipping*.`
- Three link columns (Explore, Practice, Connect), configured social links only, availability pill, and the clipped `ADITYA.DEV` watermark on desktop only. Copyright line + `Built with Next.js, MongoDB & stubborn attention to detail.`
- Mobile: 2-column link grid or stacked columns, no watermark, bottom safe-area padding for the dock.

---

## 8. Desktop and Mobile Visual Experience

### 8.1 Desktop (≥ 1024 px, designed at 1440 px)

- **Shell:** floating glass pill nav (existing spec) centered at top, 16 px offset, wordmark left, links center, availability dot + `⌘K` + theme toggle right. Footer is a full editorial band.
- **First impression:** above the fold, the left side establishes Aditya (name, role, availability, statement, two CTAs, socials) while the right side shows a layered workstation: desk readout behind, dark terminal in front, optional micro-cards at ≥ 1280 px. The composition has depth and asymmetry without clutter.
- **Scrolling rhythm:** dense hero → rich project bento → quiet journey → instrument grid → mixed learning/experiments bento → log band → quiet student resources → dramatic collaboration panel → footer.
- **Interaction texture:** hover reveals on project cards, terminal commands with chips and keyboard history, filter chips with Motion/CSS transitions, copy-email toast, theme toggle crossfade, below-fold reveals (≤ 3-item stagger). Hover-only effects never carry essential information.
- **Density:** spacious but not empty. Blueprint grid and corner ticks appear in controlled places; hairlines and white space do the structural work; panels are reserved for terminal, project media frames, and bento cells that hold data.
- **Ultrawide:** content capped at 1440 px container with background glow bleeding; no stretched hero text.

### 8.2 Tablet (768–1023 px)

- Compact navigation mode: glass top bar + bottom dock, no floating desktop nav.
- Hero stacks: identity first, simplified desk strip, terminal full width (~380 px tall).
- Projects: anchor full-width, others 2-up. Tech ecosystem: 2-up category cells. Learning/experiments: stacked panels. Journey/Activities/Resources/Collaboration keep their two-column splits only where columns are at least ~320 px wide; otherwise stack.
- Touch targets stay ≥ 44 px; hover effects are optional enhancements only.

### 8.3 Mobile (360–767 px, designed at 390×844 first)

- **Independent design:** single-column narrative; the dock is the primary navigation (Home, Work, Lab, Learn, More) with a top bar for logo/theme/menu.
- **Hero:** role + name + statement (≤ 4 lines) + intro (≤ 5 lines) + stacked CTAs + social icons + compact terminal with command chips. No desk sheet, no floating cards. Fits intuitively without requiring the user to scroll past a giant heading to discover the terminal.
- **Projects:** vertical stack of full-width cards; badges always visible; stack tags summarized; filter chips in a contained horizontal rail (no page overflow). Section links become full-width secondary buttons.
- **Bento collapse order:** each dense band keeps its strongest single element first, secondary items next. No two-column micro-text under 360 px. Dense bands use less vertical padding than desktop.
- **Type floors:** hero H1 `~2.4rem` minimum; section headings `~1.9rem`; body 16 px; mono labels ≥ 11 px (essential labels ≥ 12 px); code 13 px.
- **Touch and scroll:** all interactive elements ≥ 44 px tall; dock reserves safe-area inset; no hover-dependent reveals; no horizontal page scroll at 360 px; tables/pre blocks scroll inside their own containers.
- **Motion:** reveals reduce to opacity or off; hero boot typing skipped under reduced motion; sticky behaviors removed on mobile.

---

## 9. What We Keep, Adjust, Replace, and Add (M1 → v2)

### 9.1 Tokens

| Token group | Decision | Notes |
|---|---|---|
| Surfaces `--bg`…`--surface-3`, text, borders, status (`success/warning/danger/info`), overlay, grid-line | **Retain unchanged** | Both themes already pass contrast checks. |
| Lime accent set (`--accent*`) | **Retain unchanged** | Remains the signature; usage now explicit (CTA, active, focus, online). |
| Terminal set (`--terminal*`) | **Retain unchanged** | Dark in both themes; now also used by the interactive hero terminal and command strip. |
| Glass, elevation, radii, spacing, grid, breakpoints, motion durations/easings | **Retain unchanged** | Glass restrictions and radius discipline stay. |
| **Cyan set** (`--accent-cyan*`) | **New** | Data/output/runtime accent; dark `#5EE1EE`, light text `#0B6570`; soft/line/ink tokens. |
| **Violet set** (`--accent-violet*`) | **New** | Lab/experiments only; dark `#B3A1FF`, light text `#5B3DC8`; soft/line/ink tokens. |
| Type families | **Retain** | Instrument Serif, Manrope, JetBrains Mono stay. No new font dependency. |
| Type scale | **Adjust** | Add `hero-display`, `display-sans-1`, `display-sans-2`; demote existing serif `display-2/3` to budgeted editorial roles. Existing `display-1` may remain as an alias/utility but is not the default hero voice. |
| Motion tokens | **Retain; revise budget** | Static-first rule; cursor-aura idea dropped; terminal boot ≤ 1.2 s once per session. |

### 9.2 Existing components (`src/components/ui`, `layout`, `shared`)

| Component | Decision | Change |
|---|---|---|
| `Button` (`button.tsx`) | **Retain** | Variants/sizes/states unchanged. Primary stays lime; secondary transparent/bordered; `signal` links stay lime. Arrow nudge and loading preserved. |
| `Badge` / `StatusPill` (`badge.tsx`) | **Retain, add variants** | Keep `category`, `sample`, `placeholder`, `stage`, `difficulty`, `outline`, status `open/limited/closed/info`. Add `data`/`live` (cyan-soft + cyan dot) and `experiment` (violet-soft + violet border) variants for metadata/lab contexts. `Sample` and `Placeholder` stay warning/neutral dashed and remain text-labeled. |
| `Panel` / `EditorialPanel` (`panel.tsx`) | **Retain** | Default `Panel` stays calm, 4 px radius, no shadow. New `BentoCell` wrapper composes a framed header + body on top of `Panel` (see 9.3). `EditorialPanel` corner ticks/signal line retained; accent tone can follow section. |
| `SectionHeading` (`shared/section-heading.tsx`) | **Adjust** | Same props (`index`, `label`, `title`, `description`, `action`, `as`). New visual default: Manrope ExtraBold heading with optional `*serif italic accent*`; add `editorial` variant for serif-led moments. Keep 12-col alignment, kicker tick, `AccentText` parsing. |
| `AccentText` (`shared/accent-text.tsx`) | **Retain, extend** | Still parses only `*single-asterisk*` spans; allow an accent tone (`lime` default, `cyan`/`violet` only where the usage matrix allows) and ensure it works inside sans-bold headings. |
| `Logo` (`ui/logo.tsx`) | **Retain** | Wordmark unchanged (dot lime only). New `ProfilePlate` (monogram `AC` or avatar) is a separate component, not a Logo variant. |
| `DataRow` (`ui/data-row.tsx`) | **Retain** | Used in desk sheet, readouts, admin. |
| `Kbd`, `Input`, `Select`, `Textarea`, `Field`, `Tabs`, `Dialog`, `Notice`, `EmptyState`, `Skeleton` | **Retain** | No visual direction change; keep focus/ARIA behavior. `Dialog`/sheet reused for mobile filter sheet and lightbox. |
| `ThemeProvider`, `ThemeToggle`, `AppToaster`, `SkipLink` | **Retain** | Theme default dark, manual light; toasts for copy/save/errors. |
| `src/app/layout.tsx` fonts/metadata/viewport | **Retain / adjust at M3** | Fonts unchanged; homepage metadata becomes personal (name/role), replacing the current metadata only when `/` is replaced. Root `metadataBase` and noindex-until-M9 behavior unchanged. |
| `src/app/globals.css` | **Adjust** | Add cyan/violet tokens in `:root` and `.light`, add their `@theme inline` bridge entries, add sans display type utilities and helper classes (`.type-hero-display`, `.type-display-sans-1/2`, accent helpers). Core tokens unchanged. |
| Foundation specimen (`src/app/page.tsx` + `src/components/foundation/*`) | **Retain until M3, then retire from `/`** | Not part of the real homepage. When M3 begins, `/` is replaced and the specimen is removed or moved to a dev-only preview route. M1's 5 Playwright smoke assertions target the specimen and must be updated at that time (not now). |

### 9.3 New components to build in M3 (design spec only — not implemented yet)

| Component | Type | Purpose |
|---|---|---|
| `HomeHero` / `HeroIdentity` + `HeroWorkstation` | Server shell + client terminal island | 7/5 hero composition with layered workstation. |
| `TerminalWindow` (reusable) | Client | Title bar, output log, prompt input, chips, history, local command registry. Hero uses compact mode; Lab uses full mode. |
| `ProfilePlate` | Server | `AC` monogram or uploaded avatar with role/name lockup. |
| `BentoGrid` + `BentoCell` | Server | 12-col bento primitives with framed mono header (`index`, `label`, optional status) and consistent padding. |
| `StatusReadout` / `DeskSheet` | Server | Mono-header readout card for role/focus/stack (`DataRow` based). |
| `ProjectShowcase` + `ProjectCard` | Server + small client filter wrapper | Asymmetric featured bento, media frame, HTML badges, single stretched link, hover reveal. |
| `StackMap` / `TechEcosystem` | Server | Grouped skill categories with core markers; no proficiency UI. |
| `JourneyTimeline` | Server | Compact home timeline and full about timeline from experience + education. |
| `ExperimentCard` | Server | Violet-labelled preview card with optional demo link. |
| `ActivityLog` | Server | Real activity rows from `Activity` data. |
| `ResourceCard` (compact) | Server | Student-resource cards on home; full cards on `/learning`. |
| `CollaborationCta` | Server | Wide closing panel with command strip. |
| `SiteHeader` / `SiteFooter` / `CommandPalette` | Mixed | Shell elements arrive with M3/M-later; desktop floating nav, mobile top bar + dock as previously specified. |
| `Reveal` | Client (tiny) | IntersectionObserver below-fold reveal wrapper, no-JS visible. |

### 9.4 Dependencies note

`package.json` currently has **no** `motion`/`framer-motion`, `cmdk`, or Radix tooltip/popover packages. **Approved strategy:** CSS transitions/animation first; Motion is added only if it clearly improves a complex layout/filter transition (e.g., project filtering), always respecting `prefers-reduced-motion`. Any new dependency must be recorded with its justification. Icons (`lucide-react`), Radix Dialog/Tabs, Sonner, `next-themes`, and existing tokens cover the homepage requirements above.

---

## 10. Content, Honesty, and Presentation Rules (v2 additions)

- **Identity data is real or absent.** Hero role/company/name/bio come from `Profile`; availability/current focus from `SiteSettings`; stack from `Skill`; terminal output from real records. When a field is absent, the related UI is omitted or uses the designed honest fallback (no invented location, email, or résumé).
- **Links are live or omitted.** GitHub/LinkedIn/résumé/email actions render only with a configured, validated URL. No `href="#"` placeholders. The collaboration/contact forms remain the guaranteed channel while socials are being finalized.
- **Sample and placeholder content stays labelled.** Sample projects/articles/resources keep `Sample`; generated preview images keep `PLACEHOLDER MOCKUP` in HTML; placeholder art remains schematic with no fabricated revenue/users/metrics.
- **No fake activity.** The activity log uses real `Activity` documents (and verified published content only). No synthesized commits, no heatmap, no "live viewers", no uptime counters, no fake stats band. `MANUAL SNAPSHOT` is the honest status label.
- **Terminal is read-only and local.** Commands never hit the network or database at runtime in the browser; they render from server-provided real data. Unknown commands give helpful guidance. No command reveals private data, tokens, or admin routes.
- **Reading order and dates:** existing rules retained (`<time dateTime>`, human-readable dates, computed reading time, exact tech names from the controlled list).
- **Prose and code in later pages:** existing `.prose-workspace` rules retained; detail pages may use serif `h2` headings inside long-form Markdown (the serif budget applies to homepage section headers, not article body subheads, which keep their current editorial style).

---

## 11. Accessibility (deltas and retained standards)

- **Contrast:** dark canvas ratios — lime `#C4F55A` ≈ 15.7:1, cyan `#5EE1EE` ≈ 12.8:1, violet `#B3A1FF` ≈ 9.0:1 against `--bg`; lime ink on lime ≈ 15:1, cyan ink on cyan ≈ 12:1, violet ink on violet ≈ 8.6:1. Light canvas: cyan `#0B6570` ≈ 6.1:1 and violet `#5B3DC8` ≈ 6.4:1 on `--bg`, both above AA for normal text. Accent never substitutes for a text label or icon meaning.
- **Accent + meaning:** active filters use fill + border + check/`aria-pressed`; status uses dot + label; experiment cards use violet badge text; learning metadata uses cyan text; errors keep icon + text.
- **Terminal:** output region `role="log"` + `aria-live="polite"`, focusable and keyboard operable; command chips are real buttons with ≥ 44 px height (sm visual permitted inside desktop window if hit area is padded to 44 px); input has a visually hidden label; caret/blink stops under reduced motion; initial output is readable without JS.
- **Hero semantics:** one `<h1>`; personal lockup is not a heading; decorative dots/ticks/grid `aria-hidden`; social icon links have accessible names; copy-email action announces success via toast + `aria-live`.
- **Tabs/filters/dialogs:** existing Radix patterns retained; filter results use `aria-busy` and preserve focus; mobile sheets trap focus and restore it.
- **Reduced motion / zoom:** same rules as v1 (no transforms/typing/pulse under `prefers-reduced-motion`, usable at 200% zoom and 320 px-equivalent reflow, focus visible on both themes and over terminal/backdrop).
- **Images:** meaningful screenshots require alt text before saving; placeholder previews use descriptive placeholder alt; badges in HTML so screen readers perceive placeholder/sample status.

---

## 12. Design QA Checklist (v2 — run before calling the homepage done)

- [ ] **First screen test (5 seconds):** Does a stranger see Aditya's name, role, what he builds, and how to explore his work/collaborate — without mistaking the page for a design-system demo or template?
- [ ] Does the page still look complete and premium in a **static screenshot with animations disabled and JS off** (identity, CTAs, initial terminal output, project previews all present)?
- [ ] Is Instrument Serif limited to editorial accents/quotes/moments, with headlines led by Manrope ExtraBold?
- [ ] Is lime the dominant signal, cyan used only for data/output/learning, and violet used only in the Lab/experiments context (≤ 1 violet element per section)?
- [ ] Are at least two accents never mixed inside a single component in a way that muddies their meaning?
- [ ] Does the hero workstation layer without overlapping text at 1024, 1280, 1440, and 1920 px?
- [ ] Do project cards show real previews/placeholder previews, readable titles/summaries without hover, visible Sample/Placeholder badges where applicable, and a single accessible link?
- [ ] Are missing GitHub/LinkedIn/email/résumé actions cleanly omitted or honestly handled — no dead links?
- [ ] Are there no fake metrics, fake heatmaps, fake live counters, or invented bio facts?
- [ ] Mobile (360 and 390 px): hero stacks cleanly, terminal fits, CTAs full-width and reachable, bottom dock clears content, no horizontal overflow at any section.
- [ ] Tablet (768 px): grid engages, bento cells span correctly, compact navigation used.
- [ ] Light theme: text/accents meet contrast, terminal stays dark, glows stay faint.
- [ ] Keyboard-only: nav, terminal, chips, filters, project links, collaboration CTA all reachable in order with visible focus.
- [ ] Reduced motion: no typing/pulse/reveal/layout animation; content unchanged.
- [ ] Below the fold reveals are subtle (≤ 3-item stagger) and never delay LCP content.
- [ ] Does each section have a distinct composition (no repeated heading + three-box template) and a designed empty/limited state?
- [ ] Does it feel unmistakably like ADITYA.DEV rather than a generic developer template?

---

## 13. M3 Handoff Notes (deferred — do not build yet)

1. **Status:** **Approved — direction and final decisions locked (2026-12-26).** M1 code, tokens, tests, and the temporary specimen page are unchanged; M2 is the current milestone and M3 must not start until M2 is reviewed/closed. M3 implementation scope below is recorded for that moment.
2. **M3 scope (homepage):** add cyan/violet tokens + sans display utilities (`globals.css`, `@theme inline`); build the new components in 9.3; replace `src/app/page.tsx` with the real homepage reading through existing `features/*.queries.ts`; replace the specimen metadata and retire/move `src/components/foundation/*`; update the 5 Playwright M1 smoke assertions in `tests/e2e/` to the new homepage contract; keep the existing M1 unit/integration suites (116 tests) green.
3. **Data touchpoints:** profile (name, headline, shortBio, avatar, links, resume), settings (availability, hero/home settings, currentFocus), skills (grouped, core), projects (published, featured, placeholder flag, stage), experiences + educations, learning resources, experiments, activities, collaboration opportunities, social links. No schema or seed changes are expected for M3 unless gaps surface during implementation; any change must preserve seed idempotency and production guard.
4. **Auth/admin:** unchanged by this direction; `/admin` routes remain gated by `src/proxy.ts` with the existing `aditya_admin_session` cookie.
5. **Locked owner decisions (2026-12-26):**
   - **Hero headline:** fixed tagline **"Building digital experiences that make _ideas useful._"** with **Instrument Serif italic** for the accent phrase `ideas useful.` Below it, the role line is dynamic (`Junior Software Developer @ Akarvi Labs Pvt. Ltd.`), and role, short bio, availability, technologies, and social links remain data-driven and editable in the future admin dashboard. The headline itself is a fixed brand statement, not an admin field.
   - **Project showcase:** asymmetric **7/5** anchor row, **5/7** second row, additional compact cards only when sufficient real content exists; never pad with fabricated projects.
   - **`NOW BUILDING`:** included in the **first M3 hero implementation**, rendered only from **verified** project or activity data (published, not sample/needsReview); hidden when unavailable. Never invent ongoing work or project progress.
   - **Animation:** **CSS-first**; Motion only when it provides a meaningful improvement (complex layout transitions, project filtering); always respect `prefers-reduced-motion`.
   - **Approved direction:** THE LIVE WORKSPACE; Manrope-led typography with controlled Instrument Serif accents; lime/cyan/violet semantic color roles; desktop 7/5 hero composition; interactive terminal workstation; Workbench Ledger project showcase; independent mobile-first composition; premium dark and warm-paper light themes.
6. **Non-negotiable architectural principle:** the portfolio is **content-driven, not screenshot-driven or hardcoded**. Changing the role, availability, bio, technologies, social links, projects, learning resources, or activities in the admin dashboard must update the corresponding homepage sections through the data layer; only explicitly fixed brand copy (the approved hero headline) lives in code.
