import "server-only";
import mongoose, { type QueryFilter, type Types } from "mongoose";
import { CACHE_TAGS, cacheTag, invalidateContent } from "@/lib/cache";
import { connectDB } from "@/lib/db/mongodb";
import { AppError } from "@/lib/errors";
import { toIsoDate } from "@/lib/serialization";
import { escapeRegExp, isValidSlug } from "@/lib/validation/rules";
import { SiteSettingsModel } from "@/models/site-settings";
import { ProjectModel, type Project } from "@/models/project";
import type { SlugResolution } from "@/types/common";
import { toImageRefDTO, toSeoDTO, toStringArray } from "@/features/shared/mappers";
import { buildSearchRegex } from "@/features/shared/query";
import {
  assertSlugAvailable,
  ensureObjectId,
  isDuplicateKeyError,
  mergeSlugHistory,
  notFoundError,
  resolvePublishedAt,
} from "@/features/shared/service";
import { assertCategoryExists } from "@/features/taxonomy/taxonomy.service";
import { projectFilterSchema, projectInputSchema, type ProjectFilters } from "./project.schema";
import type {
  ProjectAdminDTO,
  ProjectDetailDTO,
  ProjectListPage,
  ProjectStage,
  ProjectStatus,
  ProjectSummaryDTO,
} from "./project.types";

interface ProjectImageLean {
  url: string;
  alt: string;
  isPlaceholder?: boolean;
  width?: number;
  height?: number;
  caption?: string;
}

interface ProjectLean {
  _id: Types.ObjectId;
  title: string;
  slug: string;
  previousSlugs?: string[];
  summary: string;
  categorySlug: string;
  tags?: string[];
  techStack: string[];
  thumbnail?: ProjectImageLean | null;
  gallery?: ProjectImageLean[];
  stage: ProjectStage;
  stageNote?: string | null;
  role?: string | null;
  year?: string | null;
  overview: string;
  problem?: string | null;
  solution?: string | null;
  architecture?: {
    summary?: string | null;
    diagram?: ProjectImageLean | null;
    decisions?: { title: string; body: string }[];
  };
  features?: { title: string; description: string }[];
  challenges?: { title: string; description: string; resolution?: string }[];
  links?: {
    github?: string | null;
    live?: string | null;
    repoNote?: string | null;
    liveNote?: string | null;
  };
  sanitizedNotice?: string | null;
  featured?: boolean;
  order?: number;
  status: ProjectStatus;
  publishedAt?: Date | null;
  isSample?: boolean;
  needsReview?: boolean;
  seo?: {
    title?: string | null;
    description?: string | null;
    ogImageUrl?: string | null;
    noIndex?: boolean | null;
  };
  createdAt?: Date;
  updatedAt?: Date;
}

function toSummaryDTO(doc: ProjectLean): ProjectSummaryDTO {
  return {
    id: doc._id.toString(),
    title: doc.title,
    slug: doc.slug,
    summary: doc.summary,
    categorySlug: doc.categorySlug,
    tags: toStringArray(doc.tags),
    techStack: toStringArray(doc.techStack),
    thumbnail: toImageRefDTO(doc.thumbnail),
    stage: doc.stage,
    stageNote: doc.stageNote ?? null,
    role: doc.role ?? null,
    year: doc.year ?? null,
    featured: doc.featured === true,
    publishedAt: doc.publishedAt ? toIsoDate(doc.publishedAt) : null,
    isSample: doc.isSample === true,
    noIndex: toSeoDTO(doc.seo, { isSample: doc.isSample === true }).noIndex,
  };
}

function toDetailDTO(doc: ProjectLean): ProjectDetailDTO {
  const isSample = doc.isSample === true;
  const gallery = (doc.gallery ?? [])
    .map((image) => {
      const dto = toImageRefDTO(image);
      if (!dto) return null;
      const caption = typeof image.caption === "string" ? image.caption.trim() : "";
      return caption ? { ...dto, caption } : dto;
    })
    .filter((image): image is NonNullable<typeof image> => image !== null);

  return {
    ...toSummaryDTO(doc),
    overview: doc.overview ?? "",
    problem: doc.problem || null,
    solution: doc.solution || null,
    architecture: {
      summary: doc.architecture?.summary || null,
      diagram: toImageRefDTO(doc.architecture?.diagram),
      decisions: (doc.architecture?.decisions ?? []).map((decision) => ({
        title: decision.title,
        body: decision.body,
      })),
    },
    gallery,
    features: (doc.features ?? []).map((feature) => ({
      title: feature.title,
      description: feature.description,
    })),
    challenges: (doc.challenges ?? []).map((challenge) => ({
      title: challenge.title,
      description: challenge.description,
      resolution: challenge.resolution || null,
    })),
    links: {
      github: doc.links?.github ?? null,
      live: doc.links?.live ?? null,
      repoNote: doc.links?.repoNote ?? null,
      liveNote: doc.links?.liveNote ?? null,
    },
    sanitizedNotice: doc.sanitizedNotice ?? null,
    seo: toSeoDTO(doc.seo, { isSample }),
    createdAt: toIsoDate(doc.createdAt ?? new Date(0)),
    updatedAt: toIsoDate(doc.updatedAt ?? new Date(0)),
  };
}

