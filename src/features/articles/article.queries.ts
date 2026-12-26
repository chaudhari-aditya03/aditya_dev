import "server-only";
import { CACHE_TAGS, cacheTag, cachedPublic } from "@/lib/cache";
import type { Paginated, SlugResolution } from "@/types/common";
import { getPublishedArticleBySlug, listPublishedArticles } from "./article.service";
import type { ArticleDetailDTO, ArticleSummaryDTO } from "./article.types";

/** Cached public journal listing (tag: `articles`). */
export async function getPublishedArticles(
  filters: Record<string, unknown> = {},
): Promise<Paginated<ArticleSummaryDTO>> {
  const key = [
    "articles",
    "list",
    String(filters.q ?? ""),
    String(filters.category ?? "all"),
    String(filters.tag ?? "all"),
    String(filters.sort ?? "newest"),
    String(Array.isArray(filters.page) ? filters.page[0] : (filters.page ?? "1")),
  ];
  return cachedPublic(key, [CACHE_TAGS.articles], () => listPublishedArticles(filters));
}

/** Cached public article detail with previous-slug redirects. */
export async function getArticleBySlug(slug: string): Promise<SlugResolution<ArticleDetailDTO>> {
  const normalized = slug.trim().toLowerCase();
  return cachedPublic(
    ["articles", "detail", normalized],
    [CACHE_TAGS.articles, cacheTag.article(normalized)],
    () => getPublishedArticleBySlug(normalized),
  );
}

/** Cached latest published articles (journal previews + homepage). */
export async function getLatestArticles(limit = 3): Promise<ArticleSummaryDTO[]> {
  const safeLimit = Math.min(Math.max(1, Math.trunc(limit)), 9);
  return cachedPublic(
    ["articles", "latest", String(safeLimit)],
    [CACHE_TAGS.articles],
    async () => (await listPublishedArticles({}, { limit: safeLimit })).items,
  );
}

/** Cached published article slugs for static params. */
export async function getPublishedArticleSlugs(): Promise<string[]> {
  return cachedPublic(["articles", "slugs"], [CACHE_TAGS.articles], async () =>
    (await listPublishedArticles({}, { limit: 100 })).items.map((item) => item.slug),
  );
}

/** Cached distinct tags across published articles (journal tag filter). */
export async function getPublishedArticleTags(): Promise<string[]> {
  return cachedPublic(["articles", "tags"], [CACHE_TAGS.articles], async () => {
    const page = await listPublishedArticles({}, { limit: 100 });
    const tags = new Set<string>();
    for (const article of page.items) for (const tag of article.tags) tags.add(tag);
    return [...tags].sort((a, b) => a.localeCompare(b));
  });
}
