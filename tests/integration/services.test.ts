import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import sharp from "sharp";
import { dropTestDatabase, startTestMongo, type TestMongo } from "../helpers/mongo";
import { runSeed } from "../../scripts/seed/run";
import { createAdminAccount } from "@/features/auth/service";
import {
  getPublishedProjects,
  getFeaturedProjects,
  getProjectBySlug,
} from "@/features/projects/project.queries";
import { createProject, deleteProject, updateProject } from "@/features/projects/project.service";
import { getPublishedArticles, getArticleBySlug } from "@/features/articles/article.queries";
import { createArticle, updateArticle } from "@/features/articles/article.service";
import {
  getPublishedLearningResources,
  getLearningRoadmaps,
  getLearningResourceBySlug,
} from "@/features/learning/learning.queries";
import {
  createLearningResource,
  updateLearningResource,
} from "@/features/learning/learning.service";
import {
  getPublishedExperiments,
  getExperimentBySlug,
} from "@/features/experiments/experiment.queries";
import { createExperiment, updateExperiment } from "@/features/experiments/experiment.service";
import { getPublishedOpportunities } from "@/features/collaboration/collaboration.queries";
import {
  createCollaborationRequest,
  createOpportunity,
  deleteCollaborationRequest,
  listCollaborationRequests,
  updateCollaborationRequest,
} from "@/features/collaboration/collaboration.service";
import { createActivity, listPublishedActivities } from "@/features/activities/activity.service";
import {
  createContactMessage,
  deleteContactMessage,
  getContactMessageById,
  listContactMessages,
  updateContactMessage,
} from "@/features/contact/contact.service";
import {
  createCategory,
  deleteCategory,
  getCategoryUsage,
  updateCategory,
} from "@/features/taxonomy/taxonomy.service";
import { getProfile, updateProfile } from "@/features/profile/profile.service";
import { getSiteSettings, updateSiteSettings } from "@/features/settings/settings.service";
import { getHomeData } from "@/features/settings/home.service";
import { listVisibleSocialLinks } from "@/features/social-links/social-link.service";
import { listVisibleSkills } from "@/features/skills/skill.service";
import { listVisibleExperience } from "@/features/experience/experience.service";
import { listVisibleEducation } from "@/features/education/education.service";
import {
  createMediaAsset,
  deleteMediaAsset,
  getMediaAssetFile,
  getMediaReferenceUsage,
  listMediaAssets,
  updateMediaAssetAlt,
} from "@/features/media/media.service";
import { getPublicMediaAsset } from "@/features/media/media.queries";
import { CategoryModel } from "@/models/category";
import { ProjectModel } from "@/models/project";
import { SiteSettingsModel } from "@/models/site-settings";
import { CollaborationRequestModel } from "@/models/collaboration-request";

let mongo: TestMongo;
let adminId: string;

async function makePng(width = 24, height = 16): Promise<Buffer> {
  return sharp({ create: { width, height, channels: 3, background: "#22d3ee" } })
    .png()
    .toBuffer();
}

function projectInput(overrides: Record<string, unknown> = {}) {
  return {
    title: "Test Project",
    slug: "test-project-one",
    summary: "A test project summary long enough to pass validation rules.",
    categorySlug: "full-stack",
    techStack: ["Next.js", "MongoDB"],
    thumbnail: { url: "/images/projects/ecomax-ecare-crm.webp", alt: "Placeholder mockup" },
    overview: "Overview long enough to satisfy the minimum forty character publish check.",
    status: "published",
    isSample: false,
    seo: { noIndex: false },
    ...overrides,
  };
}

function articleInput(overrides: Record<string, unknown> = {}) {
  return {
    title: "Test Article",
    slug: "test-article-one",
    excerpt: "A sufficiently long excerpt for the test article validation rules.",
    categorySlug: "technical-articles",
    content: "A substantial article body. ".repeat(20),
    status: "published",
    isSample: false,
    ...overrides,
  };
}

function learningInput(overrides: Record<string, unknown> = {}) {
  return {
    title: "Test Learning Guide",
    slug: "test-learning-guide",
    kind: "tutorial",
    categorySlug: "java",
    summary: "A sufficiently long learning summary for validation rules.",
    content: "A substantial learning guide body. ".repeat(10),
    status: "published",
    isSample: false,
    ...overrides,
  };
}

