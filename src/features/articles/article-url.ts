import type { ArticleFilters } from "./article.schema";

/**
 * Unknown journal categories/tags fall back to `all` instead of producing a
 * silently empty index (mirrors the project/learning explorers).
 */
export function normalizeJournalFilters(
  filters: ArticleFilters,
  options: { categories: readonly string[]; tags: readonly string[] },
): ArticleFilters {
  const category =
    filters.category !== "all" && options.categories.includes(filters.category)
      ? filters.category
      : "all";
  const tag = filters.tag !== "all" && options.tags.includes(filters.tag) ? filters.tag : "all";
  return { ...filters, category, tag };
}