function toAdminDTO(doc: ProjectLean): ProjectAdminDTO {
  return {
    ...toDetailDTO(doc),
    status: doc.status,
    order: doc.order ?? 0,
    needsReview: doc.needsReview === true,
  };
}

/** Publish readiness rules from DATABASE_SCHEMA.md §11. */
export function assertProjectPublishable(input: { overview: string; thumbnail: unknown }): void {
  const missing: string[] = [];
  if (input.overview.trim().length < 40) missing.push("overview (min 40 characters)");
  if (!input.thumbnail) missing.push("thumbnail");
  if (missing.length > 0) {
    throw new AppError(`Cannot publish project — missing required fields: ${missing.join(", ")}.`, {
      code: "PUBLISH_NOT_READY",
      status: 400,
    });
  }
}

function normalizeTechStack(value: readonly string[]): string[] {
  return value.map((item) => item.trim()).filter(Boolean);
}

function buildLinksSet(input: {
  github: string | null;
  live: string | null;
  repoNote?: string;
  liveNote?: string;
}): Record<string, unknown> {
  return {
    github: input.github,
    live: input.live,
    ...(input.repoNote ? { repoNote: input.repoNote } : {}),
    ...(input.liveNote ? { liveNote: input.liveNote } : {}),
  };
}

function invalidateProjectCaches(slugs: readonly string[]): void {
  const tags = [CACHE_TAGS.projects, CACHE_TAGS.settings, ...slugs.map(cacheTag.project)];
  const paths = ["/", "/projects", ...slugs.map((slug) => `/projects/${slug}`)];
  invalidateContent(tags, paths);
}

export interface ListPublishedProjectsOptions {
  limit?: number;
  featuredOnly?: boolean;
  /** Restrict to verified (non-sample, non-needsReview) records — used by NOW BUILDING. */
  verifiedOnly?: boolean;
  /** Restrict to specific lifecycle stages (e.g. in-progress/maintained). */
  stages?: readonly ProjectStage[];
}

/** Public explorer query: only published projects are ever returned. */
export async function listPublishedProjects(
  filters: Partial<ProjectFilters> = {},
  options: ListPublishedProjectsOptions = {},
): Promise<ProjectListPage> {
  await connectDB();

  const parsed = projectFilterSchema.parse(filters);
  const pageSize = options.limit ?? 12;
  const page = options.limit ? 1 : parsed.page;
  const skip = (page - 1) * pageSize;
  const filter: QueryFilter<Project> = { status: "published" };

  if (options.featuredOnly) filter.featured = true;
  if (options.verifiedOnly) {
    filter.isSample = mongoose.trusted({ $ne: true });
    filter.needsReview = mongoose.trusted({ $ne: true });
  }
  if (options.stages && options.stages.length > 0) {
    filter.stage = mongoose.trusted({ $in: [...options.stages] });
  }
  if (parsed.category !== "all") filter.categorySlug = parsed.category;
  if (parsed.stage !== "all") filter.stage = parsed.stage;
  if (parsed.tech !== "all") {
    filter.techStack = new RegExp(`^${escapeRegExp(parsed.tech)}$`, "i");
  }
  if (parsed.q)
    filter.$or = [
      { title: buildSearchRegex(parsed.q) },
      { summary: buildSearchRegex(parsed.q) },
      { techStack: buildSearchRegex(parsed.q) },
      { tags: buildSearchRegex(parsed.q) },
    ];

  const sort: Record<string, 1 | -1> = options.limit
    ? options.stages
      ? { featured: -1, order: 1, publishedAt: -1 }
      : { order: 1, publishedAt: -1 }
    : parsed.sort === "az"
      ? { title: 1 }
      : parsed.sort === "newest"
        ? { publishedAt: -1, createdAt: -1 }
        : parsed.sort === "updated"
          ? { updatedAt: -1 }
          : { featured: -1, order: 1, publishedAt: -1 };

  const [docs, total] = await Promise.all([
    ProjectModel.find(filter)
      .sort(sort)
      .skip(skip)
      .limit(pageSize)
      .select(
        "title slug summary categorySlug tags techStack thumbnail stage stageNote role year featured publishedAt isSample seo",
      )
      .lean() as unknown as Promise<ProjectLean[]>,
    ProjectModel.countDocuments(filter),
  ]);

  return {
    items: docs.map(toSummaryDTO),
    total,
    page,
    pageSize,
    totalPages: total === 0 ? 0 : Math.ceil(total / pageSize),
  };
}

