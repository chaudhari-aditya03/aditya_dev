import "server-only";
import { CACHE_TAGS, cacheTag, cachedPublic } from "@/lib/cache";
import type { Paginated, SlugResolution } from "@/types/common";
import {
  getPublishedProjectBySlug,
  listPublishedProjectSlugs,
  listPublishedProjectTechStack,
  listPublishedProjects,
} from "./project.service";
import type { ProjectDetailDTO, ProjectSummaryDTO } from "./project.types";

/** Cached public project explorer page (tag: `projects`). */
export async function getPublishedProjects(
  filters: Record<string, unknown> = {},
): Promise<Paginated<ProjectSummaryDTO>> {
  const key = [
    "projects",
    "list",
    String(filters.q ?? ""),
    String(filters.category ?? "all"),
    String(filters.tech ?? "all"),
    String(filters.stage ?? "all"),
    String(filters.sort ?? "featured"),
    String(filters.view ?? "grid"),
    String(Array.isArray(filters.page) ? filters.page[0] : (filters.page ?? "1")),
  ];
  return cachedPublic(key, [CACHE_TAGS.projects], () => listPublishedProjects(filters));
}

/** Cached published project slugs for static params and sitemap generation. */
export async function getPublishedProjectSlugs(): Promise<string[]> {
  return cachedPublic(["projects", "slugs"], [CACHE_TAGS.projects], () =>
    listPublishedProjectSlugs(),
  );
}

/** Cached distinct technology list for project filter controls. */
export async function getProjectTechOptions(): Promise<string[]> {
  return cachedPublic(["projects", "tech-options"], [CACHE_TAGS.projects], () =>
    listPublishedProjectTechStack(),
  );
}

/** Cached public project detail with previous-slug redirect resolution. */
export async function getProjectBySlug(slug: string): Promise<SlugResolution<ProjectDetailDTO>> {
  const normalized = slug.trim().toLowerCase();
  return cachedPublic(
    ["projects", "detail", normalized],
    [CACHE_TAGS.projects, cacheTag.project(normalized)],
    () => getPublishedProjectBySlug(normalized),
  );
}

/** Cached homepage showcase list: featured projects first, then remaining published. */
export async function getShowcaseProjects(limit = 6): Promise<ProjectSummaryDTO[]> {
  const safeLimit = Math.min(Math.max(1, Math.trunc(limit)), 12);
  return cachedPublic(
    ["projects", "showcase", String(safeLimit)],
    [CACHE_TAGS.projects],
    async () => (await listPublishedProjects({ sort: "featured" })).items.slice(0, safeLimit),
  );
}

/**
 * Verified (non-sample, non-needsReview) published projects in active stages.
 * Powers the NOW BUILDING micro-card; empty when no verified records exist.
 */
export async function getVerifiedInProgressProjects(limit = 1): Promise<ProjectSummaryDTO[]> {
  const safeLimit = Math.min(Math.max(1, Math.trunc(limit)), 4);
  return cachedPublic(
    ["projects", "verified-in-progress", String(safeLimit)],
    [CACHE_TAGS.projects],
    async () =>
      (
        await listPublishedProjects(
          {},
          { verifiedOnly: true, stages: ["in-progress", "maintained"], limit: safeLimit },
        )
      ).items,
  );
}

/** Cached featured projects for the homepage showcase. */
export async function getFeaturedProjects(limit = 3): Promise<ProjectSummaryDTO[]> {
  const safeLimit = Math.min(Math.max(1, Math.trunc(limit)), 6);
  return cachedPublic(
    ["projects", "featured", String(safeLimit)],
    [CACHE_TAGS.projects],
    async () => (await listPublishedProjects({}, { featuredOnly: true, limit: safeLimit })).items,
  );
}
