import "server-only";
import { CACHE_TAGS, cachedPublic } from "@/lib/cache";
import { getSiteSettings, type SiteSettingsDTO } from "./settings.service";

/** Cached public site settings (visible stats/focus areas only; tag: `settings`). */
export async function getPublicSettings(): Promise<SiteSettingsDTO | null> {
  return cachedPublic(["settings", "main"], [CACHE_TAGS.settings], () => getSiteSettings());
}
