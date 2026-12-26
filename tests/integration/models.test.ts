import { afterAll, beforeAll, describe, expect, it } from "vitest";
import mongoose from "mongoose";
import sharp from "sharp";
import { dropTestDatabase, startTestMongo, type TestMongo } from "../helpers/mongo";
import { ALL_MODELS, MODEL_REGISTRY } from "@/models";
import { runSeed } from "../../scripts/seed/run";
import { createAdminAccount, loginAdmin } from "@/features/auth/service";
import { createContactMessage } from "@/features/contact/contact.service";
import { createCollaborationRequest } from "@/features/collaboration/collaboration.service";
import { createMediaAsset } from "@/features/media/media.service";
import { checkRateLimit } from "@/lib/rate-limit";
import { AdminUserModel } from "@/models/admin-user";
import { AdminSessionModel } from "@/models/admin-session";
import { AdminAuditLogModel } from "@/models/admin-audit-log";
import { CategoryModel } from "@/models/category";
import { ProjectModel } from "@/models/project";
import { SkillModel } from "@/models/skill";
import { ExperienceModel } from "@/models/experience";
import { EducationModel } from "@/models/education";
import { ActivityModel } from "@/models/activity";
import { ArticleModel } from "@/models/article";
import { LearningResourceModel } from "@/models/learning-resource";
import { ExperimentModel } from "@/models/experiment";
import { CollaborationOpportunityModel } from "@/models/collaboration-opportunity";
import { CollaborationRequestModel } from "@/models/collaboration-request";
import { ContactMessageModel } from "@/models/contact-message";
import { MediaAssetModel } from "@/models/media-asset";
import { RateLimitModel } from "@/models/rate-limit";
import { ProfileModel } from "@/models/profile";
import { SiteSettingsModel } from "@/models/site-settings";
import { SocialLinkModel } from "@/models/social-link";

let mongo: TestMongo;
let adminId: string;

const COLLECTIONS = [
  "adminusers",
  "adminsessions",
  "adminauditlogs",
  "profiles",
  "sitesettings",
  "categories",
  "sociallinks",
  "projects",
  "skills",
  "experiences",
  "educations",
  "activities",
  "articles",
  "learningresources",
  "experiments",
  "collaborationopportunities",
  "collaborationrequests",
  "contactmessages",
  "mediaassets",
  "ratelimits",
] as const;

type ValidatableModel = new (doc: Record<string, unknown>) => { validate(): Promise<void> };

async function expectInvalid(model: ValidatableModel, doc: Record<string, unknown>) {
  await expect(new model(doc).validate()).rejects.toThrow();
}

beforeAll(async () => {
  mongo = await startTestMongo("adityadev_models_test");
  await dropTestDatabase();
  await runSeed();

  const admin = await createAdminAccount({
    name: "Owner",
    email: "owner@example.com",
    password: "Correct-Horse-Battery-9",
  });
  adminId = admin.id;

  const login = await loginAdmin({
    email: "owner@example.com",
    password: "Correct-Horse-Battery-9",
    ip: "203.0.113.10",
    userAgent: "Vitest",
  });
  expect(login.ok).toBe(true);

  await createContactMessage(
    {
      name: "Visitor",
      email: "visitor@example.com",
      subject: "Hello there",
      message: "This is a sufficiently long test message for validation.",
    },
    { ipHash: "hash", userAgent: "Vitest" },
  );

  await createCollaborationRequest(
    {
      name: "Visitor",
      email: "visitor@example.com",
      role: "Student",
      collaborationType: "open-source",
      projectDescription:
        "I would like to collaborate on an open-source project with a focus on learning.",
      links: ["https://github.com/example/repo"],
    },
    { ipHash: "hash", userAgent: "Vitest" },
  );

  const png = await sharp({
    create: { width: 32, height: 24, channels: 3, background: "#22d3ee" },
  })
    .png()
    .toBuffer();
  await createMediaAsset({ adminId, buffer: png, alt: "Test upload", originalName: "test.png" });

  await checkRateLimit("searchIp", "test:models:bucket");
});

