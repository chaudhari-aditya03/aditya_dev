/**
 * Public read caching and invalidation boundary.
 *
 * Uses Next 16's `unstable_cache` against the installed cache-components setup,
 * with an explicit tag vocabulary owned by `src/lib/cache`. Pages and features
 * never import `next/cache` directly. In Vitest (`NODE_ENV=test`) caching is
 * bypassed so services can be tested without a Next request store.
 */
import "server-only";
import { revalidatePath, revalidateTag, unstable_cache } from "next/cache";

export const CACHE_TAGS = {
  settings: "settings",
  profile: "profile",
  projects: "projects",
  skills: "skills",
  experience: "experience",
  education: "education",
  activities: "activities",
  learning: "learning",
  articles: "articles",
  experiments: "experiments",
  opportunities: "opportunities",
  taxonomy: "taxonomy",
  socialLinks: "social-links",
} as const;

export type CacheTag = (typeof CACHE_TAGS)[keyof typeof CACHE_TAGS];

/** Per-slug tags for routable content (e.g., `project:ecomax-ecare-crm`). */
export const cacheTag = {
  project: (slug: string) => `project:${slug}`,
  article: (slug: string) => `article:${slug}`,
  resource: (slug: string) => `resource:${slug}`,
  experiment: (slug: string) => `experiment:${slug}`,
} as const;

/** Safety revalidation window for cached public reads (5 minutes). */
export const PUBLIC_CACHE_REVALIDATE_SECONDS = 300;

export interface CachedPublicOptions {
  revalidate?: number;
}

function isTestRuntime(): boolean {
  return process.env.NODE_ENV === "test" || Boolean(process.env.VITEST);
}

/**
 * Wrap a serializable public read with tag-based caching.
 * `keyParts` must include every input that changes the result.
 */
export async function cachedPublic<T>(
  keyParts: readonly string[],
  tags: readonly string[],
  fn: () => Promise<T>,
  options: CachedPublicOptions = {},
): Promise<T> {
  if (keyParts.length === 0) throw new Error("cachedPublic requires at least one key part");
  if (tags.length === 0) throw new Error("cachedPublic requires at least one cache tag");

  if (isTestRuntime()) return fn();

  const revalidate = options.revalidate ?? PUBLIC_CACHE_REVALIDATE_SECONDS;
  if (!Number.isFinite(revalidate) || revalidate <= 0) {
    throw new Error("cachedPublic revalidate must be a positive number of seconds");
  }

  const cached = unstable_cache(fn, [...keyParts], { tags: [...tags], revalidate });
  return cached();
}

/**
 * Invalidate public cache tags/paths after an admin mutation.
 * Call only from Server Actions and Route Handlers (never during render).
 */
export function invalidateContent(tags: readonly string[], paths: readonly string[] = []): void {
  if (isTestRuntime()) return;

  for (const tag of new Set(tags)) {
    // "max" is the Next 16 recommended profile for immediate tag expiration.
    revalidateTag(tag, "max");
  }
  for (const path of new Set(paths)) {
    revalidatePath(path);
  }
}
