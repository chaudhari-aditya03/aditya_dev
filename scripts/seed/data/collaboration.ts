/**
 * Sample collaboration opportunities (illustrative concepts, no real clients
 * or commitments). Inbound requests are never seeded.
 */

const SEED_TIME = new Date("2025-12-01T09:00:00.000Z");

export const SEED_OPPORTUNITIES: Record<string, unknown>[] = [
  {
    seedKey: "opportunity:student-project-collaboration",
    title: "Student Project Collaboration",
    slug: "student-project-collaboration",
    summary:
      "A sample invitation to collaborate on a learning-focused student project, from scoping a small idea to reviewing each other's work.",
    description: `## About this sample opportunity

This is a placeholder collaboration idea for owner review. It describes the kind of student project collaboration the site could invite, without claiming any current team, client, or commitment.

## What a collaboration could look like

- Choose a small, finishable problem and agree on a simple scope.
- Split interface and backend work based on interest.
- Review each other's pull requests and keep a short decision log.
- Publish a clean walkthrough of what was built and learned.

## How to start a conversation

Use the collaboration form to share your idea, current skills, and how much time you can realistically contribute. Thoughtful requests are easier to answer than one-line messages.`,
    categorySlug: "student-project",
    progress: "open",
    skillsNeeded: ["React", "Node.js", "Git"],
    links: [],
    status: "published",
    publishedAt: new Date("2025-12-16T09:00:00.000Z"),
    order: 0,
    isSample: true,
    needsReview: true,
    createdAt: SEED_TIME,
  },
  {
    seedKey: "opportunity:open-source-learning-notes",
    title: "Open Source Learning Notes",
    slug: "open-source-learning-notes",
    summary:
      "A sample idea for a small open-source documentation effort: shared notes, examples, and beginner-friendly fixes for a learning resource.",
    description: `## About this sample opportunity

This is a placeholder collaboration idea for owner review. It illustrates a lightweight open-source documentation effort rather than a real repository or organisation.

## What a collaboration could look like

- Identify a narrow documentation gap in a public learning resource.
- Draft clear examples with accessible wording.
- Review changes together and submit a focused pull request.
- Keep a short log of what was learned during the process.

## How to start a conversation

Share the resource you would like to improve and one concrete gap you noticed. Small, well-described contributions are the easiest to collaborate on.`,
    categorySlug: "open-source",
    progress: "open",
    skillsNeeded: ["Technical Writing", "Git", "Markdown"],
    links: [],
    status: "published",
    publishedAt: new Date("2025-12-12T09:00:00.000Z"),
    order: 1,
    isSample: true,
    needsReview: true,
    createdAt: SEED_TIME,
  },
  {
    seedKey: "opportunity:technical-discussion-architecture-review",
    title: "Technical Discussion: Architecture Review",
    slug: "technical-discussion-architecture-review",
    summary:
      "A sample invitation for a peer discussion about architecture trade-offs, data modelling, and testing strategy for a small web application.",
    description: `## About this sample opportunity

This is a placeholder collaboration idea for owner review. It describes a discussion format, not a scheduled event or an active engagement.

## What a collaboration could look like

- Bring a small architecture question or diagram.
- Walk through requirements, constraints, and current trade-offs.
- Compare two or three options and write down the reasoning.
- Agree on a small experiment that would validate the decision.

## How to start a conversation

Use the collaboration form to outline the problem and what you have already tried. A focused question leads to a more useful conversation than a broad request for advice.`,
    categorySlug: "technical-discussion",
    progress: "in-progress",
    skillsNeeded: ["System Design", "MongoDB", "API Design"],
    links: [],
    status: "published",
    publishedAt: new Date("2025-12-08T09:00:00.000Z"),
    order: 2,
    isSample: true,
    needsReview: true,
    createdAt: SEED_TIME,
  },
];