/** Distinct technologies present on published projects (for explorer selects). */
export async function listPublishedProjectTechStack(): Promise<string[]> {
  await connectDB();
  const values = await ProjectModel.distinct("techStack", { status: "published" });
  return values
    .filter((value): value is string => typeof value === "string" && value.trim().length > 0)
    .map((value) => value.trim())
    .filter((value, index, list) => list.indexOf(value) === index)
    .sort((a, b) => a.localeCompare(b));
}

/** Published project slugs (for static params and sitemap generation). */
export async function listPublishedProjectSlugs(): Promise<string[]> {
  await connectDB();
  const docs = (await ProjectModel.find({ status: "published" })
    .sort({ featured: -1, order: 1, publishedAt: -1 })
    .select("slug")
    .lean()) as unknown as Array<{ slug: string }>;
  return docs.map((doc) => doc.slug).filter((slug) => isValidSlug(slug));
}

/** Resolve a public project slug, including permanent redirects from previous slugs. */
export async function getPublishedProjectBySlug(
  slug: string,
): Promise<SlugResolution<ProjectDetailDTO>> {
  const normalized = slug.trim().toLowerCase();
  if (!isValidSlug(normalized)) return { status: "not_found" };

  await connectDB();

  const doc = (await ProjectModel.findOne({
    slug: normalized,
    status: "published",
  }).lean()) as unknown as ProjectLean | null;
  if (doc) return { status: "found", data: toDetailDTO(doc) };

  const historical = (await ProjectModel.findOne({
    previousSlugs: normalized,
    status: "published",
  })
    .select("slug")
    .lean()) as unknown as { slug: string } | null;
  if (historical) return { status: "redirect", toSlug: historical.slug };

  return { status: "not_found" };
}

/** Admin-only lookup returning all statuses. */
export async function getAdminProjectById(id: string): Promise<ProjectAdminDTO | null> {
  const objectId = ensureObjectId(id);
  await connectDB();
  const doc = (await ProjectModel.findById(objectId).lean()) as unknown as ProjectLean | null;
  return doc ? toAdminDTO(doc) : null;
}

async function findProjectForAdmin(id: string): Promise<ProjectLean> {
  const objectId = ensureObjectId(id);
  await connectDB();
  const doc = (await ProjectModel.findById(objectId).lean()) as unknown as ProjectLean | null;
  if (!doc) throw notFoundError("Project");
  return doc;
}

/** Admin create with category check, publish readiness, and unique slug enforcement. */
export async function createProject(raw: unknown): Promise<ProjectAdminDTO> {
  const input = projectInputSchema.parse(raw);
  await connectDB();
  await assertCategoryExists("project", input.categorySlug);
  if (input.status === "published") assertProjectPublishable(input);
  await assertSlugAvailable(ProjectModel, input.slug);

  const now = new Date();
  try {
    const created = await ProjectModel.create({
      title: input.title,
      slug: input.slug,
      previousSlugs: [],
      summary: input.summary,
      categorySlug: input.categorySlug,
      tags: input.tags,
      techStack: normalizeTechStack(input.techStack),
      thumbnail: input.thumbnail,
      gallery: input.gallery,
      stage: input.stage,
      stageNote: input.stageNote ?? null,
      role: input.role ?? null,
      year: input.year ?? null,
      overview: input.overview,
      problem: input.problem ?? "",
      solution: input.solution ?? "",
      architecture: {
        ...(input.architecture.summary ? { summary: input.architecture.summary } : {}),
        diagram: input.architecture.diagram ?? null,
        decisions: input.architecture.decisions,
      },
      features: input.features,
      challenges: input.challenges,
      links: buildLinksSet(input.links),
      sanitizedNotice: input.sanitizedNotice ?? null,
      featured: input.featured,
      order: input.order,
      status: input.status,
      publishedAt: resolvePublishedAt(null, input.status, now),
      isSample: input.isSample,
      needsReview: input.needsReview,
      seo: input.seo,
    });

    // A newly created slug takes precedence; older documents stop redirecting it.
    await ProjectModel.updateMany(
      { _id: mongoose.trusted({ $ne: created._id }), previousSlugs: created.slug },
      { $pull: { previousSlugs: created.slug } },
    );
    invalidateProjectCaches([created.slug]);
    return toAdminDTO(created as unknown as ProjectLean);
  } catch (error) {
    if (isDuplicateKeyError(error)) {
      throw new AppError(`The slug "${input.slug}" is already in use.`, {
        code: "SLUG_TAKEN",
        status: 409,
      });
    }
    throw error;
  }
}

