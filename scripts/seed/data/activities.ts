/**
 * Sample activity timeline entries (`source: "seed"`, `isSample: true`).
 * They point at seeded sample content by internal path only and do not claim
 * external events, posts, or achievements.
 */

const SEED_TIME = new Date("2025-12-01T09:00:00.000Z");

export const SEED_ACTIVITIES: Record<string, unknown>[] = [
  {
    seedKey: "activity:sample-project-showcase",
    title: "Added sample project case studies to the portfolio",
    description:
      "Sample timeline entry — six placeholder case studies are ready for owner review and replacement with verified details.",
    categorySlug: "project",
    occurredAt: new Date("2025-12-20T10:00:00.000Z"),
    link: { label: "View projects", href: "/projects" },
    status: "published",
    publishedAt: new Date("2025-12-20T10:05:00.000Z"),
    isSample: true,
    needsReview: true,
    source: "seed",
    sourceRef: null,
    createdAt: SEED_TIME,
  },
  {
    seedKey: "activity:sample-lab-experiments",
    title: "Published placeholder Lab experiments",
    description:
      "Sample timeline entry — interactive demo placeholders for easing, contrast, and grid layout are ready for review.",
    categorySlug: "experiment",
    occurredAt: new Date("2025-12-17T10:00:00.000Z"),
    link: { label: "Open the Lab", href: "/lab" },
    status: "published",
    publishedAt: new Date("2025-12-17T10:05:00.000Z"),
    isSample: true,
    needsReview: true,
    source: "seed",
    sourceRef: null,
    createdAt: SEED_TIME,
  },
  {
    seedKey: "activity:sample-journal-notes",
    title: "Drafted sample journal notes",
    description:
      "Sample timeline entry — educational example articles on API contracts, Git workflows, and learning in public are ready for review.",
    categorySlug: "article",
    occurredAt: new Date("2025-12-12T10:00:00.000Z"),
    link: { label: "Read the journal", href: "/journal" },
    status: "published",
    publishedAt: new Date("2025-12-12T10:05:00.000Z"),
    isSample: true,
    needsReview: true,
    source: "seed",
    sourceRef: null,
    createdAt: SEED_TIME,
  },
  {
    seedKey: "activity:sample-learning-hub",
    title: "Organized the sample Learning Hub",
    description:
      "Sample timeline entry — starter roadmaps and study notes across nine learning areas are queued for owner review.",
    categorySlug: "learning",
    occurredAt: new Date("2025-12-08T10:00:00.000Z"),
    link: { label: "Explore learning", href: "/learning" },
    status: "published",
    publishedAt: new Date("2025-12-08T10:05:00.000Z"),
    isSample: true,
    needsReview: true,
    source: "seed",
    sourceRef: null,
    createdAt: SEED_TIME,
  },
  {
    seedKey: "activity:sample-site-foundation",
    title: "Prepared the site foundation",
    description:
      "Sample timeline entry — design tokens, content models, and editorial workflows were set up for the new site.",
    categorySlug: "milestone",
    occurredAt: new Date("2025-12-01T09:00:00.000Z"),
    link: null,
    status: "published",
    publishedAt: new Date("2025-12-01T09:05:00.000Z"),
    isSample: true,
    needsReview: true,
    source: "seed",
    sourceRef: null,
    createdAt: SEED_TIME,
  },
];
