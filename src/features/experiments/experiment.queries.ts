import "server-only";
import { CACHE_TAGS, cacheTag, cachedPublic } from "@/lib/cache";
import type { Paginated, SlugResolution } from "@/types/common";
import { getPublishedExperimentBySlug, listPublishedExperiments } from "./experiment.service";
import type { ExperimentDetailDTO, ExperimentSummaryDTO } from "./experiment.types";

/** Cached public lab experiments listing (tag: `experiments`). */
export async function getPublishedExperiments(
  filters: Record<string, unknown> = {},
): Promise<Paginated<ExperimentSummaryDTO>> {
  const key = [
    "experiments",
    "list",
    String(filters.q ?? ""),
    String(filters.category ?? "all"),
    String(filters.sort ?? "order"),
    String(Array.isArray(filters.page) ? filters.page[0] : (filters.page ?? "1")),
  ];
  return cachedPublic(key, [CACHE_TAGS.experiments], () => listPublishedExperiments(filters));
}

/** Cached public experiment detail with previous-slug redirects. */
export async function getExperimentBySlug(
  slug: string,
): Promise<SlugResolution<ExperimentDetailDTO>> {
  const normalized = slug.trim().toLowerCase();
  return cachedPublic(
    ["experiments", "detail", normalized],
    [CACHE_TAGS.experiments, cacheTag.experiment(normalized)],
    () => getPublishedExperimentBySlug(normalized),
  );
}

/** Cached published experiment slugs for static params. */
export async function getPublishedExperimentSlugs(): Promise<string[]> {
  return cachedPublic(["experiments", "slugs"], [CACHE_TAGS.experiments], async () =>
    (await listPublishedExperiments({}, { limit: 100 })).items.map((item) => item.slug),
  );
}

/** Cached featured experiments for the lab/home showcase. */
export async function getFeaturedExperiments(limit = 3): Promise<ExperimentSummaryDTO[]> {
  const safeLimit = Math.min(Math.max(1, Math.trunc(limit)), 6);
  return cachedPublic(
    ["experiments", "featured", String(safeLimit)],
    [CACHE_TAGS.experiments],
    async () =>
      (await listPublishedExperiments({}, { featuredOnly: true, limit: safeLimit })).items,
  );
}
