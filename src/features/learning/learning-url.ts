import type { LearningFilters } from "./learning.schema";

/**
 * Unknown learning categories fall back to `all` instead of producing a
 * silently empty hub (mirrors the project explorer behavior).
 */
export function normalizeExplorerFilters(
  filters: LearningFilters,
  options: { categories: readonly string[] },
): LearningFilters {
  const category =
    filters.category !== "all" && options.categories.includes(filters.category)
      ? filters.category
      : "all";
  return { ...filters, category };
}