/** Admin update with slug history tracking and first-publish preservation. */
export async function updateProject(id: string, raw: unknown): Promise<ProjectAdminDTO> {
  const existing = await findProjectForAdmin(id);
  const input = projectInputSchema.parse(raw);
  await assertCategoryExists("project", input.categorySlug);
  if (input.status === "published") assertProjectPublishable(input);

  const slugChanged = input.slug !== existing.slug;
  if (slugChanged) await assertSlugAvailable(ProjectModel, input.slug, existing._id);

  const now = new Date();
  const previousSlugs = slugChanged
    ? mergeSlugHistory(existing.previousSlugs, existing.slug, input.slug)
    : (existing.previousSlugs ?? []);
  const publishedAt = resolvePublishedAt(existing.publishedAt, input.status, now);

  try {
    const updated = (await ProjectModel.findByIdAndUpdate(
      existing._id,
      {
        $set: {
          title: input.title,
          slug: input.slug,
          previousSlugs,
          summary: input.summary,
          categorySlug: input.categorySlug,
          tags: input.tags,
          techStack: normalizeTechStack(input.techStack),
          thumbnail: input.thumbnail,
          gallery: input.gallery,
          stage: input.stage,
          stageNote: input.stageNote ?? null,
          role: input.role ?? null,
          year: input.year ?? null,
          overview: input.overview,
          problem: input.problem ?? "",
          solution: input.solution ?? "",
          architecture: {
            ...(input.architecture.summary ? { summary: input.architecture.summary } : {}),
            diagram: input.architecture.diagram ?? null,
            decisions: input.architecture.decisions,
          },
          features: input.features,
          challenges: input.challenges,
          links: buildLinksSet(input.links),
          sanitizedNotice: input.sanitizedNotice ?? null,
          featured: input.featured,
          order: input.order,
          status: input.status,
          publishedAt,
          isSample: input.isSample,
          needsReview: input.needsReview,
          seo: input.seo,
        },
      },
      { returnDocument: "after", runValidators: true },
    ).lean()) as unknown as ProjectLean | null;

    if (!updated) throw notFoundError("Project");

    if (slugChanged) {
      // A reused slug must no longer be served as a redirect by older documents.
      await ProjectModel.updateMany(
        { _id: mongoose.trusted({ $ne: existing._id }), previousSlugs: input.slug },
        { $pull: { previousSlugs: input.slug } },
      );
    }

    invalidateProjectCaches([existing.slug, updated.slug]);
    return toAdminDTO(updated);
  } catch (error) {
    if (isDuplicateKeyError(error)) {
      throw new AppError(`The slug "${input.slug}" is already in use.`, {
        code: "SLUG_TAKEN",
        status: 409,
      });
    }
    throw error;
  }
}

/** Admin delete; clears SiteSettings.latestProjectId when it points here. */
export async function deleteProject(id: string): Promise<{ id: string; slug: string }> {
  const objectId = ensureObjectId(id);
  await connectDB();

  const doc = (await ProjectModel.findByIdAndDelete(
    objectId,
  ).lean()) as unknown as ProjectLean | null;
  if (!doc) throw notFoundError("Project");

  await SiteSettingsModel.updateOne(
    { key: "main", "liveStatus.latestProjectId": objectId },
    { $set: { "liveStatus.latestProjectId": null } },
  );

  invalidateProjectCaches([doc.slug]);
  return { id: doc._id.toString(), slug: doc.slug };
}

/** Admin list: every project regardless of status, newest-edited first. */
export async function listAdminProjects(): Promise<ProjectAdminDTO[]> {
  await connectDB();
  const docs = (await ProjectModel.find()
    .sort({ updatedAt: -1 })
    .lean()) as unknown as ProjectLean[];
  return docs.map(toAdminDTO);
}
