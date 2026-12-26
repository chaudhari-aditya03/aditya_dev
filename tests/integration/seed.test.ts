import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import mongoose from "mongoose";
import { dropTestDatabase, startTestMongo, type TestMongo } from "../helpers/mongo";
import {
  assertSeedAllowed,
  parseSeedArgs,
  parseSeedGroups,
  runSeed,
  SEED_GROUPS,
} from "@/../scripts/seed/run";
import { ALL_MODELS, MODEL_REGISTRY } from "@/models";
import { AdminAuditLogModel } from "@/models/admin-audit-log";
import { AdminSessionModel } from "@/models/admin-session";
import { AdminUserModel } from "@/models/admin-user";
import { CategoryModel } from "@/models/category";
import { CollaborationOpportunityModel } from "@/models/collaboration-opportunity";
import { CollaborationRequestModel } from "@/models/collaboration-request";
import { ContactMessageModel } from "@/models/contact-message";
import { ProfileModel } from "@/models/profile";
import { ProjectModel } from "@/models/project";
import { SiteSettingsModel } from "@/models/site-settings";

let mongo: TestMongo;

beforeAll(async () => {
  mongo = await startTestMongo("adityadev_seed_test");
});

afterAll(async () => {
  await mongo.stop();
});

beforeEach(async () => {
  await dropTestDatabase();
});

describe("seed guards and arguments", () => {
  it("refuses production unless explicitly opted in", () => {
    expect(() => assertSeedAllowed({ NODE_ENV: "production" })).toThrow(/ALLOW_PRODUCTION_SEED/);
    expect(() =>
      assertSeedAllowed({ NODE_ENV: "production", ALLOW_PRODUCTION_SEED: "false" }),
    ).toThrow(/Refusing to seed/);
    expect(() =>
      assertSeedAllowed({ NODE_ENV: "production", ALLOW_PRODUCTION_SEED: "true" }),
    ).not.toThrow();
    expect(() => assertSeedAllowed({ NODE_ENV: "development" })).not.toThrow();
    expect(() => assertSeedAllowed({})).not.toThrow();
  });

  it("parses --only arguments and validates group names", () => {
    expect(parseSeedArgs([])).toEqual({});
    expect(parseSeedArgs(["--only=categories,projects"])).toEqual({
      only: ["categories,projects"],
    });
    expect(parseSeedArgs(["--only=learning", "--only=articles"])).toEqual({
      only: ["learning", "articles"],
    });
    expect(parseSeedArgs(["--", "--only=projects"])).toEqual({ only: ["projects"] });
    expect(() => parseSeedArgs(["--all"])).toThrow(/Unknown seed argument/);
    expect(() => parseSeedArgs(["--only="])).toThrow(/--only requires/);
    expect(parseSeedGroups(undefined)).toEqual([...SEED_GROUPS]);
    expect(parseSeedGroups(["projects,categories"])).toEqual(["categories", "projects"]);
    expect(() => parseSeedGroups(["nope"])).toThrow(/Unknown seed group/);
  });
});

