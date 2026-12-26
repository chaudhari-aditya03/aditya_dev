import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { dropTestDatabase, startTestMongo, type TestMongo } from "../helpers/mongo";
import { runSeed } from "../../scripts/seed/run";
import {
  createLearningResource,
  updateLearningResource,
} from "@/features/learning/learning.service";
import { createArticle, updateArticle } from "@/features/articles/article.service";
import {
  getLearningResourceBySlug,
  getPublishedLearningResources,
  getPublishedLearningSlugs,
  getLearningRoadmaps,
} from "@/features/learning/learning.queries";
import {
  getArticleBySlug,
  getPublishedArticles,
  getPublishedArticleSlugs,
  getPublishedArticleTags,
} from "@/features/articles/article.queries";
import { normalizeExplorerFilters } from "@/features/learning/learning-url";
import { normalizeJournalFilters } from "@/features/articles/article-url";
import { learningFilterSchema } from "@/features/learning/learning.schema";
import { articleFilterSchema } from "@/features/articles/article.schema";

let mongo: TestMongo;

beforeAll(async () => {
  mongo = await startTestMongo("adityadev_content_test");
});

afterAll(async () => {
  await mongo.stop();
});

beforeEach(async () => {
  await dropTestDatabase();
  await runSeed();
});

describe("learning hub queries", () => {
  it("lists seeded resources with sample flags, roadmaps, and slugs", async () => {
    const page = await getPublishedLearningResources({});
    expect(page.total).toBe(9);
    expect(page.items.every((item) => item.isSample && item.noIndex)).toBe(true);

    const roadmaps = await getLearningRoadmaps();
    expect(roadmaps).toHaveLength(2);
    expect(roadmaps.every((item) => item.kind === "roadmap")).toBe(true);

    const slugs = await getPublishedLearningSlugs();
    expect(slugs).toHaveLength(9);
    expect(slugs).toContain("java-backend-foundations-roadmap");
  });

  it("filters by kind, difficulty, category, and search", async () => {
    const byKind = await getPublishedLearningResources({ kind: "roadmap" });
    expect(byKind.total).toBe(2);

    const beginner = await getPublishedLearningResources({ difficulty: "beginner" });
    expect(beginner.items.every((item) => item.difficulty === "beginner")).toBe(true);
    expect(beginner.total).toBeGreaterThanOrEqual(3);

    const java = await getPublishedLearningResources({ category: "java" });
    expect(java.items.map((item) => item.slug)).toContain("java-backend-foundations-roadmap");

    const search = await getPublishedLearningResources({ q: "docker" });
    expect(search.items.map((item) => item.slug)).toEqual(["docker-for-node-projects"]);

    const combined = await getPublishedLearningResources({
      kind: "tutorial",
      difficulty: "beginner",
    });
    expect(
      combined.items.every((item) => item.kind === "tutorial" && item.difficulty === "beginner"),
    ).toBe(true);
  });

  it("resolves details, roadmap steps, previous-slug redirects, and unknown slugs", async () => {
    const detail = await getLearningResourceBySlug("java-backend-foundations-roadmap");
    expect(detail.status).toBe("found");
    if (detail.status === "found") {
      expect(detail.data.kind).toBe("roadmap");
      expect(detail.data.roadmapSteps.length).toBeGreaterThan(0);
      expect(detail.data.estimatedReadMinutes).toBeGreaterThan(0);
    }
    expect(await getLearningResourceBySlug("Missing Slug!")).toEqual({ status: "not_found" });

    const created = await createLearningResource({
      title: "Extra Resource",
      slug: "old-resource-slug",
      kind: "note",
      categorySlug: "java",
      difficulty: "beginner",
      summary: "An extra learning resource summary that passes validation minimums easily.",
      content:
        "Content that is comfortably long enough to satisfy the publish validation check used by the learning service layer here.",
      tags: [],
      status: "published",
      isSample: false,
      seo: { noIndex: false },
    });
    await updateLearningResource(created.id, {
      title: "Extra Resource",
      slug: "new-resource-slug",
      kind: "note",
      categorySlug: "java",
      difficulty: "beginner",
      summary: "An extra learning resource summary that passes validation minimums easily.",
      content:
        "Content that is comfortably long enough to satisfy the publish validation check used by the learning service layer here.",
      tags: [],
      status: "published",
      isSample: false,
      seo: { noIndex: false },
    });
    expect(await getLearningResourceBySlug("old-resource-slug")).toEqual({
      status: "redirect",
      toSlug: "new-resource-slug",
    });
  });

  it("normalizes unknown categories back to all", () => {
    const parsed = learningFilterSchema.parse({ category: "not-a-category" });
    expect(normalizeExplorerFilters(parsed, { categories: ["java"] }).category).toBe("all");
    const known = learningFilterSchema.parse({ category: "java" });
    expect(normalizeExplorerFilters(known, { categories: ["java"] }).category).toBe("java");
  });
});

