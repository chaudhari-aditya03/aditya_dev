/**
 * Sample journal articles (educational and generic — no fabricated personal
 * stories, metrics, or credentials). Reading metrics are computed with the same
 * helpers used by the article service.
 */
import { countWords, readingTimeMinutes } from "../../../src/lib/markdown";

const SEED_TIME = new Date("2025-12-01T09:00:00.000Z");

interface ArticleSeedSpec {
  slug: string;
  title: string;
  categorySlug: string;
  tags: string[];
  excerpt: string;
  content: string;
  featured: boolean;
  publishedAt: Date;
}

const SAMPLE_COVER = {
  url: "/images/og/placeholder-og.webp",
  alt: "ADITYA.DEV placeholder article cover image",
  isPlaceholder: true,
  width: 1200,
  height: 630,
};

function buildArticle(spec: ArticleSeedSpec): Record<string, unknown> {
  const wordCount = countWords(spec.content);
  return {
    seedKey: `article:${spec.slug}`,
    title: spec.title,
    slug: spec.slug,
    previousSlugs: [],
    excerpt: spec.excerpt,
    categorySlug: spec.categorySlug,
    tags: spec.tags,
    coverImage: SAMPLE_COVER,
    content: spec.content,
    readingTimeMinutes: readingTimeMinutes(wordCount),
    wordCount,
    featured: spec.featured,
    status: "published",
    publishedAt: spec.publishedAt,
    isSample: true,
    needsReview: true,
    seo: {
      title: spec.title,
      description: spec.excerpt,
      ogImageUrl: SAMPLE_COVER.url,
      noIndex: true,
    },
    createdAt: SEED_TIME,
  };
}

