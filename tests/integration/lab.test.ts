import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { dropTestDatabase, startTestMongo, type TestMongo } from "../helpers/mongo";
import { runSeed } from "../../scripts/seed/run";
import { createExperiment, updateExperiment } from "@/features/experiments/experiment.service";
import {
  getExperimentBySlug,
  getPublishedExperiments,
  getPublishedExperimentSlugs,
} from "@/features/experiments/experiment.queries";
import { getPublicSkills } from "@/features/skills/skill.queries";

let mongo: TestMongo;

beforeAll(async () => {
  mongo = await startTestMongo("adityadev_lab_test");
});

afterAll(async () => {
  await mongo.stop();
});

beforeEach(async () => {
  await dropTestDatabase();
  await runSeed();
});

function experimentInput(slug: string, overrides: Record<string, unknown> = {}) {
  return {
    title: "Extra Experiment",
    slug,
    summary: "An extra experiment summary that comfortably passes validation minimums.",
    categorySlug: "utility",
    tags: ["lab"],
    techStack: ["React"],
    thumbnail: { url: "/images/experiments/easing-lab.webp", alt: "Experiment mockup" },
    description: "A deliberately long experiment description used to verify publish rules here.",
    demoKey: null,
    externalDemoUrl: null,
    repoUrl: null,
    featured: false,
    order: 9,
    status: "published",
    isSample: false,
    seo: { noIndex: false },
    ...overrides,
  };
}

describe("lab queries", () => {
  it("lists seeded published experiments with sample flags and demo keys", async () => {
    const page = await getPublishedExperiments({});
    expect(page.total).toBe(3);
    expect(page.items.every((item) => item.isSample && item.noIndex)).toBe(true);
    expect(page.items.map((item) => item.slug)).toEqual([
      "easing-lab",
      "contrast-check",
      "grid-composer",
    ]);
    expect(page.items.map((item) => item.demoKey)).toEqual([
      "easing-lab",
      "contrast-check",
      "grid-composer",
    ]);

    const slugs = await getPublishedExperimentSlugs();
    expect(slugs).toHaveLength(3);
    expect(slugs).toContain("contrast-check");
  });

  it("filters experiments by category and resolves details with aliases", async () => {
    const animation = await getPublishedExperiments({ category: "animation" });
    expect(animation.items.map((item) => item.slug)).toEqual(["easing-lab"]);

    const detail = await getExperimentBySlug("easing-lab");
    expect(detail.status).toBe("found");
    if (detail.status === "found") {
      expect(detail.data.demoKey).toBe("easing-lab");
      expect(detail.data.description).toContain("Easing Lab");
      expect(detail.data.thumbnail?.isPlaceholder).toBe(true);
    }

    expect(await getExperimentBySlug("no-such-experiment")).toEqual({ status: "not_found" });

    const created = await createExperiment(experimentInput("old-experiment-slug"));
    await updateExperiment(created.id, experimentInput("new-experiment-slug"));
    expect(await getExperimentBySlug("old-experiment-slug")).toEqual({
      status: "redirect",
      toSlug: "new-experiment-slug",
    });
  });

  it("serves visible skills grouped for the stack explorer", async () => {
    const skills = await getPublicSkills();
    expect(skills.length).toBeGreaterThanOrEqual(10);
    expect(skills.every((skill) => skill.categorySlug.length > 0)).toBe(true);
    const categories = new Set(skills.map((skill) => skill.categorySlug));
    expect(categories.has("frontend")).toBe(true);
    expect(categories.has("backend")).toBe(true);
    // Display order: categorySlug, then order, then name.
    const frontend = skills.filter((skill) => skill.categorySlug === "frontend");
    const orders = frontend.map((skill) => skill.order);
    expect(orders).toEqual([...orders].sort((a, b) => a - b));
  });
});
