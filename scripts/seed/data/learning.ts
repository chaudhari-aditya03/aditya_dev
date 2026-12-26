/**
 * Sample Learning Hub resources covering all nine seeded learning categories,
 * including roadmap resources. Copy is generic and educational; external
 * references point to official documentation.
 */
import { countWords, readingTimeMinutes } from "../../../src/lib/markdown";

const SEED_TIME = new Date("2025-12-01T09:00:00.000Z");

interface RoadmapStepSeed {
  title: string;
  description: string;
  resourceSlugs?: string[];
}

interface LearningSeedSpec {
  slug: string;
  title: string;
  kind: "roadmap" | "tutorial" | "note" | "resource" | "tool" | "project-idea" | "interview";
  categorySlug: string;
  difficulty: "beginner" | "intermediate" | "advanced";
  summary: string;
  tags: string[];
  content: string;
  roadmapSteps?: RoadmapStepSeed[];
  externalReferences: Array<{ title: string; url: string }>;
  featured: boolean;
  publishedAt: Date;
}

function buildResource(spec: LearningSeedSpec): Record<string, unknown> {
  const roadmapSteps = spec.roadmapSteps ?? [];
  const stepText = roadmapSteps.map((step) => `${step.title}\n${step.description}`).join("\n");
  const combined = [spec.content, stepText].filter(Boolean).join("\n\n");
  const wordCount = countWords(combined);
  return {
    seedKey: `learning:${spec.slug}`,
    title: spec.title,
    slug: spec.slug,
    previousSlugs: [],
    kind: spec.kind,
    categorySlug: spec.categorySlug,
    difficulty: spec.difficulty,
    summary: spec.summary,
    content: spec.content,
    roadmapSteps,
    externalReferences: spec.externalReferences,
    tags: spec.tags,
    estimatedReadMinutes: readingTimeMinutes(wordCount),
    wordCount,
    featured: spec.featured,
    status: "published",
    publishedAt: spec.publishedAt,
    isSample: true,
    needsReview: true,
    seo: {
      title: spec.title,
      description: spec.summary,
      ogImageUrl: "/images/og/placeholder-og.webp",
      noIndex: true,
    },
    createdAt: SEED_TIME,
  };
}

