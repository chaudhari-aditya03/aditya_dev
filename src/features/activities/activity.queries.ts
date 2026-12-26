import "server-only";
import { CACHE_TAGS, cachedPublic } from "@/lib/cache";
import type { Paginated } from "@/types/common";
import { listPublishedActivities } from "./activity.service";
import type { ActivityDTO } from "./activity.types";

/** Cached public activity timeline page (tag: `activities`). */
export async function getPublishedActivities(
  filters: Record<string, unknown> = {},
): Promise<Paginated<ActivityDTO>> {
  const key = [
    "activities",
    "list",
    String(filters.category ?? "all"),
    String(Array.isArray(filters.page) ? filters.page[0] : (filters.page ?? "1")),
  ];
  return cachedPublic(key, [CACHE_TAGS.activities], () => listPublishedActivities(filters));
}

/** Most recent verified (non-sample, non-needsReview) activity records. */
export async function getVerifiedRecentActivities(limit = 1): Promise<ActivityDTO[]> {
  const safeLimit = Math.min(Math.max(1, Math.trunc(limit)), 4);
  return cachedPublic(
    ["activities", "verified-recent", String(safeLimit)],
    [CACHE_TAGS.activities],
    async () => (await listPublishedActivities({}, { limit: safeLimit, verifiedOnly: true })).items,
  );
}

/** Cached recent activity items for the homepage timeline. */
export async function getRecentActivities(limit = 5): Promise<ActivityDTO[]> {
  const safeLimit = Math.min(Math.max(1, Math.trunc(limit)), 12);
  return cachedPublic(
    ["activities", "recent", String(safeLimit)],
    [CACHE_TAGS.activities],
    async () => (await listPublishedActivities({}, { limit: safeLimit })).items,
  );
}
