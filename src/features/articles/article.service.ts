import "server-only";
import mongoose, { type QueryFilter, type Types } from "mongoose";
import { CACHE_TAGS, cacheTag, invalidateContent } from "@/lib/cache";
import { connectDB } from "@/lib/db/mongodb";
import { AppError } from "@/lib/errors";
import { countWords, readingTimeMinutes } from "@/lib/markdown";
import { toIsoDate } from "@/lib/serialization";
import { ArticleModel, type Article } from "@/models/article";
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
import { articleFilterSchema, articleInputSchema } from "./article.schema";
import type {
  ArticleAdminDTO,
  ArticleDetailDTO,
  ArticleListPage,
  ArticleStatus,
  ArticleSummaryDTO,
} from "./article.types";

interface ArticleImageLean {
  url: string;
  alt: string;
  isPlaceholder?: boolean;
  width?: number;
  height?: number;
}

interface ArticleLean {
  _id: Types.ObjectId;
  title: string;
  slug: string;
  previousSlugs?: string[];
  excerpt: string;
  categorySlug: string;
  tags?: string[];
  coverImage?: ArticleImageLean | null;
  content?: string;
  readingTimeMinutes?: number;
  wordCount?: number;
  featured?: boolean;
  status: ArticleStatus;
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

function computeMetrics(content: string): { wordCount: number; readingTimeMinutes: number } {
  const wordCount = countWords(content);
  return { wordCount, readingTimeMinutes: readingTimeMinutes(wordCount) };
}

function toSummaryDTO(doc: ArticleLean): ArticleSummaryDTO {
  return {
    id: doc._id.toString(),
    title: doc.title,
    slug: doc.slug,
    excerpt: doc.excerpt,
    categorySlug: doc.categorySlug,
    tags: toStringArray(doc.tags),
    coverImage: toImageRefDTO(doc.coverImage),
    readingTimeMinutes: doc.readingTimeMinutes ?? 1,
    wordCount: doc.wordCount ?? 0,
    featured: doc.featured === true,
    publishedAt: doc.publishedAt ? toIsoDate(doc.publishedAt) : null,
    isSample: doc.isSample === true,
    noIndex: toSeoDTO(doc.seo, { isSample: doc.isSample === true }).noIndex,
  };
}

function toDetailDTO(doc: ArticleLean): ArticleDetailDTO {
  return {
    ...toSummaryDTO(doc),
    content: doc.content ?? "",
    seo: toSeoDTO(doc.seo, { isSample: doc.isSample === true }),
    createdAt: toIsoDate(doc.createdAt ?? new Date(0)),
    updatedAt: toIsoDate(doc.updatedAt ?? new Date(0)),
  };
}

function toAdminDTO(doc: ArticleLean): ArticleAdminDTO {
  return { ...toDetailDTO(doc), status: doc.status, needsReview: doc.needsReview === true };
}

export function assertArticlePublishable(input: { content: string }): void {
  if (input.content.trim().length < 200) {
    throw new AppError("Cannot publish article — content must be at least 200 characters.", {
      code: "PUBLISH_NOT_READY",
      status: 400,
    });
  }
}

function invalidateArticleCaches(slugs: readonly string[]): void {
  invalidateContent(
    [CACHE_TAGS.articles, ...slugs.map(cacheTag.article)],
    ["/", "/journal", ...slugs.map((slug) => `/journal/${slug}`)],
  );
}

export async function listPublishedArticles(
  rawFilters: Record<string, unknown> = {},
  options: { limit?: number; featuredOnly?: boolean } = {},
): Promise<ArticleListPage> {
  await connectDB();
  const filters = articleFilterSchema.parse(rawFilters);
  const pageSize = options.limit ?? 9;
  const page = options.limit ? 1 : filters.page;
  const filter: QueryFilter<Article> = { status: "published" };

  if (options.featuredOnly) filter.featured = true;
  if (filters.category !== "all") filter.categorySlug = filters.category;
  if (filters.tag !== "all") filter.tags = filters.tag;
  if (filters.q) {
    filter.$or = [
      { title: buildSearchRegex(filters.q) },
      { excerpt: buildSearchRegex(filters.q) },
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
    ArticleModel.find(filter)
      .sort(sort)
      .skip((page - 1) * pageSize)
      .limit(pageSize)
      .select(
        "title slug excerpt categorySlug tags coverImage readingTimeMinutes wordCount featured publishedAt isSample seo",
      )
      .lean() as unknown as Promise<ArticleLean[]>,
    ArticleModel.countDocuments(filter),
  ]);

  return {
    items: docs.map(toSummaryDTO),
    total,
    page,
    pageSize,
    totalPages: total === 0 ? 0 : Math.ceil(total / pageSize),
  };
}

export async function getPublishedArticleBySlug(
  slug: string,
): Promise<SlugResolution<ArticleDetailDTO>> {
  const normalized = slug.trim().toLowerCase();
  if (!normalized) return { status: "not_found" };
  await connectDB();

  const doc = (await ArticleModel.findOne({
    slug: normalized,
    status: "published",
  }).lean()) as unknown as ArticleLean | null;
  if (doc) return { status: "found", data: toDetailDTO(doc) };

  const historical = (await ArticleModel.findOne({
    previousSlugs: normalized,
    status: "published",
  })
    .select("slug")
    .lean()) as unknown as { slug: string } | null;
  if (historical) return { status: "redirect", toSlug: historical.slug };

  return { status: "not_found" };
}

export async function createArticle(raw: unknown): Promise<ArticleAdminDTO> {
  const input = articleInputSchema.parse(raw);
  await connectDB();
  await assertCategoryExists("article", input.categorySlug);
  if (input.status === "published") assertArticlePublishable(input);
  await assertSlugAvailable(ArticleModel, input.slug);

  const metrics = computeMetrics(input.content);
  const now = new Date();

  try {
    const created = await ArticleModel.create({
      title: input.title,
      slug: input.slug,
      previousSlugs: [],
      excerpt: input.excerpt,
      categorySlug: input.categorySlug,
      tags: input.tags,
      coverImage: input.coverImage,
      content: input.content,
      wordCount: metrics.wordCount,
      readingTimeMinutes: metrics.readingTimeMinutes,
      featured: input.featured,
      status: input.status,
      publishedAt: resolvePublishedAt(null, input.status, now),
      isSample: input.isSample,
      needsReview: input.needsReview,
      seo: input.seo,
    });
    // A newly created slug takes precedence; older documents stop redirecting it.
    await ArticleModel.updateMany(
      { _id: mongoose.trusted({ $ne: created._id }), previousSlugs: created.slug },
      { $pull: { previousSlugs: created.slug } },
    );
    invalidateArticleCaches([created.slug]);
    return toAdminDTO(created as unknown as ArticleLean);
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

export async function updateArticle(id: string, raw: unknown): Promise<ArticleAdminDTO> {
  const objectId = ensureObjectId(id);
  const input = articleInputSchema.parse(raw);
  await connectDB();

  const existing = (await ArticleModel.findById(objectId).lean()) as unknown as ArticleLean | null;
  if (!existing) throw notFoundError("Article");
  await assertCategoryExists("article", input.categorySlug);
  if (input.status === "published") assertArticlePublishable(input);

  const slugChanged = input.slug !== existing.slug;
  if (slugChanged) await assertSlugAvailable(ArticleModel, input.slug, existing._id);

  const previousSlugs = slugChanged
    ? mergeSlugHistory(existing.previousSlugs, existing.slug, input.slug)
    : (existing.previousSlugs ?? []);
  const metrics = computeMetrics(input.content);
  const now = new Date();

  try {
    const updated = (await ArticleModel.findByIdAndUpdate(
      objectId,
      {
        $set: {
          title: input.title,
          slug: input.slug,
          previousSlugs,
          excerpt: input.excerpt,
          categorySlug: input.categorySlug,
          tags: input.tags,
          coverImage: input.coverImage,
          content: input.content,
          wordCount: metrics.wordCount,
          readingTimeMinutes: metrics.readingTimeMinutes,
          featured: input.featured,
          status: input.status,
          publishedAt: resolvePublishedAt(existing.publishedAt, input.status, now),
          isSample: input.isSample,
          needsReview: input.needsReview,
          seo: input.seo,
        },
      },
      { returnDocument: "after", runValidators: true },
    ).lean()) as unknown as ArticleLean | null;
    if (!updated) throw notFoundError("Article");

    if (slugChanged) {
      await ArticleModel.updateMany(
        { _id: mongoose.trusted({ $ne: objectId }), previousSlugs: input.slug },
        { $pull: { previousSlugs: input.slug } },
      );
    }

    invalidateArticleCaches([existing.slug, updated.slug]);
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

export async function deleteArticle(id: string): Promise<{ id: string; slug: string }> {
  const objectId = ensureObjectId(id);
  await connectDB();
  const deleted = (await ArticleModel.findByIdAndDelete(
    objectId,
  ).lean()) as unknown as ArticleLean | null;
  if (!deleted) throw notFoundError("Article");
  invalidateArticleCaches([deleted.slug]);
  return { id: objectId.toString(), slug: deleted.slug };
}

/** Admin list: every article regardless of status, newest-edited first. */
export async function listAdminArticles(): Promise<ArticleAdminDTO[]> {
  await connectDB();
  const docs = (await ArticleModel.find()
    .sort({ updatedAt: -1 })
    .lean()) as unknown as ArticleLean[];
  return docs.map(toAdminDTO);
}

/** Admin-only lookup returning all statuses. */
export async function getAdminArticleById(id: string): Promise<ArticleAdminDTO | null> {
  const objectId = ensureObjectId(id);
  await connectDB();
  const doc = (await ArticleModel.findById(objectId).lean()) as unknown as ArticleLean | null;
  return doc ? toAdminDTO(doc) : null;
}
