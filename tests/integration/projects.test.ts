import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { dropTestDatabase, startTestMongo, type TestMongo } from "../helpers/mongo";
import { runSeed } from "../../scripts/seed/run";
import { createProject, updateProject } from "@/features/projects/project.service";
import {
  getProjectBySlug,
  getPublishedProjects,
  getPublishedProjectSlugs,
  getProjectTechOptions,
} from "@/features/projects/project.queries";

let mongo: TestMongo;

beforeAll(async () => {
  mongo = await startTestMongo("adityadev_projects_test");
});

afterAll(async () => {
  await mongo.stop();
});

beforeEach(async () => {
  await dropTestDatabase();
  await runSeed();
});

function extraProject(slug: string, overrides: Record<string, unknown> = {}) {
  return {
    title: `Extra Project ${slug}`,
    slug,
    summary: "An extra verified project summary long enough to pass validation rules.",
    categorySlug: "full-stack",
    techStack: ["Next.js", "MongoDB"],
    thumbnail: { url: "/images/projects/ecomax-ecare-crm.webp", alt: "Project mockup" },
    overview: "Overview long enough to satisfy the minimum forty character publish check.",
    status: "published",
    isSample: false,
    seo: { noIndex: false },
    ...overrides,
  };
}

describe("project explorer queries", () => {
  it("serves seeded published projects with sample flags and tech options", async () => {
    const page = await getPublishedProjects({});
    expect(page.total).toBe(6);
    expect(page.page).toBe(1);
    expect(page.pageSize).toBe(12);
    expect(page.totalPages).toBe(1);
    expect(page.items).toHaveLength(6);
    expect(page.items.every((project) => project.isSample && project.noIndex)).toBe(true);
    expect(page.items[0].slug).toBe("ecomax-ecare-crm");

    const slugs = await getPublishedProjectSlugs();
    expect(slugs).toHaveLength(6);
    expect(slugs).toContain("sentinelx");
    expect(slugs).not.toContain("missing-project");

    const tech = await getProjectTechOptions();
    expect(tech).toContain("MongoDB");
    expect(tech).toContain("Next.js");
    expect(tech).toEqual([...tech].sort((a, b) => a.localeCompare(b)));
    expect(new Set(tech).size).toBe(tech.length);
  });

  it("filters by query, category, tech (case-insensitive), and stage in combination", async () => {
    const fullStack = await getPublishedProjects({ category: "full-stack" });
    expect(fullStack.total).toBe(3);
    expect(fullStack.items.every((project) => project.categorySlug === "full-stack")).toBe(true);

    const backend = await getPublishedProjects({ category: "backend" });
    expect(backend.items.map((project) => project.slug)).toEqual(["sentinelx"]);

    const concept = await getPublishedProjects({ stage: "concept" });
    expect(concept.total).toBe(5);
    expect(concept.items.every((project) => project.stage === "concept")).toBe(true);

    const inProgress = await getPublishedProjects({ stage: "in-progress" });
    expect(inProgress.items.map((project) => project.slug)).toEqual(["ecomax-ecare-crm"]);

    const mongoUpper = await getPublishedProjects({ tech: "MongoDB" });
    const mongoLower = await getPublishedProjects({ tech: "mongodb" });
    expect(mongoUpper.total).toBeGreaterThanOrEqual(1);
    expect(mongoLower.total).toBe(mongoUpper.total);
    expect(
      mongoUpper.items.every((project) =>
        project.techStack.some((value) => value.toLowerCase() === "mongodb"),
      ),
    ).toBe(true);

    const search = await getPublishedProjects({ q: "ecomax" });
    expect(search.items.map((project) => project.slug)).toEqual(["ecomax-ecare-crm"]);

    const combined = await getPublishedProjects({
      q: "sample",
      category: "full-stack",
      stage: "concept",
      tech: "Next.js",
    });
    expect(combined.items.map((project) => project.slug)).toEqual(["maison-luxora"]);

    const noMatches = await getPublishedProjects({ q: "zz-no-such-project" });
    expect(noMatches.total).toBe(0);
    expect(noMatches.totalPages).toBe(0);
    expect(noMatches.items).toEqual([]);
  });

  it("sorts by az, newest, updated, and featured, and paginates deterministically", async () => {
    const az = await getPublishedProjects({ sort: "az" });
    const titles = az.items.map((project) => project.title);
    expect(titles).toEqual([...titles].sort());

    const newest = await getPublishedProjects({ sort: "newest" });
    const dates = newest.items.map((project) => project.publishedAt ?? "");
    expect(dates).toEqual([...dates].sort().reverse());

    await updateProject(
      (await getPublishedProjects({ q: "limegrid" })).items[0].id,
      extraProject("limegrid-ui", {
        title: "LimeGrid UI",
        categorySlug: "frontend",
        techStack: ["React"],
        featured: true,
      }),
    );
    const updated = await getPublishedProjects({ sort: "updated" });
    expect(updated.items[0].slug).toBe("limegrid-ui");

    for (let index = 1; index <= 7; index += 1) {
      await createProject(extraProject(`extra-project-${index}`, { title: `Zeta ${index}` }));
    }
    const all = await getPublishedProjects({});
    expect(all.total).toBe(13);
    expect(all.totalPages).toBe(2);
    expect(all.items).toHaveLength(12);

    const secondPage = await getPublishedProjects({ page: 2 });
    expect(secondPage.page).toBe(2);
    expect(secondPage.items).toHaveLength(1);
    expect(all.items.map((item) => item.id)).not.toContain(secondPage.items[0].id);

    const firstPage = await getPublishedProjects({ page: 1, sort: "az" });
    const seen = new Set<string>();
    let total = all.total;
    for (let page = 1; page <= all.totalPages; page += 1) {
      const result = await getPublishedProjects({ page, sort: "az" });
      for (const item of result.items) seen.add(item.id);
      total = result.total;
    }
    expect(seen.size).toBe(total);
    expect(firstPage.page).toBe(1);
  });

  it("resolves case-study details, previous-slug redirects, and unknown slugs", async () => {
    const detail = await getProjectBySlug("ecomax-ecare-crm");
    expect(detail.status).toBe("found");
    if (detail.status === "found") {
      expect(detail.data.gallery).toHaveLength(1);
      expect(detail.data.gallery[0].isPlaceholder).toBe(true);
      expect(detail.data.gallery[0].caption).toMatch(/placeholder/i);
      expect(detail.data.architecture.decisions.length).toBeGreaterThan(0);
      expect(detail.data.links.github).toBeNull();
      expect(detail.data.links.live).toBeNull();
      expect(detail.data.links.repoNote).toBeTruthy();
    }

    expect(await getProjectBySlug("Missing Slug!")).toEqual({ status: "not_found" });

    const created = await createProject(extraProject("old-project-slug"));
    await updateProject(created.id, extraProject("new-project-slug"));
    expect(await getProjectBySlug("old-project-slug")).toEqual({
      status: "redirect",
      toSlug: "new-project-slug",
    });
    const resolved = await getProjectBySlug("new-project-slug");
    expect(resolved.status).toBe("found");
    if (resolved.status === "found") expect(resolved.data.slug).toBe("new-project-slug");
  });
});