describe("seed idempotency and ownership", () => {
  it("inserts all seed content on first run and seeds no private/admin records", async () => {
    const summary = await runSeed();

    expect(summary.inserted).toBe(96);
    expect(summary.skipped).toBe(0);
    expect(summary.collections.categories).toEqual({ inserted: 43, skipped: 0 });
    expect(summary.collections.projects).toEqual({ inserted: 6, skipped: 0 });
    expect(summary.collections.articles).toEqual({ inserted: 3, skipped: 0 });
    expect(summary.collections.learningresources).toEqual({ inserted: 9, skipped: 0 });
    expect(summary.collections.experiments).toEqual({ inserted: 3, skipped: 0 });
    expect(summary.collections.collaborationopportunities).toEqual({ inserted: 3, skipped: 0 });
    expect(summary.latestProjectLinked).toBe(true);

    // No admin/private collections are seeded.
    expect(await AdminUserModel.countDocuments()).toBe(0);
    expect(await AdminSessionModel.countDocuments()).toBe(0);
    expect(await AdminAuditLogModel.countDocuments()).toBe(0);
    expect(await CollaborationRequestModel.countDocuments()).toBe(0);
    expect(await ContactMessageModel.countDocuments()).toBe(0);
    expect(await MODEL_REGISTRY.MediaAsset.countDocuments()).toBe(0);

    // Categories cover all seven taxonomy kinds and learning covers all nine categories.
    const categoryKinds = await CategoryModel.distinct("kind");
    expect(new Set(categoryKinds)).toEqual(
      new Set([
        "project",
        "article",
        "learning",
        "skill",
        "experiment",
        "activity",
        "collaboration",
      ]),
    );
    const learningCategories = await MODEL_REGISTRY.LearningResource.distinct("categorySlug", {
      status: "published",
    });
    expect(learningCategories.sort()).toEqual(
      [
        "ai-development",
        "docker-devops",
        "git-github",
        "java",
        "mern-stack",
        "nextjs",
        "react-native",
        "spring-boot",
        "system-design",
      ].sort(),
    );
    const roadmaps = await MODEL_REGISTRY.LearningResource.countDocuments({ kind: "roadmap" });
    expect(roadmaps).toBeGreaterThanOrEqual(2);

    // Every illustrative project is a published, noindex sample pending review.
    const projects = await ProjectModel.find({}).lean();
    expect(projects).toHaveLength(6);
    for (const project of projects) {
      expect(project.isSample).toBe(true);
      expect(project.needsReview).toBe(true);
      expect(project.status).toBe("published");
      expect(project.seo.noIndex).toBe(true);
      expect(project.thumbnail?.isPlaceholder).toBe(true);
      expect(project.links.github).toBeNull();
      expect(project.links.live).toBeNull();
      expect(project.sanitizedNotice).toBeTruthy();
    }

    // Profile, settings, social links, stats follow the honesty policy.
    const profile = await ProfileModel.findOne({ key: "main" }).lean();
    expect(profile?.needsReview).toBe(true);
    expect(profile?.publicEmail).toBeNull();
    expect(profile?.resume.url).toBeNull();
    const settings = await SiteSettingsModel.findOne({ key: "main" }).lean();
    expect(settings?.stats.every((stat) => stat.isPlaceholder && stat.value === null)).toBe(true);
    const ecomax = await ProjectModel.findOne({ seedKey: "project:ecomax-ecare-crm" }).lean();
    expect(settings?.liveStatus.latestProjectId?.toString()).toBe(ecomax?._id.toString());
    const socialLinks = await MODEL_REGISTRY.SocialLink.find({}).lean();
    expect(socialLinks).toHaveLength(2);
    expect(
      socialLinks.every((link) => link.url === null && link.visible === false && link.needsReview),
    ).toBe(true);

    // All indexes were created before seeding.
    const projectIndexes = await mongoose.connection.db!.collection("projects").indexes();
    expect(projectIndexes.length).toBeGreaterThanOrEqual(8);
    const categoryIndexes = await mongoose.connection.db!.collection("categories").indexes();
    expect(
      categoryIndexes.some((index) => index.unique && index.key.slug === 1 && index.key.kind === 1),
    ).toBe(true);

    // Public domain queries see the sample content.
    expect(await MODEL_REGISTRY.Activity.countDocuments({ status: "published" })).toBe(5);
    expect(await CollaborationOpportunityModel.countDocuments({ status: "published" })).toBe(3);
    expect(await ALL_MODELS.length).toBe(20);
  });

  it("never overwrites owner edits, restores deleted seed items, and reports zero inserts on rerun", async () => {
    await runSeed();

    // Simulate owner edits.
    await ProjectModel.updateOne(
      { seedKey: "project:ecomax-ecare-crm" },
      { $set: { title: "Owner Edited Title", isSample: false } },
    );
    await ProfileModel.updateOne({ key: "main" }, { $set: { shortBio: "Owner approved bio." } });
    await CategoryModel.updateOne(
      { seedKey: "category:project:full-stack" },
      { $set: { name: "Owner Renamed Category", slug: "owner-renamed" } },
    );
    await SiteSettingsModel.updateOne({ key: "main" }, { $set: { tagline: "Owner tagline." } });
    // Owner deletes one seeded activity.
    await MODEL_REGISTRY.Activity.deleteOne({ seedKey: "activity:sample-site-foundation" });

    const second = await runSeed();
    expect(second.inserted).toBe(1);
    expect(second.skipped).toBe(95);
    expect(second.collections.activities).toEqual({ inserted: 1, skipped: 4 });
    expect(second.latestProjectLinked).toBe(false);

    const project = await ProjectModel.findOne({ seedKey: "project:ecomax-ecare-crm" }).lean();
    expect(project?.title).toBe("Owner Edited Title");
    expect(project?.isSample).toBe(false);
    const profile = await ProfileModel.findOne({ key: "main" }).lean();
    expect(profile?.shortBio).toBe("Owner approved bio.");
    const category = await CategoryModel.findOne({ seedKey: "category:project:full-stack" }).lean();
    expect(category?.name).toBe("Owner Renamed Category");
    expect(category?.slug).toBe("owner-renamed");
    // The original slug is not re-created because the seedKey still exists.
    expect(await CategoryModel.countDocuments({ kind: "project", slug: "full-stack" })).toBe(0);
    const settings = await SiteSettingsModel.findOne({ key: "main" }).lean();
    expect(settings?.tagline).toBe("Owner tagline.");
    // Deleted seed item is restored.
    expect(
      await MODEL_REGISTRY.Activity.countDocuments({ seedKey: "activity:sample-site-foundation" }),
    ).toBe(1);

    const third = await runSeed();
    expect(third.inserted).toBe(0);
    expect(third.skipped).toBe(96);
  });

  it("supports targeted groups with --only", async () => {
    const partial = await runSeed({ only: ["categories"] });
    expect(partial.inserted).toBe(43);
    expect(partial.skipped).toBe(0);
    expect(Object.keys(partial.collections)).toEqual(["categories"]);
    expect(await ProjectModel.countDocuments()).toBe(0);
    expect(await ProfileModel.countDocuments()).toBe(0);

    const settingsAndProjects = await runSeed({ only: ["settings", "projects"] });
    expect(settingsAndProjects.collections.projects).toEqual({ inserted: 6, skipped: 0 });
    expect(settingsAndProjects.collections.sitesettings).toEqual({ inserted: 1, skipped: 0 });
    // No latest-project link until settings exists too? Both groups ran, so it links.
    expect(settingsAndProjects.latestProjectLinked).toBe(true);

    const full = await runSeed();
    expect(full.inserted).toBe(96 - 43 - 7);
    expect(full.skipped).toBe(43 + 7);
  });

  it("never overwrites an owner-selected latestProjectId", async () => {
    await runSeed();
    const other = await ProjectModel.findOne({ seedKey: "project:limegrid-ui" }).lean();
    await SiteSettingsModel.updateOne(
      { key: "main" },
      { $set: { "liveStatus.latestProjectId": other!._id } },
    );
    const summary = await runSeed({ only: ["projects", "settings"] });
    expect(summary.latestProjectLinked).toBe(false);
    const settings = await SiteSettingsModel.findOne({ key: "main" }).lean();
    expect(settings?.liveStatus.latestProjectId?.toString()).toBe(other!._id.toString());
  });
});