afterAll(async () => {
  await mongo.stop();
});

describe("model registry and collections", () => {
  it("registers exactly the 20 documented models on the expected collections", async () => {
    expect(ALL_MODELS).toHaveLength(20);
    expect(Object.keys(MODEL_REGISTRY)).toEqual([
      "AdminUser",
      "AdminSession",
      "AdminAuditLog",
      "Profile",
      "SiteSettings",
      "Category",
      "SocialLink",
      "Project",
      "Skill",
      "Experience",
      "Education",
      "Activity",
      "Article",
      "LearningResource",
      "Experiment",
      "CollaborationOpportunity",
      "CollaborationRequest",
      "ContactMessage",
      "MediaAsset",
      "RateLimit",
    ]);

    const names = Object.values(MODEL_REGISTRY).map((model) => model.collection.collectionName);
    expect(names.sort()).toEqual([...COLLECTIONS].sort());

    const collections = (await mongoose.connection.db!.listCollections().toArray()).map(
      (c) => c.name,
    );
    for (const name of COLLECTIONS) {
      expect(collections).toContain(name);
    }
  });

  it("persists every collection through real operations and seeds no private records", async () => {
    const counts: Record<string, number> = {};
    for (const name of COLLECTIONS) {
      counts[name] = await mongoose.connection.db!.collection(name).countDocuments();
      expect(counts[name], name).toBeGreaterThan(0);
    }

    // Exactly one admin, one login session, and audit entries from owner actions.
    expect(await AdminUserModel.countDocuments()).toBe(1);
    expect(await AdminSessionModel.countDocuments()).toBe(1);
    expect(await AdminAuditLogModel.countDocuments()).toBeGreaterThanOrEqual(2);
    expect(await ContactMessageModel.countDocuments()).toBe(1);
    expect(await CollaborationRequestModel.countDocuments()).toBe(1);
    expect(await MediaAssetModel.countDocuments()).toBe(1);
    expect(await RateLimitModel.countDocuments()).toBeGreaterThanOrEqual(1);
    expect(await ProfileModel.countDocuments()).toBe(1);
    expect(await SiteSettingsModel.countDocuments()).toBe(1);
    expect(await SocialLinkModel.countDocuments()).toBe(2);
    expect(await CategoryModel.countDocuments()).toBe(43);
    expect(await ProjectModel.countDocuments()).toBe(6);
    expect(await SkillModel.countDocuments()).toBe(18);
    expect(await ExperienceModel.countDocuments()).toBe(1);
    expect(await EducationModel.countDocuments()).toBe(1);
    expect(await ActivityModel.countDocuments()).toBe(5);
    expect(await ArticleModel.countDocuments()).toBe(3);
    expect(await LearningResourceModel.countDocuments()).toBe(9);
    expect(await ExperimentModel.countDocuments()).toBe(3);
    expect(await CollaborationOpportunityModel.countDocuments()).toBe(3);
  });

  it("does not duplicate model registration on repeated lookups (hot-reload safe)", async () => {
    const before = mongoose.models.Project;
    const mod = await import("@/models/project");
    expect(mod.ProjectModel).toBe(before);
    expect(ALL_MODELS).toHaveLength(20);
  });

  it("declares timestamps and required indexes on every model", async () => {
    for (const model of ALL_MODELS) {
      if (model.modelName === "RateLimit") {
        expect(model.schema.get("timestamps")).toBe(false);
        continue;
      }
      if (model.modelName === "AdminAuditLog") {
        // Append-only security log: explicit immutable createdAt, no updatedAt.
        expect(model.schema.get("timestamps")).toBe(false);
        expect(model.schema.paths.createdAt).toBeTruthy();
        expect(model.schema.paths.updatedAt).toBeFalsy();
        continue;
      }
      expect(model.schema.get("timestamps"), model.modelName).toBe(true);
      expect(model.schema.indexes().length, model.modelName).toBeGreaterThan(0);
    }

    const projectIndexes = await mongoose.connection.db!.collection("projects").indexes();
    expect(projectIndexes.some((index) => index.unique && index.key.slug === 1)).toBe(true);
    expect(
      projectIndexes.some(
        (index) => index.unique && index.key.seedKey === 1 && index.sparse === true,
      ),
    ).toBe(true);

    const sessionIndexes = await mongoose.connection.db!.collection("adminsessions").indexes();
    expect(sessionIndexes.some((index) => index.unique && index.key.tokenHash === 1)).toBe(true);
    expect(
      sessionIndexes.some((index) => index.key.expiresAt === 1 && index.expireAfterSeconds === 0),
    ).toBe(true);

    const rateLimitIndexes = await mongoose.connection.db!.collection("ratelimits").indexes();
    expect(
      rateLimitIndexes.some((index) => index.key.expiresAt === 1 && index.expireAfterSeconds === 0),
    ).toBe(true);

    const activityIndexes = await mongoose.connection.db!.collection("activities").indexes();
    expect(activityIndexes.some((index) => index.partialFilterExpression)).toBe(true);
  });
});

