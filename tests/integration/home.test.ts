import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import mongoose from "mongoose";
import { dropTestDatabase, startTestMongo, type TestMongo } from "../helpers/mongo";
import { runSeed } from "../../scripts/seed/run";
import { getHomeData, getNowBuilding } from "@/features/settings/home.service";
import { getFeaturedProjects, getShowcaseProjects } from "@/features/projects/project.queries";
import { createProject } from "@/features/projects/project.service";
import { createActivity } from "@/features/activities/activity.service";
import { searchPublicContent } from "@/features/search/search.service";
import { GET as searchGET } from "@/app/api/search/route";
import { RateLimitModel } from "@/models/rate-limit";
import { RATE_LIMITS } from "@/config/limits";

let mongo: TestMongo;

beforeAll(async () => {
  mongo = await startTestMongo("adityadev_home_test");
});

afterAll(async () => {
  await mongo.stop();
});

beforeEach(async () => {
  await dropTestDatabase();
  await runSeed();
});

function verifiedProject(slug: string, stage = "in-progress", extra: Record<string, unknown> = {}) {
  return {
    title: `Verified ${slug}`,
    slug,
    summary: "A verified project summary long enough to pass validation rules.",
    categorySlug: "full-stack",
    techStack: ["Next.js", "MongoDB"],
    thumbnail: { url: "/images/projects/ecomax-ecare-crm.webp", alt: "Verified project image" },
    overview: "Overview long enough to satisfy the minimum forty character publish check.",
    stage,
    status: "published",
    isSample: false,
    needsReview: false,
    seo: { noIndex: false },
    ...extra,
  };
}

describe("home data extensions", () => {
  it("exposes the complete homepage aggregate with requested limits", async () => {
    const home = await getHomeData({
      featuredProjectLimit: 2,
      showcaseProjectLimit: 5,
      articleLimit: 2,
      activityLimit: 4,
      learningLimit: 6,
      experimentLimit: 2,
      opportunityLimit: 2,
    });

    expect(home.featuredProjects).toHaveLength(2);
    expect(home.showcaseProjects).toHaveLength(5);
    expect(home.showcaseProjects[0]?.featured).toBe(true);
    expect(home.latestArticles).toHaveLength(2);
    expect(home.activities).toHaveLength(4);
    expect(home.learningResources).toHaveLength(6);
    expect(home.roadmaps.length).toBeGreaterThanOrEqual(1);
    expect(home.experiments).toHaveLength(2);
    expect(home.opportunities).toHaveLength(2);
    expect(home.featuredExperiments.length).toBeGreaterThanOrEqual(1);
    expect(home.skills).toHaveLength(18);
    expect(home.experience).toHaveLength(1);
    expect(home.education).toHaveLength(1);
    expect(home.categories.projects.length).toBeGreaterThan(0);
    expect(home.categories.learning.length).toBeGreaterThan(0);
    expect(home.categories.experiments.length).toBeGreaterThan(0);
    expect(home.categories.skills.length).toBeGreaterThan(0);
    expect(home.categories.collaboration.length).toBeGreaterThan(0);
    expect(home.categories.articles.length).toBeGreaterThan(0);
    expect(home.categories.activities.length).toBeGreaterThan(0);
    expect(home.nowBuilding).toBeNull();
  });

  it("keeps default getHomeData limits compatible", async () => {
    const home = await getHomeData();
    expect(home.featuredProjects).toHaveLength(3);
    expect(home.latestArticles).toHaveLength(3);
    expect(home.showcaseProjects).toHaveLength(6);
    expect(home.activities).toHaveLength(5);
  });

  it("queries showcase and featured projects from published data only", async () => {
    const showcase = await getShowcaseProjects(6);
    expect(showcase).toHaveLength(6);
    expect(showcase.filter((project) => project.featured)).toHaveLength(3);
    expect((await getFeaturedProjects(3)).every((project) => project.featured)).toBe(true);
  });
});