function experimentInput(overrides: Record<string, unknown> = {}) {
  return {
    title: "Test Experiment",
    slug: "test-experiment-one",
    summary: "A sufficiently long experiment summary for validation.",
    categorySlug: "ui",
    description: "A detailed experiment description that comfortably exceeds sixty characters.",
    demoKey: "easing-lab",
    status: "published",
    isSample: false,
    ...overrides,
  };
}

function settingsInputFromDTO(dto: NonNullable<Awaited<ReturnType<typeof getSiteSettings>>>) {
  return {
    siteName: dto.siteName,
    tagline: dto.tagline,
    defaultSeo: {
      title: dto.defaultSeo.title,
      description: dto.defaultSeo.description,
      ...(dto.defaultSeo.ogImageUrl ? { ogImageUrl: dto.defaultSeo.ogImageUrl } : {}),
    },
    availability: {
      status: dto.availability.status,
      label: dto.availability.label,
      ...(dto.availability.note ? { note: dto.availability.note } : {}),
      acceptingCollaborations: dto.availability.acceptingCollaborations,
    },
    hero: dto.hero,
    liveStatus: {
      workStatus: dto.liveStatus.workStatus,
      currentFocus: dto.liveStatus.currentFocus,
      exploring: dto.liveStatus.exploring,
      latestProjectId: dto.liveStatus.latestProjectId,
    },
    stats: dto.stats.map((stat) => ({
      key: stat.key,
      label: stat.label,
      value: stat.value,
      ...(stat.prefix ? { prefix: stat.prefix } : {}),
      ...(stat.suffix ? { suffix: stat.suffix } : {}),
      ...(stat.note ? { note: stat.note } : {}),
      isPlaceholder: stat.isPlaceholder,
      visible: stat.visible,
      order: stat.order,
    })),
    focusAreas: dto.focusAreas.map((area) => ({
      title: area.title,
      description: area.description,
      iconKey: area.iconKey,
      ...(area.note ? { note: area.note } : {}),
      visible: area.visible,
      order: area.order,
    })),
    collaborationCta: dto.collaborationCta,
    contactIntro: dto.contactIntro,
    footerNote: dto.footerNote,
    notificationEmail: null,
  };
}

beforeAll(async () => {
  mongo = await startTestMongo("adityadev_services_test");
});

afterAll(async () => {
  await mongo.stop();
});

beforeEach(async () => {
  await dropTestDatabase();
  await runSeed();
  const admin = await createAdminAccount({
    name: "Owner",
    email: "owner@example.com",
    password: "Correct-Horse-Battery-9",
  });
  adminId = admin.id;
});

describe("public read layer", () => {
  it("serves seeded homepage data and honest samples", async () => {
    const home = await getHomeData();
    expect(home.settings?.tagline).toBeTruthy();
    expect(home.profile?.fullName).toBe("Aditya Bapusaheb Chaudhari");
    expect(home.profile?.publicEmail).toBeNull();
    expect(home.featuredProjects).toHaveLength(3);
    expect(home.featuredProjects.every((project) => project.isSample && project.noIndex)).toBe(
      true,
    );
    expect(home.latestArticles).toHaveLength(3);
    expect(home.latestArticles.every((article) => article.isSample && article.noIndex)).toBe(true);
    // Seed social links have no confirmed URLs and remain hidden.
    expect(home.socialLinks).toEqual([]);

    const settings = await getSiteSettings();
    expect(settings).not.toBeNull();
    expect("notificationEmail" in settings!).toBe(false);
    expect(settings?.stats.every((stat) => stat.isPlaceholder && stat.value === null)).toBe(true);
    expect(await listVisibleSocialLinks()).toEqual([]);
    expect(await listVisibleSkills()).toHaveLength(18);
    expect(await listVisibleExperience()).toHaveLength(1);
    expect(await listVisibleEducation()).toHaveLength(1);
  });

  it("returns published list pages, detail lookups, and sample noIndex flags", async () => {
    const projects = await getPublishedProjects({});
    expect(projects.total).toBe(6);
    expect(projects.items.every((project) => project.isSample && project.noIndex)).toBe(true);
    expect((await getPublishedProjects({ q: "ecomax" })).total).toBeGreaterThanOrEqual(1);
    expect((await getPublishedProjects({ category: "full-stack" })).total).toBeGreaterThanOrEqual(
      1,
    );
    expect((await getFeaturedProjects(3)).length).toBe(3);
    const detail = await getProjectBySlug("ecomax-ecare-crm");
    expect(detail.status).toBe("found");
    if (detail.status === "found") {
      expect(detail.data.isSample).toBe(true);
      expect(detail.data.noIndex).toBe(true);
      expect(detail.data.seo.noIndex).toBe(true);
      expect(detail.data.thumbnail?.isPlaceholder).toBe(true);
    }
    expect(await getProjectBySlug("missing-project")).toEqual({ status: "not_found" });
    expect(await getProjectBySlug("INVALID SLUG")).toEqual({ status: "not_found" });

    expect((await getPublishedArticles({})).total).toBe(3);
    const article = await getArticleBySlug("seed-sample-java-backend-checklist");
    expect(["found", "not_found"]).toContain(article.status);

    expect((await getPublishedLearningResources({})).total).toBe(9);
    expect((await getLearningRoadmaps()).length).toBe(2);

    expect((await getPublishedExperiments({})).total).toBe(3);
    expect((await getPublishedOpportunities({})).total).toBe(3);
    const experiment = await getPublishedExperiments({});
    expect(experiment.items[0].noIndex).toBe(true);
    expect(await getExperimentBySlug("missing")).toEqual({ status: "not_found" });

    const activities = await listPublishedActivities({});
    expect(activities.total).toBe(5);
  });
});