describe("Mongoose validation and constraints", () => {
  it("rejects invalid documents on every one of the 20 models", async () => {
    await expectInvalid(AdminUserModel, { email: "not-an-email", passwordHash: "x" });
    await expectInvalid(AdminSessionModel, { adminUserId: adminId });
    await expectInvalid(AdminAuditLogModel, {
      adminUserId: adminId,
      actorEmail: "owner@example.com",
      action: "not-an-action",
      resource: "auth",
      summary: "x",
    });
    await expectInvalid(ProfileModel, { key: "main" });
    await expectInvalid(SiteSettingsModel, { key: "main" });
    await expectInvalid(CategoryModel, { kind: "invalid", name: "Name", slug: "name" });
    await expectInvalid(SocialLinkModel, { platform: "myspace", label: "My", visible: false });
    await expectInvalid(ProjectModel, { title: "x", slug: "Bad Slug" });
    await expectInvalid(SkillModel, {
      name: "X",
      slug: "x",
      categorySlug: "frontend",
      description: "short",
    });
    await expectInvalid(ExperienceModel, {
      company: "Co",
      role: "Dev",
      isCurrent: true,
      endDate: new Date(),
    });
    await expectInvalid(EducationModel, {
      degree: "M.Sc.",
      isCurrent: true,
      endDate: new Date(),
    });
    await expectInvalid(ActivityModel, { title: "Activity", categorySlug: "project" });
    await expectInvalid(ArticleModel, { title: "Article", slug: "article-title" });
    await expectInvalid(LearningResourceModel, {
      title: "Guide",
      slug: "guide",
      kind: "not-a-kind",
      summary: "A summary that is long enough for validation.",
    });
    await expectInvalid(ExperimentModel, {
      title: "Experiment",
      slug: "experiment-one",
      summary: "A summary that is long enough for validation.",
      demoKey: "not-allowed",
    });
    await expectInvalid(CollaborationOpportunityModel, {
      title: "Opportunity",
      slug: "opportunity-one",
      summary: "A summary that is long enough for validation.",
    });
    await expectInvalid(CollaborationRequestModel, {
      reference: "bad",
      name: "Visitor",
      email: "not-an-email",
    });
    await expectInvalid(ContactMessageModel, {
      reference: "MSG-000000",
      name: "Visitor",
      email: "visitor@example.com",
      subject: "Hi",
      message: "too short",
    });
    await expectInvalid(MediaAssetModel, { mimeType: "image/webp", sourceMime: "image/png" });
    await expectInvalid(RateLimitModel, {
      key: "",
      count: -1,
      windowStart: new Date(),
      expiresAt: new Date(),
    });
  });

  it("enforces date ordering and spray guards on experience and education", async () => {
    await expect(
      new ExperienceModel({
        company: "Co",
        role: "Dev",
        startDate: new Date("2025-01-01"),
        endDate: new Date("2024-01-01"),
      }).validate(),
    ).rejects.toThrow(/End date/);
    await expect(
      new EducationModel({
        degree: "M.Sc.",
        startDate: new Date("2025-01-01"),
        endDate: new Date("2024-01-01"),
      }).validate(),
    ).rejects.toThrow(/End date/);
  });

  it("enforces unique constraints across key models", async () => {
    const dup = async (promise: Promise<unknown>) => {
      await expect(promise).rejects.toMatchObject({ code: 11000 });
    };

    await dup(
      CategoryModel.create({ kind: "project", name: "Another Full Stack", slug: "full-stack" }),
    );
    // Same slug under a different kind is allowed.
    await CategoryModel.create({
      kind: "article",
      name: "Full Stack Articles",
      slug: "full-stack",
    });

    await dup(
      CategoryModel.create({
        kind: "project",
        name: "Duplicate Seed Key",
        slug: "duplicate-seed-key",
        seedKey: "category:project:full-stack",
      }),
    );

    await dup(
      AdminUserModel.create({
        name: "Duplicate",
        email: "owner@example.com",
        passwordHash: "some-hash",
        role: "admin",
      }),
    );

    const project = await ProjectModel.findOne().lean();
    await dup(
      ProjectModel.create({
        title: "Duplicate Project",
        slug: project!.slug,
        summary: "A summary that is long enough for validation.",
        categorySlug: "full-stack",
        techStack: ["Next.js"],
      }),
    );

    await dup(
      SkillModel.create({
        name: "Duplicate",
        slug: (await SkillModel.findOne().lean())!.slug,
        categorySlug: "frontend",
        description: "A description that is long enough for validation.",
      }),
    );

    await dup(
      ArticleModel.create({
        title: "Duplicate Article",
        slug: (await ArticleModel.findOne().lean())!.slug,
        excerpt: "A sufficiently long excerpt for duplicate slug validation.",
        categorySlug: "technical-articles",
      }),
    );

    await dup(
      LearningResourceModel.create({
        title: "Duplicate Guide",
        slug: (await LearningResourceModel.findOne().lean())!.slug,
        kind: "tutorial",
        summary: "A summary that is long enough for duplicate slug validation.",
        categorySlug: "java",
      }),
    );

    await dup(
      ExperimentModel.create({
        title: "Duplicate Experiment",
        slug: (await ExperimentModel.findOne().lean())!.slug,
        summary: "A summary that is long enough for duplicate slug validation.",
        categorySlug: "ui",
      }),
    );

    await dup(
      CollaborationOpportunityModel.create({
        title: "Duplicate Opportunity",
        slug: (await CollaborationOpportunityModel.findOne().lean())!.slug,
        summary: "A summary that is long enough for duplicate slug validation.",
        categorySlug: "open-source",
      }),
    );

    await dup(
      CollaborationRequestModel.create({
        reference: (await CollaborationRequestModel.findOne().lean())!.reference,
        name: "Visitor",
        email: "visitor@example.com",
        role: "Student",
        collaborationType: "open-source",
        projectDescription:
          "A sufficiently long project description for duplicate reference testing.",
      }),
    );

    await dup(
      ContactMessageModel.create({
        reference: (await ContactMessageModel.findOne().lean())!.reference,
        name: "Visitor",
        email: "visitor@example.com",
        subject: "Duplicate reference",
        message: "A sufficiently long message for duplicate reference validation.",
      }),
    );

    await dup(
      AdminSessionModel.create({
        adminUserId: adminId,
        tokenHash: (await AdminSessionModel.findOne().select("+tokenHash").lean())!.tokenHash,
        expiresAt: new Date(Date.now() + 60_000),
        lastUsedAt: new Date(),
      }),
    );

    await dup(
      RateLimitModel.create({
        key: "test:models:bucket",
        count: 1,
        windowStart: new Date(),
        expiresAt: new Date(Date.now() + 60_000),
      }),
    );

    // email is stored lowercase and trimmed.
    const created = await AdminUserModel.create({
      name: "Second Admin",
      email: "  Second@Example.COM ",
      passwordHash: "some-hash",
      role: "admin",
    });
    expect(created.email).toBe("second@example.com");
  });
});
