import "server-only";
import mongoose, { type QueryFilter, type Types } from "mongoose";
import { CACHE_TAGS, cacheTag, invalidateContent } from "@/lib/cache";
import { connectDB } from "@/lib/db/mongodb";
import { AppError } from "@/lib/errors";
import { toIsoDate } from "@/lib/serialization";
import { ExperimentModel, type Experiment } from "@/models/experiment";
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
import { experimentFilterSchema, experimentInputSchema } from "./experiment.schema";
import type {
  ExperimentAdminDTO,
  ExperimentDetailDTO,
  ExperimentListPage,
  ExperimentStatus,
  ExperimentSummaryDTO,
} from "./experiment.types";

interface ExperimentImageLean {
  url: string;
  alt: string;
  isPlaceholder?: boolean;
  width?: number;
  height?: number;
}

interface ExperimentLean {
  _id: Types.ObjectId;
  title: string;
  slug: string;
  previousSlugs?: string[];
  summary: string;
  categorySlug: string;
  tags?: string[];
  techStack?: string[];
  thumbnail?: ExperimentImageLean | null;
  description?: string;
  demoKey?: string | null;
  externalDemoUrl?: string | null;
  repoUrl?: string | null;
  featured?: boolean;
  order?: number;
  status: ExperimentStatus;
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

function toSummaryDTO(doc: ExperimentLean): ExperimentSummaryDTO {
  return {
    id: doc._id.toString(),
    title: doc.title,
    slug: doc.slug,
    summary: doc.summary,
    categorySlug: doc.categorySlug,
    tags: toStringArray(doc.tags),
    techStack: toStringArray(doc.techStack),
    thumbnail: toImageRefDTO(doc.thumbnail),
    demoKey: doc.demoKey ?? null,
    featured: doc.featured === true,
    order: doc.order ?? 0,
    publishedAt: doc.publishedAt ? toIsoDate(doc.publishedAt) : null,
    isSample: doc.isSample === true,
    noIndex: toSeoDTO(doc.seo, { isSample: doc.isSample === true }).noIndex,
  };
}

function toDetailDTO(doc: ExperimentLean): ExperimentDetailDTO {
  return {
    ...toSummaryDTO(doc),
    description: doc.description ?? "",
    externalDemoUrl: doc.externalDemoUrl ?? null,
    repoUrl: doc.repoUrl ?? null,
    seo: toSeoDTO(doc.seo, { isSample: doc.isSample === true }),
    createdAt: toIsoDate(doc.createdAt ?? new Date(0)),
    updatedAt: toIsoDate(doc.updatedAt ?? new Date(0)),
  };
}

function toAdminDTO(doc: ExperimentLean): ExperimentAdminDTO {
  return { ...toDetailDTO(doc), status: doc.status, needsReview: doc.needsReview === true };
}

export function assertExperimentPublishable(input: { description: string }): void {
  if (input.description.trim().length < 60) {
    throw new AppError("Cannot publish experiment — description must be at least 60 characters.", {
      code: "PUBLISH_NOT_READY",
      status: 400,
    });
  }
}

function invalidateExperimentCaches(slugs: readonly string[]): void {
  invalidateContent(
    [CACHE_TAGS.experiments, ...slugs.map(cacheTag.experiment)],
    ["/", "/lab", ...slugs.map((slug) => `/lab/experiments/${slug}`)],
  );
}

export async function listPublishedExperiments(
  rawFilters: Record<string, unknown> = {},
  options: { limit?: number; featuredOnly?: boolean } = {},
): Promise<ExperimentListPage> {
  await connectDB();
  const filters = experimentFilterSchema.parse(rawFilters);
  const pageSize = options.limit ?? 12;
  const page = options.limit ? 1 : filters.page;
  const filter: QueryFilter<Experiment> = { status: "published" };

  if (options.featuredOnly) filter.featured = true;
  if (filters.category !== "all") filter.categorySlug = filters.category;
  if (filters.q) {
    filter.$or = [
      { title: buildSearchRegex(filters.q) },
      { summary: buildSearchRegex(filters.q) },
      { tags: buildSearchRegex(filters.q) },
      { description: buildSearchRegex(filters.q) },
    ];
  }

  const sort: Record<string, 1 | -1> =
    filters.sort === "newest"
      ? { publishedAt: -1, createdAt: -1 }
      : filters.sort === "title"
        ? { title: 1 }
        : { order: 1, publishedAt: -1 };

  const [docs, total] = await Promise.all([
    ExperimentModel.find(filter)
      .sort(sort)
      .skip((page - 1) * pageSize)
      .limit(pageSize)
      .select(
        "title slug summary categorySlug tags techStack thumbnail demoKey featured order publishedAt isSample seo",
      )
      .lean() as unknown as Promise<ExperimentLean[]>,
    ExperimentModel.countDocuments(filter),
  ]);

  return {
    items: docs.map(toSummaryDTO),
    total,
    page,
    pageSize,
    totalPages: total === 0 ? 0 : Math.ceil(total / pageSize),
  };
}

export async function getPublishedExperimentBySlug(
  slug: string,
): Promise<SlugResolution<ExperimentDetailDTO>> {
  const normalized = slug.trim().toLowerCase();
  if (!normalized) return { status: "not_found" };
  await connectDB();

  const doc = (await ExperimentModel.findOne({
    slug: normalized,
    status: "published",
  }).lean()) as unknown as ExperimentLean | null;
  if (doc) return { status: "found", data: toDetailDTO(doc) };

  const historical = (await ExperimentModel.findOne({
    previousSlugs: normalized,
    status: "published",
  })
    .select("slug")
    .lean()) as unknown as { slug: string } | null;
  if (historical) return { status: "redirect", toSlug: historical.slug };

  return { status: "not_found" };
}

export async function createExperiment(raw: unknown): Promise<ExperimentAdminDTO> {
  const input = experimentInputSchema.parse(raw);
  await connectDB();
  await assertCategoryExists("experiment", input.categorySlug);
  if (input.status === "published") assertExperimentPublishable(input);
  await assertSlugAvailable(ExperimentModel, input.slug);

  const now = new Date();
  try {
    const created = await ExperimentModel.create({
      title: input.title,
      slug: input.slug,
      previousSlugs: [],
      summary: input.summary,
      categorySlug: input.categorySlug,
      tags: input.tags,
      techStack: input.techStack,
      thumbnail: input.thumbnail,
      description: input.description,
      demoKey: input.demoKey,
      externalDemoUrl: input.externalDemoUrl,
      repoUrl: input.repoUrl,
      featured: input.featured,
      order: input.order,
      status: input.status,
      publishedAt: resolvePublishedAt(null, input.status, now),
      isSample: input.isSample,
      needsReview: input.needsReview,
      seo: input.seo,
    });
    // A newly created slug takes precedence; older documents stop redirecting it.
    await ExperimentModel.updateMany(
      { _id: mongoose.trusted({ $ne: created._id }), previousSlugs: created.slug },
      { $pull: { previousSlugs: created.slug } },
    );
    invalidateExperimentCaches([created.slug]);
    return toAdminDTO(created as unknown as ExperimentLean);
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

export async function updateExperiment(id: string, raw: unknown): Promise<ExperimentAdminDTO> {
  const objectId = ensureObjectId(id);
  const input = experimentInputSchema.parse(raw);
  await connectDB();

  const existing = (await ExperimentModel.findById(
    objectId,
  ).lean()) as unknown as ExperimentLean | null;
  if (!existing) throw notFoundError("Experiment");
  await assertCategoryExists("experiment", input.categorySlug);
  if (input.status === "published") assertExperimentPublishable(input);

  const slugChanged = input.slug !== existing.slug;
  if (slugChanged) await assertSlugAvailable(ExperimentModel, input.slug, existing._id);
  const previousSlugs = slugChanged
    ? mergeSlugHistory(existing.previousSlugs, existing.slug, input.slug)
    : (existing.previousSlugs ?? []);
  const now = new Date();

  try {
    const updated = (await ExperimentModel.findByIdAndUpdate(
      objectId,
      {
        $set: {
          title: input.title,
          slug: input.slug,
          previousSlugs,
          summary: input.summary,
          categorySlug: input.categorySlug,
          tags: input.tags,
          techStack: input.techStack,
          thumbnail: input.thumbnail,
          description: input.description,
          demoKey: input.demoKey,
          externalDemoUrl: input.externalDemoUrl,
          repoUrl: input.repoUrl,
          featured: input.featured,
          order: input.order,
          status: input.status,
          publishedAt: resolvePublishedAt(existing.publishedAt, input.status, now),
          isSample: input.isSample,
          needsReview: input.needsReview,
          seo: input.seo,
        },
      },
      { returnDocument: "after", runValidators: true },
    ).lean()) as unknown as ExperimentLean | null;
    if (!updated) throw notFoundError("Experiment");

    if (slugChanged) {
      await ExperimentModel.updateMany(
        { _id: mongoose.trusted({ $ne: objectId }), previousSlugs: input.slug },
        { $pull: { previousSlugs: input.slug } },
      );
    }

    invalidateExperimentCaches([existing.slug, updated.slug]);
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

export async function deleteExperiment(id: string): Promise<{ id: string; slug: string }> {
  const objectId = ensureObjectId(id);
  await connectDB();
  const deleted = (await ExperimentModel.findByIdAndDelete(
    objectId,
  ).lean()) as unknown as ExperimentLean | null;
  if (!deleted) throw notFoundError("Experiment");
  invalidateExperimentCaches([deleted.slug]);
  return { id: objectId.toString(), slug: deleted.slug };
}

/** Admin list: every experiment regardless of status, manual order first. */
export async function listAdminExperiments(): Promise<ExperimentAdminDTO[]> {
  await connectDB();
  const docs = (await ExperimentModel.find()
    .sort({ order: 1, updatedAt: -1 })
    .lean()) as unknown as ExperimentLean[];
  return docs.map(toAdminDTO);
}

/** Admin-only lookup returning all statuses. */
export async function getAdminExperimentById(id: string): Promise<ExperimentAdminDTO | null> {
  const objectId = ensureObjectId(id);
  await connectDB();
  const doc = (await ExperimentModel.findById(objectId).lean()) as unknown as ExperimentLean | null;
  return doc ? toAdminDTO(doc) : null;
}