describe("project admin lifecycle", () => {
  it("validates publish readiness, uniqueness, slug history, and deletion cleanup", async () => {
    await expect(
      createProject(projectInput({ slug: "missing-thumb", thumbnail: null })),
    ).rejects.toMatchObject({ code: "PUBLISH_NOT_READY", status: 400 });
    await expect(
      createProject(projectInput({ slug: "bad-category", categorySlug: "does-not-exist" })),
    ).rejects.toMatchObject({ status: 400 });

    const created = await createProject(projectInput());
    expect(created.slug).toBe("test-project-one");
    expect(created.status).toBe("published");
    expect(created.isSample).toBe(false);
    expect(created.noIndex).toBe(false);

    await expect(createProject(projectInput())).rejects.toMatchObject({
      code: "SLUG_TAKEN",
      status: 409,
    });

    const updated = await updateProject(
      created.id,
      projectInput({
        title: "Renamed Project",
        slug: "test-project-two",
        status: "published",
      }),
    );
    expect(updated.slug).toBe("test-project-two");

    const oldSlug = await getProjectBySlug("test-project-one");
    expect(oldSlug).toEqual({ status: "redirect", toSlug: "test-project-two" });
    const newSlug = await getProjectBySlug("test-project-two");
    expect(newSlug.status).toBe("found");

    // Reusing the old slug is allowed and removes it from the older doc's history.
    const second = await createProject(
      projectInput({ title: "Reuse Slug", slug: "test-project-one" }),
    );
    expect(second.slug).toBe("test-project-one");
    const firstAfter = await ProjectModel.findById(created.id).lean();
    expect(firstAfter?.previousSlugs).toEqual([]);

    // Deleting the seeded latest project clears SiteSettings.latestProjectId.
    const seeded = await ProjectModel.findOne({ seedKey: "project:ecomax-ecare-crm" }).lean();
    await deleteProject(seeded!._id.toString());
    const settings = await SiteSettingsModel.findOne({ key: "main" }).lean();
    expect(settings?.liveStatus.latestProjectId).toBeNull();
  });
});