describe("journal queries", () => {
  it("lists seeded articles with tags, slugs, and reading metadata", async () => {
    const page = await getPublishedArticles({});
    expect(page.total).toBe(3);
    expect(page.items.every((item) => item.isSample && item.noIndex)).toBe(true);
    expect(page.items.every((item) => item.readingTimeMinutes > 0)).toBe(true);

    const tags = await getPublishedArticleTags();
    expect(tags).toContain("api");
    expect(tags).toContain("git");
    expect(tags).toEqual([...tags].sort((a, b) => a.localeCompare(b)));

    const slugs = await getPublishedArticleSlugs();
    expect(slugs).toHaveLength(3);
    expect(slugs).toContain("designing-clear-rest-api-contracts");
  });

  it("filters by category, tag, and search, and resolves redirects", async () => {
    const byCategory = await getPublishedArticles({ category: "technical-articles" });
    expect(byCategory.items.map((item) => item.slug)).toEqual([
      "designing-clear-rest-api-contracts",
    ]);

    const byTag = await getPublishedArticles({ tag: "git" });
    expect(byTag.items.map((item) => item.slug)).toEqual([
      "practical-git-workflow-for-small-teams",
    ]);

    const search = await getPublishedArticles({ q: "lab notebook" });
    expect(search.items.map((item) => item.slug)).toEqual([
      "learning-in-public-with-a-lab-notebook",
    ]);

    const detail = await getArticleBySlug("designing-clear-rest-api-contracts");
    expect(detail.status).toBe("found");
    if (detail.status === "found") {
      expect(detail.data.content).toContain("##");
      expect(detail.data.coverImage?.isPlaceholder).toBe(true);
    }
    expect(await getArticleBySlug("no-such-article")).toEqual({ status: "not_found" });

    const created = await createArticle({
      title: "Extra Article",
      slug: "old-article-slug",
      excerpt: "An extra article excerpt that comfortably passes the validation minimum.",
      categorySlug: "technical-articles",
      content:
        "Article content that is comfortably long enough to satisfy the publish validation check used by the article service layer here, with a few extra sentences so the two-hundred character publishing threshold is cleared without any doubt at all whatsoever.",
      tags: ["extra"],
      status: "published",
      isSample: false,
      seo: { noIndex: false },
    });
    await updateArticle(created.id, {
      title: "Extra Article",
      slug: "new-article-slug",
      excerpt: "An extra article excerpt that comfortably passes the validation minimum.",
      categorySlug: "technical-articles",
      content:
        "Article content that is comfortably long enough to satisfy the publish validation check used by the article service layer here, with a few extra sentences so the two-hundred character publishing threshold is cleared without any doubt at all whatsoever.",
      tags: ["extra"],
      status: "published",
      isSample: false,
      seo: { noIndex: false },
    });
    expect(await getArticleBySlug("old-article-slug")).toEqual({
      status: "redirect",
      toSlug: "new-article-slug",
    });
  });

  it("normalizes unknown journal categories and tags", async () => {
    const parsed = articleFilterSchema.parse({ category: "nope", tag: "nah" });
    const normalized = normalizeJournalFilters(parsed, {
      categories: ["technical-articles"],
      tags: ["api"],
    });
    expect(normalized.category).toBe("all");
    expect(normalized.tag).toBe("all");

    const tags = await getPublishedArticleTags();
    const known = articleFilterSchema.parse({ tag: "api" });
    expect(normalizeJournalFilters(known, { categories: [], tags }).tag).toBe("api");
  });
});
