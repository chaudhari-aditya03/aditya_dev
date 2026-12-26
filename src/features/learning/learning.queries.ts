import "server-only";
import { CACHE_TAGS, cacheTag, cachedPublic } from "@/lib/cache";
import type { Paginated, SlugResolution } from "@/types/common";
import type { LearningKind } from "./learning.types";
import {
  getPublishedLearningResourceBySlug,
  listPublishedLearningResources,
} from "./learning.service";
import type { LearningResourceDetailDTO, LearningResourceSummaryDTO } from "./learning.types";

/** Cached public learning hub listing (tag: `learning`). */
export async function getPublishedLearningResources(
  filters: Record<string, unknown> = {},
): Promise<Paginated<LearningResourceSummaryDTO>> {
  const key = [
    "learning",
    "list",
    String(filters.q ?? ""),
    String(filters.category ?? "all"),
    String(filters.kind ?? "all"),
    String(filters.difficulty ?? "all"),
    String(filters.sort ?? "newest"),
    String(Array.isArray(filters.page) ? filters.page[0] : (filters.page ?? "1")),
  ];
  return cachedPublic(key, [CACHE_TAGS.learning], () => listPublishedLearningResources(filters));
}

/** Cached public learning resource detail with previous-slug redirects. */
export async function getLearningResourceBySlug(
  slug: string,
): Promise<SlugResolution<LearningResourceDetailDTO>> {
  const normalized = slug.trim().toLowerCase();
  return cachedPublic(
    ["learning", "detail", normalized],
    [CACHE_TAGS.learning, cacheTag.resource(normalized)],
    () => getPublishedLearningResourceBySlug(normalized),
  );
}

/** Cached published roadmaps (learning hub "roadmaps" section). */
export async function getLearningRoadmaps(limit = 6): Promise<LearningResourceSummaryDTO[]> {
  const safeLimit = Math.min(Math.max(1, Math.trunc(limit)), 24);
  return cachedPublic(
    ["learning", "roadmaps", String(safeLimit)],
    [CACHE_TAGS.learning],
    async () =>
      (
        await listPublishedLearningResources(
          {},
          { kind: "roadmap" as LearningKind, limit: safeLimit },
        )
      ).items,
  );
}

/** Cached published learning slugs for static params. */
export async function getPublishedLearningSlugs(): Promise<string[]> {
  return cachedPublic(["learning", "slugs"], [CACHE_TAGS.learning], async () =>
    (await listPublishedLearningResources({}, { limit: 100 })).items.map((item) => item.slug),
  );
}