describe("taxonomy lifecycle", () => {
  it("cascades category slug renames and blocks deletion while referenced", async () => {
    const category = await CategoryModel.findOne({ kind: "project", slug: "full-stack" }).lean();
    const id = category!._id.toString();

    await expect(deleteCategory(id)).rejects.toMatchObject({
      code: "CATEGORY_IN_USE",
      status: 409,
    });

    await expect(
      updateCategory(id, {
        kind: "article",
        name: "Full Stack",
        slug: "full-stack",
        isVisible: true,
        order: 0,
      }),
    ).rejects.toMatchObject({ code: "VALIDATION_ERROR", status: 400 });

    await expect(
      updateCategory(id, {
        kind: "project",
        name: "Articles",
        slug: "frontend",
        isVisible: true,
        order: 0,
      }),
    ).rejects.toMatchObject({ code: "CATEGORY_EXISTS", status: 409 });

    await updateCategory(id, {
      kind: "project",
      name: "Full Stack Engineering",
      slug: "full-stack-renamed",
      isVisible: true,
      order: 2,
    });

    expect(
      await ProjectModel.countDocuments({ categorySlug: "full-stack-renamed" }),
    ).toBeGreaterThan(0);
    expect(await ProjectModel.countDocuments({ categorySlug: "full-stack" })).toBe(0);
    const usage = await getCategoryUsage("project", "full-stack-renamed");
    expect(usage.total).toBeGreaterThan(0);

    // Collaboration type rename cascades to submitted requests.
    const request = await createCollaborationRequest(
      {
        name: "Visitor",
        email: "visitor@example.com",
        role: "Student",
        collaborationType: "open-source",
        projectDescription: "I would like to collaborate on a small open-source project together.",
        links: [],
      },
      { ipHash: null, userAgent: null },
    );
    const collabCategory = await CategoryModel.findOne({
      kind: "collaboration",
      slug: "open-source",
    }).lean();
    await updateCategory(collabCategory!._id.toString(), {
      kind: "collaboration",
      name: "Open Source",
      slug: "open-source-renamed",
      isVisible: true,
      order: 0,
    });
    const updatedRequest = await CollaborationRequestModel.findById(request.id).lean();
    expect(updatedRequest?.collaborationType).toBe("open-source-renamed");

    const created = await createCategory({
      kind: "project",
      name: "Unused Category",
      slug: "unused-category",
      isVisible: true,
      order: 5,
    });
    expect(created.slug).toBe("unused-category");
    await expect(
      createCategory({ kind: "project", name: "Duplicate", slug: "unused-category" }),
    ).rejects.toMatchObject({ code: "CATEGORY_EXISTS", status: 409 });
    expect(await deleteCategory(created.id)).toMatchObject({ slug: "unused-category" });
    expect(await CategoryModel.findById(created.id)).toBeNull();
  });
});

describe("content publish readiness and slug history", () => {
  it("enforces article publish minimums and slug history", async () => {
    await expect(createArticle(articleInput({ content: "too short" }))).rejects.toMatchObject({
      code: "PUBLISH_NOT_READY",
      status: 400,
    });
    const created = await createArticle(articleInput());
    expect(created.wordCount).toBeGreaterThan(0);
    expect(created.readingTimeMinutes).toBeGreaterThanOrEqual(1);
    expect(created.noIndex).toBe(false);

    await updateArticle(
      created.id,
      articleInput({ slug: "test-article-two", title: "Renamed Article" }),
    );
    expect(await getArticleBySlug("test-article-one")).toEqual({
      status: "redirect",
      toSlug: "test-article-two",
    });
  });

  it("enforces learning content and roadmap rules with slug history", async () => {
    await expect(
      createLearningResource(learningInput({ slug: "too-short", content: "tiny" })),
    ).rejects.toMatchObject({ code: "PUBLISH_NOT_READY", status: 400 });
    await expect(
      createLearningResource(learningInput({ slug: "roadmap-no-steps", kind: "roadmap" })),
    ).rejects.toMatchObject({ code: "PUBLISH_NOT_READY", status: 400 });

    const created = await createLearningResource(learningInput());
    expect(created.kind).toBe("tutorial");
    expect(created.estimatedReadMinutes).toBeGreaterThanOrEqual(1);

    await updateLearningResource(
      created.id,
      learningInput({ slug: "test-learning-guide-renamed" }),
    );
    const oldSlug = await getLearningResourceBySlug("test-learning-guide");
    expect(oldSlug).toEqual({ status: "redirect", toSlug: "test-learning-guide-renamed" });
  });

  it("enforces experiment publish readiness, demo allowlist, and slug history", async () => {
    await expect(
      createExperiment(experimentInput({ slug: "short-desc", description: "Too short" })),
    ).rejects.toMatchObject({ code: "PUBLISH_NOT_READY", status: 400 });
    await expect(
      createExperiment(experimentInput({ slug: "bad-demo", demoKey: "not-allowed" })),
    ).rejects.toThrow();

    const created = await createExperiment(experimentInput());
    expect(created.demoKey).toBe("easing-lab");
    await updateExperiment(created.id, experimentInput({ slug: "test-experiment-two" }));
    expect(await getExperimentBySlug("test-experiment-one")).toEqual({
      status: "redirect",
      toSlug: "test-experiment-two",
    });
  });

  it("creates activities and rejects duplicate source references", async () => {
    const raw = {
      title: "Test Activity",
      categorySlug: "project",
      occurredAt: "2026-02-01T00:00:00.000Z",
      status: "published",
      sourceRef: "test:activity:ref-1",
    };
    const created = await createActivity(raw);
    expect(created.title).toBe("Test Activity");
    await expect(createActivity(raw)).rejects.toMatchObject({
      code: "ACTIVITY_EXISTS",
      status: 409,
    });
    // A second activity without a sourceRef is unaffected by the partial unique index.
    const second = await createActivity({
      title: "Second Manual Activity",
      categorySlug: "project",
      occurredAt: "2026-02-02T00:00:00.000Z",
      status: "published",
    });
    expect(second.id).not.toBe(created.id);
  });

  it("creates collaboration opportunities and enforces publish description length", async () => {
    await expect(
      createOpportunity({
        title: "Short Opportunity",
        slug: "short-opportunity",
        summary: "A summary that is long enough for validation rules.",
        description: "too short",
        categorySlug: "open-source",
        status: "published",
      }),
    ).rejects.toMatchObject({ code: "PUBLISH_NOT_READY", status: 400 });

    const created = await createOpportunity({
      title: "Valid Opportunity",
      slug: "valid-opportunity",
      summary: "A summary that is long enough for validation rules.",
      description:
        "A description that comfortably exceeds the forty character minimum for publishing.",
      categorySlug: "open-source",
      status: "published",
    });
    expect(created.slug).toBe("valid-opportunity");
  });
});

