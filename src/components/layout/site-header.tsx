import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { CACHE_TAGS } from "@/lib/cache";
import { getPublicProfile } from "@/features/profile/profile.queries";
import { getPublicSettings } from "@/features/settings/settings.queries";
import { resolveAvailability } from "@/features/settings/availability";
import { SiteHeaderView } from "./site-header-view";

/**
 * Public header data (cached): profile + availability. Kept as its own cached
 * component so the shell chrome can sit in the static shell without blocking.
 */
export async function SiteHeader() {
  "use cache";
  cacheLife("hours");
  cacheTag(CACHE_TAGS.profile, CACHE_TAGS.settings);

  const [profile, settings] = await Promise.all([getPublicProfile(), getPublicSettings()]);
  const availability = resolveAvailability(settings);

  return (
    <SiteHeaderView
      profile={profile ? { fullName: profile.fullName, avatarUrl: profile.avatarUrl } : null}
      availability={availability}
    />
  );
}
