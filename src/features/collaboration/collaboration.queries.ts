import "server-only";
import { CACHE_TAGS, cachedPublic } from "@/lib/cache";
import type { Paginated, SlugResolution } from "@/types/common";
import { getPublishedOpportunityBySlug, listPublishedOpportunities } from "./collaboration.service";
import type { CollaborationOpportunityDTO } from "./collaboration.types";

/** Cached public collaboration opportunities listing (tag: `opportunities`). */
export async function getPublishedOpportunities(
  filters: Record<string, unknown> = {},
): Promise<Paginated<CollaborationOpportunityDTO>> {
  const key = [
    "opportunities",
    "list",
    String(filters.category ?? "all"),
    String(filters.progress ?? "all"),
    String(Array.isArray(filters.page) ? filters.page[0] : (filters.page ?? "1")),
  ];
  return cachedPublic(key, [CACHE_TAGS.opportunities], () => listPublishedOpportunities(filters));
}

/** Cached public opportunity detail. */
export async function getOpportunityBySlug(
  slug: string,
): Promise<SlugResolution<CollaborationOpportunityDTO>> {
  const normalized = slug.trim().toLowerCase();
  return cachedPublic(["opportunities", "detail", normalized], [CACHE_TAGS.opportunities], () =>
    getPublishedOpportunityBySlug(normalized),
  );
}