const RESOURCES: LearningSeedSpec[] = [
  {
    slug: "java-backend-foundations-roadmap",
    title: "Java Backend Foundations Roadmap",
    kind: "roadmap",
    categorySlug: "java",
    difficulty: "beginner",
    summary:
      "A study roadmap for core Java and backend fundamentals: language basics, collections, concurrency, persistence, and building a small HTTP service.",
    tags: ["java", "backend", "roadmap"],
    content: `## How to use this roadmap

Move through the stages in order, but do not wait until a stage feels perfect before writing code. Each stage pairs a small reading goal with a build goal so the concepts have somewhere to live.

> Sample learning resource — a suggested study order for owner review, not a claim that every topic has been completed.

The roadmap deliberately favours fundamentals over framework trivia. Once objects, collections, exceptions, and build tooling feel comfortable, web frameworks become much easier to learn.`,
    roadmapSteps: [
      {
        title: "Language fundamentals",
        description:
          "Classes, interfaces, records, exceptions, and the standard library. Build small console programs to practise each idea.",
      },
      {
        title: "Collections and generics",
        description:
          "Lists, maps, sets, and iteration patterns. Practise choosing the right collection for a task and explaining the trade-off.",
      },
      {
        title: "Build tools and testing",
        description:
          "Set up a project with Maven or Gradle and write focused unit tests for pure logic before adding framework code.",
      },
      {
        title: "Persistence basics",
        description:
          "Learn SQL schema design and connect Java code to a relational database with an ORM. Understand what the ORM generates.",
      },
      {
        title: "HTTP services with Spring Boot",
        description:
          "Expose a small REST API with validation, error handling, and integration tests.",
        resourceSlugs: ["spring-boot-rest-api-checklist"],
      },
    ],
    externalReferences: [
      { title: "Oracle Java Documentation", url: "https://docs.oracle.com/en/java/" },
      { title: "Spring Guides", url: "https://spring.io/guides" },
    ],
    featured: true,
    publishedAt: new Date("2025-12-16T09:00:00.000Z"),
  },
  {
    slug: "spring-boot-rest-api-checklist",
    title: "A Spring Boot REST API Checklist",
    kind: "tutorial",
    categorySlug: "spring-boot",
    difficulty: "intermediate",
    summary:
      "A practical checklist for structuring a Spring Boot REST API: layered packages, request validation, consistent errors, and integration tests.",
    tags: ["spring-boot", "java", "api"],
    content: `## Overview

This checklist is a starting point for building a Spring Boot REST API that stays readable as it grows. It does not prescribe every pattern, but it covers the decisions that are hardest to change later.

> Sample tutorial — illustrative guidance for owner review.

## Suggested structure

Keep web concerns, business logic, and data access in separate packages. Controllers should translate HTTP requests into a single service call and map the result back to a response. Services own validation beyond field format, authorization checks, and transactions.

Repositories should expose focused query methods rather than leaking query construction into controllers. When a query becomes complex, move it into a clearly named repository method or a small dedicated query class.

## Request and response models

Use dedicated request records for input rather than binding directly to database entities. Apply Jakarta Bean Validation annotations for required fields, lengths, and formats. Keep response records explicit as well so internal fields cannot be serialized accidentally.

## Consistent error handling

Centralize exception handling with \`@RestControllerAdvice\`. Map validation failures to field-level messages, not-found errors to 404, and conflicts to 409. Return a single error envelope so clients can handle every failure the same way.

Do not return stack traces or raw exception messages to clients. Log the detailed cause on the server with a correlation identifier and return a safe message.

## Test the behaviour that matters

For each endpoint, test the successful path, validation failures, missing resources, and unauthorized access. Slice tests can cover controller mappings quickly, while a smaller number of full integration tests verify that the database wiring works.

Prefer testing observable HTTP behaviour over private methods. When you refactor internals, the contract tests should remain stable.

## Configuration and secrets

Keep credentials and environment-specific settings in environment variables or an ignored local file. Provide safe defaults only for values that are truly optional. Validate configuration at startup so a missing secret fails immediately rather than on the first request.

## Before deploying

Check that actuator or health endpoints are not exposing sensitive details publicly, that database migrations run deliberately, and that logs do not contain tokens or personal data.`,
    externalReferences: [
      {
        title: "Spring Boot Reference Documentation",
        url: "https://docs.spring.io/spring-boot/index.html",
      },
      { title: "Spring Guides", url: "https://spring.io/guides" },
    ],
    featured: true,
    publishedAt: new Date("2025-12-13T09:00:00.000Z"),
  },
  {
    slug: "mern-stack-project-roadmap",
    title: "MERN Stack Project Roadmap",
    kind: "roadmap",
    categorySlug: "mern-stack",
    difficulty: "beginner",
    summary:
      "A project-driven path through MongoDB, Express, React, and Node.js: data modelling, API design, frontend state, and deployment basics.",
    tags: ["mern", "mongodb", "react", "roadmap"],
    content: `## Build a real slice first

The fastest way through the MERN stack is to pick one small application and build it end to end. A simple notes or task tracker with authentication covers every layer without becoming overwhelming.

> Sample learning resource — an illustrative study sequence for owner review.

Each step below adds one layer to the same project. Keep the scope small and finish a working vertical slice before adding polish.`,
    roadmapSteps: [
      {
        title: "Model the data in MongoDB",
        description:
          "Design collections and indexes for the core entities. Practise embedding versus referencing and write a few queries by hand.",
      },
      {
        title: "Build the Express API",
        description:
          "Create CRUD endpoints with validation, error handling, and pagination. Test them directly before writing any interface code.",
      },
      {
        title: "Add authentication",
        description:
          "Implement sign-up, login, password hashing, and server-side sessions or short-lived tokens with clear expiry rules.",
      },
      {
        title: "Build the React interface",
        description:
          "Render lists and forms, handle loading and error states, and keep server data separate from local interface state.",
      },
      {
        title: "Connect and deploy",
        description:
          "Point the client at the API, configure environment variables, and deploy both parts with a health check and basic logging.",
      },
    ],
    externalReferences: [
      { title: "MongoDB Documentation", url: "https://www.mongodb.com/docs/" },
      { title: "React Learn", url: "https://react.dev/learn" },
      { title: "Express Guide", url: "https://expressjs.com/en/guide/routing.html" },
      { title: "Node.js Learn", url: "https://nodejs.org/en/learn" },
    ],
    featured: true,
    publishedAt: new Date("2025-12-11T09:00:00.000Z"),
  },
  {
    slug: "nextjs-app-router-study-notes",
    title: "Next.js App Router Study Notes",
    kind: "note",
    categorySlug: "nextjs",
    difficulty: "intermediate",
    summary:
      "Working notes on the Next.js App Router: server and client component boundaries, data fetching, caching, route handlers, and metadata.",
    tags: ["nextjs", "react", "notes"],
    content: `## Server components by default

In the App Router, components are server components unless marked with the \`"use client"\` directive. Server components can read data directly and keep sensitive logic off the client bundle. Add the client directive only at the smallest boundary that needs state, effects, or browser APIs.

> Sample study notes — general framework notes for owner review.

## Colocate data fetching with the route

Each route segment can fetch the data it needs. Keep database access inside server-only modules so a client import fails loudly at build time rather than leaking server code. Map database documents to plain data transfer objects before passing them to components.

## Caching and revalidation

Decide per read whether it should be cached and which cache tag identifies it. When content changes through an admin action, invalidate the specific tags and paths that depend on it. Tag-based invalidation is easier to reason about than guessing every URL.

## Route handlers and middleware

Use route handlers for public HTTP endpoints such as form submissions, file uploads, and media serving. Validate input strictly, rate limit sensitive endpoints, and return consistent JSON errors. Middleware or the proxy layer is suitable for cheap checks such as redirecting requests without a session cookie, but real authorization must run close to the data.

## Metadata and not-found states

Export metadata from page files for titles, descriptions, and canonical URLs. Sample or draft content should be excluded from indexing. Provide a clear not-found boundary and error boundary for each dynamic segment so missing slugs fail gracefully.

## A few habits worth keeping

- Keep third-party scripts out of critical rendering paths.
- Prefer server-side redirects over client-side guards for access control.
- Put shared validation schemas in one module used by both forms and server actions.
- Read framework release notes before depending on an API for caching or middleware, because conventions evolve quickly.`,
    externalReferences: [{ title: "Next.js Documentation", url: "https://nextjs.org/docs" }],
    featured: false,
    publishedAt: new Date("2025-12-08T09:00:00.000Z"),
  },
  {
    slug: "react-native-first-app-resources",
    title: "React Native First App Resources",
    kind: "resource",
    categorySlug: "react-native",
    difficulty: "beginner",
    summary:
      "A short curated list of official React Native starting points: environment setup, core components, navigation, and debugging basics.",
    tags: ["react-native", "mobile", "resources"],
    content: `## Start with the official setup

The React Native documentation changes often enough that the best starting point is always the current official guide. Set up one platform first, confirm a minimal screen renders, and only then add navigation or state libraries.

> Sample resource list — links point to official documentation and should be re-checked before launch.

## Core ideas to practise

Start with the building blocks: views, text, images, lists, and text input. Practise layout with flexbox and safe area insets early, because mobile screens vary in size and notch shape. Add touch feedback and accessible labels as you go rather than at the end.

## Navigation and data

Choose a navigation library based on the official guidance and keep screen files small. For data fetching, handle loading, empty, and error states explicitly. Cache sensibly and avoid blocking the first render on optional requests.

## Device features and storage

Request permissions only when a feature is actually used, and explain why the permission is needed. Store small preferences locally and keep sensitive values in secure storage rather than plain storage.

## Debugging habits

Learn to read native build logs as well as JavaScript logs. Test on both a simulator and a physical device before trusting a feature, and check how the app behaves when the network is slow or unavailable.`,
    externalReferences: [
      { title: "React Native Docs", url: "https://reactnative.dev/docs/getting-started" },
      {
        title: "React Native Environment Setup",
        url: "https://reactnative.dev/docs/set-up-your-environment",
      },
    ],
    featured: false,
    publishedAt: new Date("2025-12-06T09:00:00.000Z"),
  },
  {
    slug: "git-github-daily-workflow",
    title: "Git and GitHub Daily Workflow",
    kind: "tutorial",
    categorySlug: "git-github",
    difficulty: "beginner",
    summary:
      "A simple day-to-day Git workflow: branching, small commits, pull requests, code review, and recovering from common mistakes.",
    tags: ["git", "github", "workflow"],
    content: `## The daily loop

Most days follow the same loop: update your local main branch, create a focused branch, make small commits, open a pull request, respond to review, and merge. The smoother this loop becomes, the less time is spent untangling history.

> Sample tutorial — general workflow guidance for owner review.

## Branches and commits

Create a branch for each coherent change. Commit often while working, then tidy up before review if the history is noisy. Each commit message should describe the intent: what changed and why, in the imperative mood.

Use \`git diff --staged\` before every commit. It is the simplest way to catch debug statements, unrelated formatting, or accidental files. A well-maintained ignore file keeps generated output and local secrets out of the repository.

## Pull requests and review

Open a pull request early if the change is large and you want direction. Describe what changed, how to test it, and any known limits. Keep unrelated refactors in separate pull requests so reviewers can focus.

When you receive comments, reply to each one. If you disagree, explain the reasoning and suggest a next step. Once changes are pushed, re-request review.

## Undoing mistakes safely

Learn three recovery commands and what each one is for:

- \`git restore <file>\` discards uncommitted changes in a file.
- \`git revert <commit>\` creates a new commit that undoes an earlier commit on shared history.
- \`git reset --soft HEAD~1\` moves the last local commit back to the staging area without losing the work.

Avoid rewriting commits that others have already pulled. If a force-push is unavoidable on a personal branch, tell collaborators first.

## Staying in sync

Pull main regularly and resolve conflicts in small pieces. Rebase personal branches before requesting review so the diff contains only your change. Run the project checks after any conflict resolution to confirm behaviour still matches.`,
    externalReferences: [
      { title: "Pro Git Book", url: "https://git-scm.com/book/en/v2" },
      { title: "GitHub Docs", url: "https://docs.github.com/en" },
    ],
    featured: false,
    publishedAt: new Date("2025-12-04T09:00:00.000Z"),
  },
  {
    slug: "docker-for-node-projects",
    title: "Docker Basics for Node.js Projects",
    kind: "tutorial",
    categorySlug: "docker-devops",
    difficulty: "intermediate",
    summary:
      "A beginner-friendly walkthrough of containerizing a Node.js app: a small image, layer caching, environment variables, and a local database compose file.",
    tags: ["docker", "nodejs", "devops"],
    content: `## Why containerize

A container packages an application with its runtime so the same image runs on a laptop, in CI, and on a server. For a Node.js project, the goal is a small, reproducible image that starts quickly and stores no secrets inside it.

> Sample tutorial — general container guidance for owner review.

## Start with a minimal image

Use an official Node.js image and pin a major version so builds are repeatable. Copy the package manifest first and install dependencies before copying application code. That ordering lets Docker reuse the dependency layer when only source files change.

Run the application as a non-root user inside the image. Only include production dependencies in the final stage of a multi-stage build, and add a \`.dockerignore\` file for \`node_modules\`, build output, and local environment files.

## Configuration at runtime

Pass configuration such as a database URL through environment variables at run time rather than baking it into the image. Validate required variables at startup so a misconfigured container exits with a clear message instead of failing on the first request.

Do not copy \`.env\` files into the image. Keep secrets in the hosting or orchestration layer.

## Compose for local development

A short compose file can run the application alongside its database. Use a named volume so data survives container restarts, and add a health check for the database so the app can wait for it to become ready.

For local development, mount the source directory and run the dev server so changes reload. Use the production image only to verify the final build.

## Health checks and logs

Expose a lightweight health endpoint that checks the app can reach its database. Write application logs to stdout so the container runtime can collect them. Avoid logging secrets or full request bodies that may contain personal data.`,
    externalReferences: [
      { title: "Docker Get Started", url: "https://docs.docker.com/get-started/" },
      { title: "Docker Compose", url: "https://docs.docker.com/compose/" },
    ],
    featured: false,
    publishedAt: new Date("2025-12-02T09:00:00.000Z"),
  },
  {
    slug: "system-design-interview-foundations",
    title: "System Design Interview Foundations",
    kind: "interview",
    categorySlug: "system-design",
    difficulty: "intermediate",
    summary:
      "A structured way to approach system design interviews: clarify requirements, estimate load, sketch components, discuss trade-offs, and identify bottlenecks.",
    tags: ["system-design", "interview", "architecture"],
    content: `## Structure beats memorization

System design interviews are conversations about trade-offs, not tests of memorized diagrams. A calm structure keeps the discussion productive even when the prompt is open-ended.

> Sample interview preparation notes for owner review.

## A five-step approach

1. **Clarify requirements.** Ask about the core use cases, expected scale, read-to-write ratio, latency expectations, and what can be sacrificed. Write down the assumptions so both sides agree on them.
2. **Estimate roughly.** Do quick order-of-magnitude math for traffic, storage, and bandwidth. The goal is to notice whether a single server is enough or whether data must be partitioned.
3. **Sketch the high-level design.** Start with clients, an API layer, services, and storage. Draw arrows and name the responsibility of each box before diving into details.
4. **Go deeper on one or two components.** Choose the part that is most critical or risky and discuss schema, indexing, caching, or consistency there.
5. **Discuss trade-offs and failure modes.** Explain what breaks first under load, how the system degrades, and what monitoring would reveal a problem.

## Building blocks to know

Be ready to explain, at a high level, load balancing, caching, replication, sharding, queues, and rate limiting. For each one, know what problem it solves and what complexity it adds. Saying "we can cache this read-heavy lookup, accepting brief staleness" is more useful than naming a product.

## Database reasoning

Ask whether the data needs relational constraints, flexible documents, or fast key-value access. Discuss indexes for the queries you actually expect. For write-heavy or large datasets, explain how data could be partitioned and what that means for queries.

## Common traps

- Designing for millions of users before confirming the real scale.
- Listing technologies without explaining why they belong.
- Ignoring failure: what happens when a cache, queue, or database node is unavailable?
- Forgetting operational concerns such as deployments, backups, and monitoring.

Practise explaining a small system out loud in ten minutes. Clear communication and explicit trade-offs matter more than covering every possible component.`,
    externalReferences: [
      { title: "System Design Primer", url: "https://github.com/donnemartin/system-design-primer" },
      {
        title: "AWS Well-Architected Framework",
        url: "https://aws.amazon.com/architecture/well-architected/",
      },
    ],
    featured: false,
    publishedAt: new Date("2025-11-29T09:00:00.000Z"),
  },
  {
    slug: "ai-assisted-development-workflow",
    title: "An AI-Assisted Development Workflow",
    kind: "note",
    categorySlug: "ai-development",
    difficulty: "beginner",
    summary:
      "Practical habits for using AI coding assistants responsibly: framing tasks, supplying context, reviewing output, testing changes, and protecting secrets.",
    tags: ["ai", "workflow", "productivity"],
    content: `## Treat suggestions as drafts

AI coding assistants are useful for exploration, boilerplate, and a second opinion. They are not a source of truth. The developer remains responsible for every line that is committed, which means suggestions should be reviewed with the same care as code from any other source.

> Sample study notes — general guidance for owner review.

## Describe the task clearly

A good request includes the goal, constraints, and relevant context. Mention the framework versions, the files that matter, and what should not change. Smaller, focused requests are easier to verify than asking for a whole feature in one paragraph.

## Supply context deliberately

Share only the files and snippets needed for the task. Avoid pasting secrets, customer data, or proprietary code into tools that are not approved for that material. When in doubt, check the organisation policy first.

## Verify with tests and reading

Run the project checks after applying a suggestion. Then read the diff. Look for hidden behaviour changes, unnecessary dependencies, weakened validation, or error handling that silently swallows failures. If the change touches security, authentication, or data access, review it with extra care.

## Use it to learn, not to skip understanding

Asking an assistant to explain a concept or compare two approaches can speed up learning. Asking it to write code you do not understand creates a maintenance problem later. When a suggestion is unfamiliar, ask for the reasoning and verify it against official documentation.

## Keep a short record

When an AI-assisted change is non-trivial, note in the pull request what was generated and how it was checked. This helps reviewers focus and keeps the team's standards explicit.`,
    externalReferences: [
      { title: "GitHub Copilot Documentation", url: "https://docs.github.com/en/copilot" },
    ],
    featured: false,
    publishedAt: new Date("2025-11-26T09:00:00.000Z"),
  },
];

export const SEED_LEARNING_RESOURCES: Record<string, unknown>[] = RESOURCES.map(buildResource);