describe("submissions and media", () => {
  it("handles contact submissions through creation, admin notes, and deletion", async () => {
    const created = await createContactMessage(
      {
        name: "Visitor",
        email: "visitor@example.com",
        subject: "Hello",
        message: "This is a sufficiently long contact message for validation.",
      },
      { ipHash: "ip-hash", userAgent: "Vitest" },
    );
    expect(created.reference).toMatch(/^MSG-[A-Z0-9]{6}$/);

    const listed = await listContactMessages();
    expect(listed.some((item) => item.id === created.id)).toBe(true);

    const updated = await updateContactMessage(created.id, {
      status: "read",
      adminNotes: "Owner follow-up note",
    });
    expect(updated.status).toBe("read");
    expect(updated.adminNotes).toBe("Owner follow-up note");
    expect((await getContactMessageById(created.id))?.adminNotes).toBe("Owner follow-up note");

    await expect(updateContactMessage(created.id, { status: "not-a-status" })).rejects.toThrow();

    expect(await deleteContactMessage(created.id)).toEqual({ id: created.id });
    expect(await getContactMessageById(created.id)).toBeNull();
  });

  it("validates collaboration requests and updates admin status", async () => {
    await expect(
      createCollaborationRequest(
        {
          name: "Visitor",
          email: "visitor@example.com",
          role: "Student",
          collaborationType: "missing-category",
          projectDescription: "A project description that comfortably exceeds thirty characters.",
          links: [],
        },
        { ipHash: null, userAgent: null },
      ),
    ).rejects.toMatchObject({ status: 400 });

    const created = await createCollaborationRequest(
      {
        name: "Visitor",
        email: "visitor@example.com",
        role: "Student",
        collaborationType: "open-source",
        projectDescription: "A project description that comfortably exceeds thirty characters.",
        links: ["https://github.com/example/repo"],
      },
      { ipHash: "ip-hash", userAgent: "Vitest" },
    );
    expect(created.reference).toMatch(/^REQ-[A-Z0-9]{6}$/);

    const updated = await updateCollaborationRequest(created.id, {
      status: "reviewing",
      adminNotes: "Promising proposal",
    });
    expect(updated.status).toBe("reviewing");
    expect(updated.adminNotes).toBe("Promising proposal");
    const list = await listCollaborationRequests();
    expect(
      list.some((item) => item.id === created.id && item.adminNotes === "Promising proposal"),
    ).toBe(true);
    await deleteCollaborationRequest(created.id);
    expect(await listCollaborationRequests()).toHaveLength(0);
  });

  it("processes uploads, tracks references, and blocks deleting referenced media", async () => {
    const uploaded = await createMediaAsset({
      adminId,
      buffer: await makePng(),
      alt: "Initial alt",
      originalName: "My Upload.PNG",
    });
    expect(uploaded.mimeType).toBe("image/webp");
    expect(uploaded.width).toBe(24);
    expect(uploaded.height).toBe(16);
    expect(uploaded.url).toBe(`/api/media/${uploaded.id}`);
    expect(uploaded.alt).toBe("Initial alt");
    expect(uploaded.originalName).toBe("My Upload.PNG");

    const file = await getPublicMediaAsset(uploaded.id);
    expect(file?.mimeType).toBe("image/webp");
    expect(file?.buffer.length).toBe(uploaded.size);
    expect(await getPublicMediaAsset("not-an-id")).toBeNull();

    const reAlt = await updateMediaAssetAlt(uploaded.id, "Updated alt");
    expect(reAlt.alt).toBe("Updated alt");
    expect((await listMediaAssets()).some((asset) => asset.id === uploaded.id)).toBe(true);

    // Reference the media URL from a project and confirm deletion is blocked.
    const project = await createProject(
      projectInput({
        slug: "media-referencing-project",
        thumbnail: { url: uploaded.url, alt: "Uploaded image" },
      }),
    );
    expect(project.thumbnail?.url).toBe(uploaded.url);
    expect((await getMediaReferenceUsage(uploaded.id)).total).toBe(1);
    await expect(deleteMediaAsset(uploaded.id)).rejects.toMatchObject({
      code: "MEDIA_IN_USE",
      status: 409,
    });

    const unused = await createMediaAsset({ adminId, buffer: await makePng(8, 8) });
    expect(await deleteMediaAsset(unused.id)).toEqual({ id: unused.id });
    expect(await getMediaAssetFile(unused.id)).toBeNull();
  });
});