const ARTICLES: ArticleSeedSpec[] = [
  {
    slug: "designing-clear-rest-api-contracts",
    title: "Designing Clear REST API Contracts",
    categorySlug: "technical-articles",
    tags: ["api", "rest", "backend"],
    excerpt:
      "A practical checklist for shaping REST endpoints that are predictable to consume: resources, status codes, validation errors, and versioning.",
    featured: true,
    publishedAt: new Date("2025-12-18T09:00:00.000Z"),
    content: `## Why contracts matter

An API contract is the shared agreement between the server that stores data and every client that reads or writes it. When the contract is vague, front-end developers guess at field names, mobile clients handle errors differently from the web app, and bugs hide in the gaps between assumptions.

A clear contract does not require a heavy specification process. It requires a small set of consistent decisions applied everywhere.

> Sample article — general educational content for owner review. It does not describe a specific employer or client system.

## Start with resources, not verbs

REST endpoints read most naturally when they are built around nouns. Instead of \`/getAllProjects\` or \`/createProject\`, prefer a resource path such as \`/api/projects\` and let the HTTP method express the action.

| Method | Path | Intent |
| --- | --- | --- |
| GET | /api/projects | List projects |
| POST | /api/projects | Create a project |
| GET | /api/projects/:id | Read one project |
| PATCH | /api/projects/:id | Update selected fields |
| DELETE | /api/projects/:id | Remove a project |

If an operation does not fit a simple resource change, such as publishing a draft, model it as a sub-resource or an explicit action route and document it in the same style as the rest of the API.

## Use status codes consistently

Status codes are part of the interface. Pick an interpretation and keep it stable:

- **200 OK** and **201 Created** for successful reads and writes. Return the created or updated representation so clients do not need a second request.
- **204 No Content** when a successful delete has nothing useful to return.
- **400 Bad Request** for malformed input, with field-level details.
- **401 Unauthorized** when authentication is missing or invalid, and **403 Forbidden** when the caller is known but not allowed.
- **404 Not Found** when the resource does not exist or must not be revealed.
- **409 Conflict** for duplicate unique values such as a taken slug.
- **429 Too Many Requests** when a rate limit is exceeded, with a retry hint.

Avoid returning 200 with an error flag inside the body for routine failures. Clients and monitoring tools already understand HTTP status codes.

## Make errors predictable

Every error response should share one envelope so clients can handle failures in one place. A simple shape works well:

\`\`\`json
{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "The request could not be processed.",
    "fields": {
      "email": "Enter a valid email address."
    }
  }
}
\`\`\`

Keep the human message safe to display. Never leak stack traces, database driver errors, or internal identifiers. Field errors should be specific enough for a form to highlight the exact input that needs attention.

## Validate at the boundary

Treat every request body, query parameter, and route parameter as untrusted. Parse it once at the edge of the handler with a strict schema that rejects unknown keys. From that point inward, the handler can rely on a typed, validated value.

Validation at the boundary gives three benefits at once: clearer handler code, consistent error responses, and protection against accidentally passing request data straight into a database query.

## Think about pagination from day one

Lists grow. Even if a collection starts with six items, design list endpoints to accept page and page-size parameters and return them alongside a total count. A predictable envelope such as items, total, page, pageSize, and totalPages lets the interface render pagination controls without special cases.

Clamp page sizes on the server. A client asking for ten thousand records should receive the maximum allowed page rather than a stalled database query.

## Document with examples

The fastest way to make a contract usable is a small set of real request and response examples next to each endpoint. Document the fields that are optional, the fields that are never returned publicly, and the conditions under which an item appears in a list.

When the contract changes, update the examples in the same change. A stale example is worse than no example because it teaches the wrong expectation.

## A short review checklist

Before shipping a new endpoint, check the following:

1. Is the path a noun, and does the method match the intent?
2. Are success and failure status codes consistent with the rest of the API?
3. Does every error use the shared envelope with safe messages?
4. Is input parsed with a strict schema before it reaches the data layer?
5. Are list endpoints paginated and clamped?
6. Are public responses free of internal fields and secrets?
7. Do examples show a real request and a realistic response?

These habits take a little discipline up front and save hours of back-and-forth later.`,
  },
  {
    slug: "practical-git-workflow-for-small-teams",
    title: "A Practical Git Workflow for Small Teams",
    categorySlug: "lessons-learned",
    tags: ["git", "workflow", "collaboration"],
    excerpt:
      "A lightweight branching and review workflow for small teams: small pull requests, clear commit messages, and habits that keep main deployable.",
    featured: false,
    publishedAt: new Date("2025-12-14T09:00:00.000Z"),
    content: `## Keep the main branch deployable

The most useful property of a repository is that its main branch is always in a state that could be shipped. Small teams do not need a complicated branching model to achieve this. They need a few consistent habits and the discipline to keep changes small.

> Sample article — general educational content for owner review.

## Short-lived branches

Create a branch for one coherent change: a feature slice, a bug fix, or a focused refactor. Keep the branch short-lived, ideally measured in hours or a couple of days rather than weeks. The longer a branch lives, the more it drifts from main and the harder review becomes.

Name branches so the purpose is obvious at a glance. A pattern such as \`feat/project-filters\`, \`fix/session-expiry\`, or \`docs/deployment-guide\` is enough. The name is a label, not a specification — the pull request carries the details.

## Commit in logical steps

A commit should represent one idea that builds and makes sense on its own. If a change needs the word "and" more than once to describe, it probably wants to be split.

Write commit messages with a short imperative subject and, when useful, a body that explains why. Compare these two:

- \`fix stuff\`
- \`fix: prevent session reuse after logout\`

The second message tells a future reader what changed and where to look. The body can add context about the root cause and any trade-offs. It is also fine to squash messy work-in-progress commits before merging; the history should tell a useful story rather than record every false start.

## Rebase or merge?

Small teams often spend too much energy debating rebase versus merge. Pick one default and document it. A common approach is to keep feature branches up to date with main by rebasing before review, then merge the pull request with a merge commit so the overall change remains easy to revert.

Whatever you choose, avoid rewriting shared history. Rebasing a branch that only you work on is safe. Force-pushing over commits that teammates have already pulled creates friction that is never worth it.

## Make pull requests easy to review

A pull request is a conversation about a change. Help the reviewer by including:

1. **What changed and why** — a short summary and the problem it solves.
2. **How to verify** — the commands to run and the paths to click.
3. **Screenshots or recordings** for visible interface changes.
4. **Known gaps** — anything deliberately deferred or still uncertain.

Keep pull requests small enough to review in one sitting. A good rule of thumb: if the description needs a table of contents, split the work.

## Resolve conflicts calmly

Merge conflicts are not failures. They are Git asking which version of a line should win. When a conflict appears, take a moment to understand both sides before choosing. If the intent is unclear, ask the author of the other change — it is faster than guessing.

After resolving a conflict, run the checks again. A conflict can be resolved cleanly in the diff and still break behaviour when both changes interact.

## Protect the important steps

Automation makes the workflow reliable. Configure the repository so the main branch requires a passing check and at least one review before merging. The exact checks depend on the project, but a sensible baseline is type checking, linting, unit tests, and a production build.

For solo projects, the same discipline still helps. Even without a second reviewer, reading your own pull request before merging catches mistakes and leaves a useful record of intent.

## Small habits that add up

- Pull from main before starting new work.
- Review your own diff first and remove debug leftovers.
- Keep formatting changes in separate commits from behaviour changes.
- Write down follow-up tasks instead of expanding scope mid-review.
- Delete branches after merging so the list stays meaningful.

A workflow is healthy when it feels boring. When every change follows the same predictable path from branch to review to main, the team spends its attention on the product instead of on process.`,
  },
  {
    slug: "learning-in-public-with-a-lab-notebook",
    title: "Learning in Public with a Lab Notebook",
    categorySlug: "development-journey",
    tags: ["learning", "writing", "habits"],
    excerpt:
      "How a lightweight lab notebook turns everyday study into reusable notes: capture questions, record small experiments, and publish short honest write-ups.",
    featured: false,
    publishedAt: new Date("2025-12-10T09:00:00.000Z"),
    content: `## Why write while learning

It is tempting to wait until a topic feels fully mastered before writing anything about it. That instinct is understandable, but it delays the moment when writing would be most useful. Writing while learning forces vague understanding into the open, where it can be corrected.

A lab notebook is a simple version of this habit: a running record of questions, small experiments, and concise summaries.

> Sample article — general educational content for owner review.

## Capture the question before the answer

Most study sessions begin with a question, even if it is not phrased clearly. Record it as soon as it appears:

- How does a session expire after inactivity?
- When should a route be cached, and when should it be invalidated?
- What is the difference between a merge and a rebase when a branch is shared?

A written question gives the session a target. It also makes it easier to notice later that the question has shifted — which is often where the real learning is.

## Run small experiments

Reading an answer is useful; testing it makes it yours. Keep experiments deliberately small. Change one thing, observe the result, and write down what happened. A minimal experiment might be a single script, a tiny component, or a command run against a local database.

Record three things for each experiment:

1. What you expected.
2. What actually happened.
3. What you would try next.

The gap between expectation and result is the most valuable part of the note. It shows exactly which mental model needs adjusting.

## Summarize in your own words

Once an experiment produces a clearer picture, write a short explanation as if you were handing it to a teammate. Avoid copying documentation verbatim. Paraphrasing reveals gaps immediately: if a sentence is hard to write without looking at the source, the concept probably needs one more pass.

Keep summaries short. A few paragraphs and a code snippet are enough. The goal is not a textbook chapter; it is a reliable note you can return to later.

## Publish selectively and honestly

Not every note needs to be public. Some experiments are dead ends, and some notes are too rough to help anyone else. Publishing is most valuable when the write-up is:

- **Useful on its own** — it explains the context before diving into details.
- **Honest about scope** — it says what was tested and what was not.
- **Dated** — software changes, and readers deserve to know when a note was written.
- **Corrected over time** — an update note is better than leaving a misleading post unchanged.

Marking early content as a draft or sample is a reasonable way to build a publishing habit without pretending every note is finished wisdom.

## Keep a simple index

A notebook becomes more valuable as it grows, but only if you can find things again. Keep a plain index grouped by topic or question. When a note answers an older question, link the two. Over time the index starts to look like a map of what you have learned and where the gaps are.

## Start small

A lab notebook does not need special software or a perfect template. A folder of Markdown files with a simple structure is enough:

\`\`\`text
lab-notes/
  questions/
  experiments/
  summaries/
\`\`\`

Choose one question this week, run one small experiment, and write one short summary. Repeat. The notes accumulate faster than expected, and each one makes the next study session easier to start.`,
  },
];

export const SEED_ARTICLES: Record<string, unknown>[] = ARTICLES.map(buildArticle);
