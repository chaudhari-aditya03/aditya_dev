import "server-only";
import mongoose, { type QueryFilter, type Types } from "mongoose";
import { CACHE_TAGS, cacheTag, invalidateContent } from "@/lib/cache";
import { connectDB } from "@/lib/db/mongodb";
import { AppError } from "@/lib/errors";
import { countWords, readingTimeMinutes } from "@/lib/markdown";
import { toIsoDate } from "@/lib/serialization";
import { LearningResourceModel, type LearningResource } from "@/models/learning-resource";
import type { SlugResolution } from "@/types/common";
import { toSeoDTO, toStringArray } from "@/features/shared/mappers";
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
import { learningFilterSchema, learningResourceInputSchema } from "./learning.schema";
import type {
  LearningDifficulty,
  LearningKind,
  LearningResourceAdminDTO,
  LearningResourceDetailDTO,
  LearningResourceListPage,
  LearningResourceSummaryDTO,
  LearningStatus,
} from "./learning.types";

interface LearningLean {
  _id: Types.ObjectId;
  title: string;
  slug: string;
  previousSlugs?: string[];
  kind: LearningKind;
  categorySlug: string;
  difficulty?: LearningDifficulty;
  summary: string;
  content?: string;
  roadmapSteps?: { title: string; description: string; resourceSlugs?: string[] }[];
  externalReferences?: { title: string; url: string }[];
  tags?: string[];
  estimatedReadMinutes?: number;
  wordCount?: number;
  featured?: boolean;
  status: LearningStatus;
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

function computeMetrics(input: {
  content: string;
  roadmapSteps: { title: string; description: string }[];
}): { wordCount: number; estimatedReadMinutes: number } {
  const stepText = input.roadmapSteps
    .map((step) => `${step.title}\n${step.description}`)
    .join("\n");
  const combined = [input.content, stepText].filter(Boolean).join("\n\n");
  const wordCount = countWords(combined);
  return { wordCount, estimatedReadMinutes: readingTimeMinutes(wordCount) };
}

function toSummaryDTO(doc: LearningLean): LearningResourceSummaryDTO {
  return {
    id: doc._id.toString(),
    title: doc.title,
    slug: doc.slug,
    kind: doc.kind,
    categorySlug: doc.categorySlug,
    difficulty: doc.difficulty ?? "beginner",
    summary: doc.summary,
    tags: toStringArray(doc.tags),
    estimatedReadMinutes: doc.estimatedReadMinutes ?? 1,
    wordCount: doc.wordCount ?? 0,
    featured: doc.featured === true,
    publishedAt: doc.publishedAt ? toIsoDate(doc.publishedAt) : null,
    isSample: doc.isSample === true,
    noIndex: toSeoDTO(doc.seo, { isSample: doc.isSample === true }).noIndex,
  };
}

function toDetailDTO(doc: LearningLean): LearningResourceDetailDTO {
  return {
    ...toSummaryDTO(doc),
    content: doc.content ?? "",
    roadmapSteps: (doc.roadmapSteps ?? []).map((step) => ({
      title: step.title,
      description: step.description,
      ...(step.resourceSlugs?.length ? { resourceSlugs: [...step.resourceSlugs] } : {}),
    })),
    externalReferences: (doc.externalReferences ?? []).map((ref) => ({
      title: ref.title,
      url: ref.url,
    })),
    seo: toSeoDTO(doc.seo, { isSample: doc.isSample === true }),
    createdAt: toIsoDate(doc.createdAt ?? new Date(0)),
    updatedAt: toIsoDate(doc.updatedAt ?? new Date(0)),
  };
}

function toAdminDTO(doc: LearningLean): LearningResourceAdminDTO {
  return {
    ...toDetailDTO(doc),
    status: doc.status,
    needsReview: doc.needsReview === true,
  };
}

export function assertLearningPublishable(input: {
  kind: LearningKind;
  content: string;
  roadmapSteps: unknown[];
}): void {
  if (input.content.trim().length < 100) {
    throw new AppError(
      "Cannot publish learning resource — content must be at least 100 characters.",
      {
        code: "PUBLISH_NOT_READY",
        status: 400,
      },
    );
  }
  if (input.kind === "roadmap" && input.roadmapSteps.length < 1) {
    throw new AppError("Cannot publish a roadmap — add at least one roadmap step.", {
      code: "PUBLISH_NOT_READY",
      status: 400,
    });
  }
}

function invalidateLearningCaches(slugs: readonly string[]): void {
  invalidateContent(
    [CACHE_TAGS.learning, ...slugs.map(cacheTag.resource)],
    ["/", "/learning", ...slugs.map((slug) => `/learning/${slug}`)],
  );
}

export async function listPublishedLearningResources(
  rawFilters: Record<string, unknown> = {},
  options: { limit?: number; kind?: LearningKind } = {},
): Promise<LearningResourceListPage> {
  await connectDB();
  const filters = learningFilterSchema.parse(rawFilters);
  const pageSize = options.limit ?? 12;
  const page = options.limit ? 1 : filters.page;
  const filter: QueryFilter<LearningResource> = { status: "published" };

  if (options.kind) filter.kind = options.kind;
  else if (filters.kind !== "all") filter.kind = filters.kind;
  if (filters.category !== "all") filter.categorySlug = filters.category;
  if (filters.difficulty !== "all") filter.difficulty = filters.difficulty;
  if (filters.q) {
    filter.$or = [
      { title: buildSearchRegex(filters.q) },
      { summary: buildSearchRegex(filters.q) },
      { tags: buildSearchRegex(filters.q) },
      { content: buildSearchRegex(filters.q) },
    ];
  }

  const sort: Record<string, 1 | -1> =
    filters.sort === "oldest"
      ? { publishedAt: 1, createdAt: 1 }
      : filters.sort === "title"
        ? { title: 1 }
        : { publishedAt: -1, createdAt: -1 };

  const [docs, total] = await Promise.all([
    LearningResourceModel.find(filter)
      .sort(sort)
      .skip((page - 1) * pageSize)
      .limit(pageSize)
      .select(
        "title slug kind categorySlug difficulty summary tags estimatedReadMinutes wordCount featured publishedAt isSample seo",
      )
      .lean() as unknown as Promise<LearningLean[]>,
    LearningResourceModel.countDocuments(filter),
  ]);

  return {
    items: docs.map(toSummaryDTO),
    total,
    page,
    pageSize,
    totalPages: total === 0 ? 0 : Math.ceil(total / pageSize),
  };
}

export async function getPublishedLearningResourceBySlug(
  slug: string,
): Promise<SlugResolution<LearningResourceDetailDTO>> {
  const normalized = slug.trim().toLowerCase();
  if (!normalized) return { status: "not_found" };
  await connectDB();

  const doc = (await LearningResourceModel.findOne({
    slug: normalized,
    status: "published",
  }).lean()) as unknown as LearningLean | null;
  if (doc) return { status: "found", data: toDetailDTO(doc) };

  const historical = (await LearningResourceModel.findOne({
    previousSlugs: normalized,
    status: "published",
  })
    .select("slug")
    .lean()) as unknown as { slug: string } | null;
  if (historical) return { status: "redirect", toSlug: historical.slug };

  return { status: "not_found" };
}

export async function createLearningResource(raw: unknown): Promise<LearningResourceAdminDTO> {
  const input = learningResourceInputSchema.parse(raw);
  await connectDB();
  await assertCategoryExists("learning", input.categorySlug);
  if (input.status === "published") assertLearningPublishable(input);
  await assertSlugAvailable(LearningResourceModel, input.slug);

  const metrics = computeMetrics(input);
  const now = new Date();

  try {
    const created = await LearningResourceModel.create({
      title: input.title,
      slug: input.slug,
      previousSlugs: [],
      kind: input.kind,
      categorySlug: input.categorySlug,
      difficulty: input.difficulty,
      summary: input.summary,
      content: input.content,
      roadmapSteps: input.roadmapSteps,
      externalReferences: input.externalReferences,
      tags: input.tags,
      wordCount: metrics.wordCount,
      estimatedReadMinutes: metrics.estimatedReadMinutes,
      featured: input.featured,
      status: input.status,
      publishedAt: resolvePublishedAt(null, input.status, now),
      isSample: input.isSample,
      needsReview: input.needsReview,
      seo: input.seo,
    });
    // A newly created slug takes precedence; older documents stop redirecting it.
    await LearningResourceModel.updateMany(
      { _id: mongoose.trusted({ $ne: created._id }), previousSlugs: created.slug },
      { $pull: { previousSlugs: created.slug } },
    );
    invalidateLearningCaches([created.slug]);
    return toAdminDTO(created as unknown as LearningLean);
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

export async function updateLearningResource(
  id: string,
  raw: unknown,
): Promise<LearningResourceAdminDTO> {
  const objectId = ensureObjectId(id);
  const input = learningResourceInputSchema.parse(raw);
  await connectDB();

  const existing = (await LearningResourceModel.findById(
    objectId,
  ).lean()) as unknown as LearningLean | null;
  if (!existing) throw notFoundError("Learning resource");
  await assertCategoryExists("learning", input.categorySlug);
  if (input.status === "published") assertLearningPublishable(input);

  const slugChanged = input.slug !== existing.slug;
  if (slugChanged) await assertSlugAvailable(LearningResourceModel, input.slug, existing._id);

  const previousSlugs = slugChanged
    ? mergeSlugHistory(existing.previousSlugs, existing.slug, input.slug)
    : (existing.previousSlugs ?? []);
  const metrics = computeMetrics(input);
  const now = new Date();

  try {
    const updated = (await LearningResourceModel.findByIdAndUpdate(
      objectId,
      {
        $set: {
          title: input.title,
          slug: input.slug,
          previousSlugs,
          kind: input.kind,
          categorySlug: input.categorySlug,
          difficulty: input.difficulty,
          summary: input.summary,
          content: input.content,
          roadmapSteps: input.roadmapSteps,
          externalReferences: input.externalReferences,
          tags: input.tags,
          wordCount: metrics.wordCount,
          estimatedReadMinutes: metrics.estimatedReadMinutes,
          featured: input.featured,
          status: input.status,
          publishedAt: resolvePublishedAt(existing.publishedAt, input.status, now),
          isSample: input.isSample,
          needsReview: input.needsReview,
          seo: input.seo,
        },
      },
      { returnDocument: "after", runValidators: true },
    ).lean()) as unknown as LearningLean | null;
    if (!updated) throw notFoundError("Learning resource");

    if (slugChanged) {
      await LearningResourceModel.updateMany(
        { _id: mongoose.trusted({ $ne: objectId }), previousSlugs: input.slug },
        { $pull: { previousSlugs: input.slug } },
      );
    }

    invalidateLearningCaches([existing.slug, updated.slug]);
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

export async function deleteLearningResource(id: string): Promise<{ id: string; slug: string }> {
  const objectId = ensureObjectId(id);
  await connectDB();
  const deleted = (await LearningResourceModel.findByIdAndDelete(
    objectId,
  ).lean()) as unknown as LearningLean | null;
  if (!deleted) throw notFoundError("Learning resource");
  invalidateLearningCaches([deleted.slug]);
  return { id: objectId.toString(), slug: deleted.slug };
}

/** Admin list: every learning resource regardless of status, newest first. */
export async function listAdminLearningResources(): Promise<LearningResourceAdminDTO[]> {
  await connectDB();
  const docs = (await LearningResourceModel.find()
    .sort({ updatedAt: -1 })
    .lean()) as unknown as LearningLean[];
  return docs.map(toAdminDTO);
}

/** Admin-only lookup returning all statuses. */
export async function getAdminLearningResourceById(
  id: string,
): Promise<LearningResourceAdminDTO | null> {
  const objectId = ensureObjectId(id);
  await connectDB();
  const doc = (await LearningResourceModel.findById(
    objectId,
  ).lean()) as unknown as LearningLean | null;
  return doc ? toAdminDTO(doc) : null;
}