describe("NOW BUILDING verified-only signal", () => {
  it("stays hidden when only sample or needsReview records exist", async () => {
    expect(await getNowBuilding()).toBeNull();
  });

  it("prefers a verified in-progress/maintained project over activity", async () => {
    await createActivity({
      title: "Verified activity",
      description: "A real manual update.",
      categorySlug: "project",
      occurredAt: "2026-02-02T00:00:00.000Z",
      status: "published",
      isSample: false,
      needsReview: false,
    });
    await createProject(verifiedProject("verified-build"));

    const now = await getNowBuilding();
    expect(now).toMatchObject({
      kind: "project",
      title: "Verified verified-build",
      slug: "verified-build",
      href: "/projects/verified-build",
      stage: "in-progress",
    });
  });

  it("ignores verified projects that are not in an active stage", async () => {
    await createProject(verifiedProject("verified-complete", "completed"));
    expect(await getNowBuilding()).toBeNull();
  });

  it("falls back to the latest verified published activity without a project", async () => {
    await createActivity({
      title: "Sample activity ignored",
      occurredAt: "2026-04-02T00:00:00.000Z",
      categorySlug: "project",
      status: "published",
      isSample: true,
      needsReview: false,
    });
    await createActivity({
      title: "Needs review ignored",
      occurredAt: "2026-04-03T00:00:00.000Z",
      categorySlug: "project",
      status: "published",
      isSample: false,
      needsReview: true,
    });
    await createActivity({
      title: "Verified activity",
      description: "A verified public update.",
      categorySlug: "article",
      occurredAt: "2026-03-04T00:00:00.000Z",
      status: "published",
      isSample: false,
      needsReview: false,
    });

    const now = await getNowBuilding();
    expect(now).toMatchObject({
      kind: "activity",
      title: "Verified activity",
      href: null,
      occurredAt: "2026-03-04T00:00:00.000Z",
    });
  });
});

describe("search service and route", () => {
  it("returns published public content across collections with sample labels", async () => {
    const results = await searchPublicContent("ecomax");
    expect(results.length).toBeGreaterThanOrEqual(1);
    expect(results[0]).toMatchObject({
      kind: "project",
      title: "Ecomax E-Care CRM",
      href: "/projects/ecomax-ecare-crm",
      isSample: true,
    });

    const learning = await searchPublicContent("roadmap");
    expect(learning.some((result) => result.kind === "learning")).toBe(true);

    const missing = await searchPublicContent("nothing-matches-this-zz");
    expect(missing).toEqual([]);
  });

  it("validates input, returns JSON results, sets no-store, and rate limits", async () => {
    const invalid = await searchGET(new Request("http://localhost:3000/api/search?q="));
    expect(invalid.status).toBe(400);
    expect(invalid.headers.get("cache-control")).toBe("no-store");
    expect(invalid.headers.get("x-content-type-options")).toBe("nosniff");
    expect(await invalid.json()).toMatchObject({ ok: false });

    const long = await searchGET(
      new Request(`http://localhost:3000/api/search?q=${"x".repeat(81)}`),
    );
    expect(long.status).toBe(400);

    const ok = await searchGET(
      new Request("http://localhost:3000/api/search?q=ecomax", {
        headers: { "user-agent": "vitest-search" },
      }),
    );
    expect(ok.status).toBe(200);
    expect(ok.headers.get("cache-control")).toBe("no-store");
    const body = await ok.json();
    expect(body.ok).toBe(true);
    expect(body.query).toBe("ecomax");
    expect(body.results[0].title).toBe("Ecomax E-Care CRM");

    // The first request above already consumed one bucket entry.
    expect(await RateLimitModel.countDocuments()).toBe(1);
    for (let i = 1; i < RATE_LIMITS.searchIp.limit; i += 1) {
      const response = await searchGET(new Request("http://localhost:3000/api/search?q=ecomax"));
      expect(response.status).toBe(200);
    }
    const limited = await searchGET(new Request("http://localhost:3000/api/search?q=ecomax"));
    expect(limited.status).toBe(429);
    expect(limited.headers.get("cache-control")).toBe("no-store");
    expect(Number(limited.headers.get("retry-after"))).toBeGreaterThan(0);
    expect(await limited.json()).toMatchObject({ ok: false });
    expect(mongoose.connection.readyState).toBe(1);
  });
});