describe("profile and site settings singletons", () => {
  it("updates the profile and only bumps resume.updatedAt when the URL changes", async () => {
    const current = await getProfile();
    expect(current).not.toBeNull();
    const base = {
      fullName: current!.fullName,
      headline: current!.headline,
      role: current!.role,
      company: current!.company,
      shortBio: current!.shortBio,
      publicEmail: current!.publicEmail,
      location: current!.location,
      avatarUrl: current!.avatarUrl,
      resume: current!.resume,
      story: current!.story,
      journeyIntro: current!.journeyIntro,
      pullQuote: current!.pullQuote,
      beliefs: current!.beliefs,
      philosophy: current!.philosophy,
      goals: current!.goals,
      interests: current!.interests,
    };

    const first = await updateProfile({
      ...base,
      publicEmail: "owner@example.com",
      resume: { url: "/resume/aditya.pdf", label: "Download résumé" },
    });
    expect(first.publicEmail).toBe("owner@example.com");
    expect(first.resume.url).toBe("/resume/aditya.pdf");
    expect(first.resume.updatedAt).not.toBeNull();

    const second = await updateProfile({
      ...base,
      publicEmail: "owner@example.com",
      shortBio: "An updated short biography that is definitely longer than forty characters.",
      resume: { url: "/resume/aditya.pdf", label: "Download résumé" },
    });
    expect(second.shortBio).toContain("updated short biography");
    expect(second.resume.updatedAt).toBe(first.resume.updatedAt);

    await expect(
      updateProfile({ ...base, nested: { $set: { fullName: "Hacked" } } }),
    ).rejects.toThrow();
  });

  it("validates latestProjectId references and keeps notificationEmail private", async () => {
    const dto = await getSiteSettings({ includeHidden: true });
    expect(dto).not.toBeNull();
    const input = settingsInputFromDTO(dto!);

    await expect(
      updateSiteSettings({
        ...input,
        liveStatus: { ...input.liveStatus, latestProjectId: "000000000000000000000000" },
      }),
    ).rejects.toMatchObject({ code: "INVALID_REFERENCE", status: 400 });

    await expect(
      updateSiteSettings({
        ...input,
        liveStatus: { ...input.liveStatus, latestProjectId: "not-an-id" },
      }),
    ).rejects.toThrow();

    const project = await ProjectModel.findOne({ status: "published" }).lean();
    const updated = await updateSiteSettings({
      ...input,
      tagline: "Owner updated tagline.",
      liveStatus: { ...input.liveStatus, latestProjectId: project!._id.toString() },
      notificationEmail: "owner@example.com",
    });
    expect(updated.tagline).toBe("Owner updated tagline.");
    expect(updated.liveStatus.latestProjectId).toBe(project!._id.toString());
    expect("notificationEmail" in updated).toBe(false);

    const raw = await SiteSettingsModel.findOne({ key: "main" }).lean();
    expect(raw?.notificationEmail).toBe("owner@example.com");
    expect((await getSiteSettings())?.tagline).toBe("Owner updated tagline.");
  });
});
