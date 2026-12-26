/**
 * Sample project case studies.
 *
 * ALL six are illustrative placeholders (`isSample: true`, `needsReview: true`):
 * no private links, customer data, metrics, or testimonials. The Ecomax
 * E-Care CRM entry is deliberately sanitized and generalized.
 */

const createdAt = new Date("2025-12-01T09:00:00.000Z");

function placeholderImage(url: string, alt: string) {
  return { url, alt, isPlaceholder: true, width: 1200, height: 750 };
}

function sampleSeo(title: string, description: string) {
  return { title, description, ogImageUrl: undefined, noIndex: true };
}

export const SEED_PROJECTS: Record<string, unknown>[] = [
  {
    seedKey: "project:ecomax-ecare-crm",
    title: "Ecomax E-Care CRM",
    slug: "ecomax-ecare-crm",
    previousSlugs: [],
    summary:
      "Sanitized full-stack case-study placeholder for a customer-relationship workspace: contacts, service tickets, and team activity in one web application.",
    categorySlug: "full-stack",
    tags: ["crm", "full-stack", "case-study"],
    techStack: ["TypeScript", "React", "Node.js", "MongoDB", "REST API"],
    thumbnail: placeholderImage(
      "/images/projects/ecomax-ecare-crm.webp",
      "Placeholder mockup for the Ecomax E-Care CRM sample case study",
    ),
    gallery: [
      {
        url: "/images/projects/ecomax-ecare-crm.webp",
        alt: "Placeholder mockup for the Ecomax E-Care CRM sample case study",
        isPlaceholder: true,
        width: 1200,
        height: 750,
        caption: "Placeholder mockup — sample gallery slot pending real screenshots",
      },
    ],
    stage: "in-progress",
    stageNote: "Sample case study — details pending owner review",
    role: null,
    year: "2025",
    overview: [
      "## Overview",
      "",
      "Ecomax E-Care CRM is presented here as a sanitized case-study placeholder for a customer-care workspace. The intended narrative is a full-stack application that brings contact records, support tickets, and team follow-ups into a single interface.",
      "",
      "> **Sample case study.** All descriptions, architecture notes, and technology choices on this page are illustrative placeholders for owner review. They are not verified project facts and contain no confidential client, customer, or employer information.",
      "",
      "The final version of this page will be replaced with an owner-approved summary, verified responsibilities, and real screenshots before launch.",
    ].join("\n"),
    problem: [
      "Customer-care teams often coordinate work across spreadsheets, inboxes, and disconnected task lists. The sample brief describes a workspace where a support request, the contact it belongs to, and the follow-up history stay linked so nothing is lost between handoffs.",
      "",
      "This problem statement is illustrative and must be replaced or confirmed by the owner.",
    ].join("\n"),
    solution: [
      "The placeholder solution is a role-aware web application with three primary surfaces: a contacts directory, a ticket queue with status transitions, and an activity feed summarizing recent changes. A shared API layer validates requests and enforces access rules before data reaches the interface.",
      "",
      "No production implementation details are claimed here.",
    ].join("\n"),
    architecture: {
      summary:
        "Illustrative three-tier architecture: a React client, a stateless API layer with request validation and authentication middleware, and a MongoDB data store. Architecture is intentionally generalized and contains no proprietary details.",
      diagram: null,
      decisions: [
        {
          title: "Separate API from UI concerns",
          body: "The client talks only to a typed API boundary so validation and authorization rules can be tested independently of the interface.",
        },
        {
          title: "Model tickets as event history",
          body: "Status changes are recorded as timestamped entries so the activity view can be derived without overwriting prior state.",
        },
        {
          title: "Keep the sample generic",
          body: "Client-specific terminology, data fields, and workflows are intentionally omitted from this placeholder case study.",
        },
      ],
    },
    features: [
      {
        title: "Contacts directory",
        description:
          "A searchable list of customer records with a detail view for notes and linked tickets. Illustrative sample feature.",
      },
      {
        title: "Ticket queue",
        description:
          "Support requests grouped by status with clear ownership and timestamps. Illustrative sample feature.",
      },
      {
        title: "Activity timeline",
        description:
          "A chronological feed of updates so teammates can catch up quickly. Illustrative sample feature.",
      },
    ],
    challenges: [
      {
        title: "Describing the work without exposing client details",
        description:
          "A real CRM case study naturally contains sensitive workflows. The placeholder avoids specifics until the owner supplies an approved public description.",
        resolution: "Keep the narrative generic and flag the entry as a sample until owner review.",
      },
    ],
    links: {
      github: null,
      live: null,
      repoNote: "Private work — no public repository link",
      liveNote: "No public demo",
    },
    sanitizedNotice:
      "Sanitized sample case study. No confidential client, customer, or employer details; all text and technology choices are placeholders pending owner approval.",
    featured: true,
    order: 0,
    status: "published",
    publishedAt: new Date("2025-12-20T10:00:00.000Z"),
    isSample: true,
    needsReview: true,
    seo: sampleSeo(
      "Ecomax E-Care CRM — Sample Case Study",
      "Sanitized placeholder case study for a customer-care CRM workspace. Sample content pending owner review.",
    ),
    createdAt,
  },
  {
    seedKey: "project:maison-luxora",
    title: "Maison Luxora",
    slug: "maison-luxora",
    previousSlugs: [],
    summary:
      "Sample digital commerce and brand-experience placeholder: a refined storefront concept focused on storytelling, product discovery, and a calm checkout flow.",
    categorySlug: "full-stack",
    tags: ["e-commerce", "frontend", "sample"],
    techStack: ["Next.js", "React", "TypeScript", "Tailwind CSS"],
    thumbnail: placeholderImage(
      "/images/projects/maison-luxora.webp",
      "Placeholder mockup for the Maison Luxora sample commerce experience",
    ),
    gallery: [],
    stage: "concept",
    stageNote: "Sample concept — pending verified owner description",
    role: null,
    year: "2025",
    overview: [
      "## Overview",
      "",
      "Maison Luxora is a sample commerce-experience placeholder used to illustrate how an editorial storefront could present products through a calm, image-led narrative.",
      "",
      "> **Sample case study.** This project is an illustrative placeholder for owner review. The scope, features, and technology list are examples only and do not represent verified work.",
    ].join("\n"),
    problem:
      "Luxury and boutique storefronts need to communicate craft and story without making product discovery slow. This placeholder explores how editorial layout and straightforward navigation can coexist.",
    solution:
      "A content-first storefront concept: a curated landing page, category browsing, product detail pages with clear options, and a minimal cart summary. Interactions are designed to stay accessible on keyboard and mobile.",
    architecture: {
      summary:
        "Illustrative frontend-led architecture with a component library, server-rendered catalogue pages, and a small API for cart state. Placeholder only.",
      diagram: null,
      decisions: [
        {
          title: "Design tokens first",
          body: "Typography, spacing, and color are defined as shared tokens so marketing sections and product pages stay visually consistent.",
        },
        {
          title: "Progressive enhancement",
          body: "Core browsing and product information work without client-side JavaScript; richer interactions layer on top.",
        },
      ],
    },
    features: [
      {
        title: "Editorial landing page",
        description:
          "A story-led homepage that introduces the brand before shoppers browse. Illustrative sample feature.",
      },
      {
        title: "Product detail view",
        description:
          "Clear imagery, concise descriptions, and option selection with visible focus states. Illustrative sample feature.",
      },
      {
        title: "Sliding cart summary",
        description:
          "A lightweight cart drawer that keeps shoppers in context. Illustrative sample feature.",
      },
    ],
    challenges: [
      {
        title: "Balancing imagery and performance",
        description:
          "Large brand imagery can slow down a storefront. The concept plans responsive image sizes and lazy loading below the fold.",
      },
    ],
    links: {
      github: null,
      live: null,
      repoNote: "Sample project — repository link not supplied",
      liveNote: "Sample project — live link not supplied",
    },
    sanitizedNotice:
      "Sample project placeholder. Brand, features, and technology list are illustrative and must be replaced with verified owner details before launch.",
    featured: true,
    order: 1,
    status: "published",
    publishedAt: new Date("2025-12-18T10:00:00.000Z"),
    isSample: true,
    needsReview: true,
    seo: sampleSeo(
      "Maison Luxora — Sample Commerce Experience",
      "Sample commerce-experience placeholder case study pending owner verification.",
    ),
    createdAt,
  },
  {
    seedKey: "project:medipulse",
    title: "MediPulse",
    slug: "medipulse",
    previousSlugs: [],
    summary:
      "Sample health-tech dashboard concept: a role-based workspace for tracking appointments, queue status, and operational summaries with clear data presentation.",
    categorySlug: "full-stack",
    tags: ["health-tech", "dashboard", "sample"],
    techStack: ["React", "TypeScript", "Node.js", "PostgreSQL"],
    thumbnail: placeholderImage(
      "/images/projects/medipulse.webp",
      "Placeholder mockup for the MediPulse sample health-tech dashboard",
    ),
    gallery: [],
    stage: "concept",
    stageNote: "Sample concept — not a real medical product",
    role: null,
    year: "2025",
    overview: [
      "## Overview",
      "",
      "MediPulse is a sample health-tech dashboard placeholder exploring how operational data can be presented clearly to different roles in a care setting.",
      "",
      "> **Sample case study.** This is not a medical device or a real health product. All descriptions and technology choices are illustrative placeholders for owner review.",
    ].join("\n"),
    problem:
      "Operational dashboards often display dense data with little hierarchy. The placeholder concept asks how appointment lists, status counts, and alerts could be organized so a busy user can scan them quickly.",
    solution:
      "A dashboard concept with a small set of summary cards, a filterable appointment table, and a detail panel that shows one record at a time. Color is used alongside labels and icons so status never depends on color alone.",
    architecture: {
      summary:
        "Illustrative dashboard architecture with a typed API, role-scoped queries, and server-side aggregation for summary counts. Placeholder only.",
      diagram: null,
      decisions: [
        {
          title: "Server-side aggregation",
          body: "Summary counts are computed in the data layer rather than the client, keeping dashboards predictable as records grow.",
        },
        {
          title: "Role-scoped reads",
          body: "Each role receives only the fields and records it needs, keeping the interface focused and reducing exposure.",
        },
      ],
    },
    features: [
      {
        title: "Operational summary cards",
        description:
          "At-a-glance counts for the day with explicit labels and timestamps. Illustrative sample feature.",
      },
      {
        title: "Filterable appointment table",
        description:
          "A compact table with status filters, keyboard navigation, and an empty state. Illustrative sample feature.",
      },
      {
        title: "Record detail panel",
        description:
          "A focused panel for reviewing one appointment without losing table context. Illustrative sample feature.",
      },
    ],
    challenges: [
      {
        title: "Making status readable for everyone",
        description:
          "Clinical statuses are often encoded with color alone. The concept pairs color with text labels and icon shapes.",
      },
    ],
    links: {
      github: null,
      live: null,
      repoNote: "Sample project — repository link not supplied",
      liveNote: "Sample project — live link not supplied",
    },
    sanitizedNotice:
      "Sample health-tech concept. Not a medical device or real product; all copy and technology choices are illustrative and pending owner review.",
    featured: true,
    order: 2,
    status: "published",
    publishedAt: new Date("2025-12-15T10:00:00.000Z"),
    isSample: true,
    needsReview: true,
    seo: sampleSeo(
      "MediPulse — Sample Health-Tech Dashboard",
      "Sample dashboard concept placeholder. Illustrative content pending owner review.",
    ),
    createdAt,
  },
  {
    seedKey: "project:sentinelx",
    title: "SentinelX",
    slug: "sentinelx",
    previousSlugs: [],
    summary:
      "Sample backend and security engineering placeholder: an API-first service concept for collecting security events, applying rules, and surfacing prioritized alerts.",
    categorySlug: "backend",
    tags: ["backend", "security", "sample"],
    techStack: ["Java", "Spring Boot", "PostgreSQL", "Docker"],
    thumbnail: placeholderImage(
      "/images/projects/sentinelx.webp",
      "Placeholder mockup for the SentinelX sample security-backend case study",
    ),
    gallery: [],
    stage: "concept",
    stageNote: "Sample concept — architecture is illustrative",
    role: null,
    year: "2025",
    overview: [
      "## Overview",
      "",
      "SentinelX is an illustrative backend-focused case study placeholder about ingesting security events, evaluating simple rules, and presenting prioritized alerts to an operator.",
      "",
      "> **Sample case study.** The system described here is a hypothetical design placeholder. It has not been represented as a deployed product, and technology choices are illustrative pending owner review.",
    ].join("\n"),
    problem:
      "Security events arrive at different rates and levels of urgency. A useful service must ingest them reliably, avoid noisy duplicate alerts, and keep an audit trail of what happened and when.",
    solution:
      "A service concept with an ingestion endpoint, a rule-evaluation stage, a deduplication window, and an alert API. Each stage is designed to fail independently so a rule error does not drop incoming events.",
    architecture: {
      summary:
        "Illustrative event pipeline: ingestion API → validation queue → rule evaluator → alert store. Stateless service instances read and write a relational database. Placeholder only.",
      diagram: null,
      decisions: [
        {
          title: "Validate at the edge",
          body: "Malformed events are rejected with a clear error at ingestion so downstream stages can assume a known shape.",
        },
        {
          title: "Short deduplication window",
          body: "Repeated identical events within a configurable window collapse into one alert with an updated count.",
        },
        {
          title: "Auditable state changes",
          body: "Alert acknowledgements and rule updates are stored as explicit records with actor and timestamp.",
        },
      ],
    },
    features: [
      {
        title: "Event ingestion API",
        description:
          "A validated endpoint for submitting security events with retry-safe identifiers. Illustrative sample feature.",
      },
      {
        title: "Rule evaluation",
        description:
          "Configurable checks that turn raw events into ordered alerts. Illustrative sample feature.",
      },
      {
        title: "Alert review workflow",
        description:
          "Acknowledge, assign, or dismiss alerts with a recorded audit trail. Illustrative sample feature.",
      },
    ],
    challenges: [
      {
        title: "Avoiding alert fatigue",
        description:
          "Duplicate and low-signal events can bury important ones. The concept groups repeated events and keeps severity explicit.",
      },
    ],
    links: {
      github: null,
      live: null,
      repoNote: "Sample project — repository link not supplied",
      liveNote: "Backend-only sample — no public demo",
    },
    sanitizedNotice:
      "Sample backend concept. No real security claims or deployed system; all details are illustrative placeholders pending owner review.",
    featured: false,
    order: 3,
    status: "published",
    publishedAt: new Date("2025-12-12T10:00:00.000Z"),
    isSample: true,
    needsReview: true,
    seo: sampleSeo(
      "SentinelX — Sample Backend Case Study",
      "Sample backend and security engineering placeholder pending owner review.",
    ),
    createdAt,
  },
  {
    seedKey: "project:devatlas-lab",
    title: "DevAtlas (experimental)",
    slug: "devatlas-lab",
    previousSlugs: [],
    summary:
      "Sample AI-assisted developer utility placeholder: a small tool that helps developers explore a codebase, collect notes, and draft documentation with human review.",
    categorySlug: "ai-experimental",
    tags: ["ai", "developer-tools", "sample"],
    techStack: ["Next.js", "TypeScript", "Node.js", "MongoDB"],
    thumbnail: placeholderImage(
      "/images/projects/devatlas-lab.webp",
      "Placeholder mockup for the DevAtlas experimental developer utility",
    ),
    gallery: [],
    stage: "concept",
    stageNote: "Experimental sample — pending owner verification",
    role: null,
    year: "2025",
    overview: [
      "## Overview",
      "",
      "DevAtlas (experimental) is a sample developer-tool placeholder exploring how AI assistance can help with orientation in an unfamiliar codebase while keeping a human in control of the output.",
      "",
      "> **Sample case study.** This is an illustrative concept placeholder for owner review. No model provider, accuracy claim, or production usage is asserted.",
    ].join("\n"),
    problem:
      "When joining a codebase, developers spend time finding entry points, mapping modules, and writing onboarding notes. An assistant can help draft orientation material, but generated text must be verifiable and easy to correct.",
    solution:
      "A small workspace where a developer records questions, links to relevant files, and asks for a draft explanation. Every generated draft is clearly labelled, editable, and saved only after the developer confirms it.",
    architecture: {
      summary:
        "Illustrative architecture: a web client, an API layer that assembles prompts from developer-selected context, and a document store for saved notes. AI output is treated as untrusted draft text. Placeholder only.",
      diagram: null,
      decisions: [
        {
          title: "Human confirmation before saving",
          body: "Generated drafts never become saved documentation automatically; the developer reviews and edits first.",
        },
        {
          title: "Explicit context selection",
          body: "Only files the developer selects are included in a request, keeping scope visible and avoiding broad repository access.",
        },
        {
          title: "Provider-agnostic boundary",
          body: "The draft service sits behind an internal interface so a model provider can be changed without touching the interface.",
        },
      ],
    },
    features: [
      {
        title: "Question notebook",
        description:
          "Capture orientation questions and attach relevant files or links. Illustrative sample feature.",
      },
      {
        title: "Draft explanations",
        description:
          "Generate editable explanations that stay marked as drafts until confirmed. Illustrative sample feature.",
      },
      {
        title: "Saved onboarding notes",
        description:
          "Keep confirmed notes organized so new contributors can reuse them. Illustrative sample feature.",
      },
    ],
    challenges: [
      {
        title: "Keeping generated text honest",
        description:
          "AI assistants can state plausible but incorrect details. The concept labels drafts and requires human confirmation before saving.",
      },
    ],
    links: {
      github: null,
      live: null,
      repoNote: "Experimental sample — repository link not supplied",
      liveNote: "Experimental sample — live link not supplied",
    },
    sanitizedNotice:
      "Experimental sample project. AI features, architecture, and technology list are illustrative placeholders pending owner review.",
    featured: false,
    order: 4,
    status: "published",
    publishedAt: new Date("2025-12-09T10:00:00.000Z"),
    isSample: true,
    needsReview: true,
    seo: sampleSeo(
      "DevAtlas (experimental) — Sample AI Utility",
      "Sample experimental AI developer-tool placeholder pending owner review.",
    ),
    createdAt,
  },
  {
    seedKey: "project:limegrid-ui",
    title: "LimeGrid UI Experiments",
    slug: "limegrid-ui",
    previousSlugs: [],
    summary:
      "Sample frontend interaction study: a collection of layout and motion experiments exploring responsive grids, easing, and reusable interface primitives.",
    categorySlug: "frontend",
    tags: ["frontend", "interaction", "sample"],
    techStack: ["React", "TypeScript", "CSS", "Vite"],
    thumbnail: placeholderImage(
      "/images/projects/limegrid-ui.webp",
      "Placeholder mockup for the LimeGrid UI experiments study",
    ),
    gallery: [],
    stage: "concept",
    stageNote: "Sample study — pending verified owner description",
    role: null,
    year: "2025",
    overview: [
      "## Overview",
      "",
      "LimeGrid UI Experiments is a sample frontend study placeholder focused on small, reusable interaction ideas: responsive grids, subtle motion, and accessible component states.",
      "",
      "> **Sample case study.** This is an illustrative placeholder for owner review. The experiments described are examples of the kind of study this project might cover.",
    ].join("\n"),
    problem:
      "Interface details such as spacing, focus states, and motion timing are easier to reason about when they are isolated. A small experiment space lets each idea be tested without the weight of a full product.",
    solution:
      "A set of self-contained demos with shared tokens and short write-ups explaining what each experiment tests. Each demo is small enough to rebuild or discard quickly.",
    architecture: {
      summary:
        "Illustrative frontend-only architecture: a Vite workspace with isolated demo routes, shared design tokens, and a small set of headless primitives. Placeholder only.",
      diagram: null,
      decisions: [
        {
          title: "One idea per demo",
          body: "Each experiment focuses on a single interaction or layout question so results are easy to compare.",
        },
        {
          title: "Tokens shared across demos",
          body: "Spacing, radius, and timing tokens are shared so experiments feel consistent and refinements carry over.",
        },
      ],
    },
    features: [
      {
        title: "Grid playground",
        description:
          "Adjust column count and gap to compare responsive layouts. Illustrative sample feature.",
      },
      {
        title: "Motion timing cards",
        description:
          "Compare easing curves and durations side by side. Illustrative sample feature.",
      },
      {
        title: "Accessible state gallery",
        description:
          "Review focus, hover, disabled, and error states for common controls. Illustrative sample feature.",
      },
    ],
    challenges: [
      {
        title: "Showing motion without hurting accessibility",
        description:
          "Animations need reduced-motion alternatives and should never be required to understand an interface.",
      },
    ],
    links: {
      github: null,
      live: null,
      repoNote: "Sample study — repository link not supplied",
      liveNote: "Sample study — live link not supplied",
    },
    sanitizedNotice:
      "Sample frontend study. Experiments, features, and technology list are illustrative placeholders pending owner review.",
    featured: false,
    order: 5,
    status: "published",
    publishedAt: new Date("2025-12-06T10:00:00.000Z"),
    isSample: true,
    needsReview: true,
    seo: sampleSeo(
      "LimeGrid UI Experiments — Sample Frontend Study",
      "Sample frontend interaction study placeholder pending owner review.",
    ),
    createdAt,
  },
];
