import "server-only";
import { CACHE_TAGS, cachedPublic } from "@/lib/cache";
import { listVisibleSocialLinks, type PublicSocialLinkDTO } from "./social-link.service";

/** Cached public social links (tag: `social-links`). */
export async function getPublicSocialLinks(): Promise<PublicSocialLinkDTO[]> {
  return cachedPublic(
    ["social-links", "visible"],
    [CACHE_TAGS.socialLinks],
    listVisibleSocialLinks,
  );
}
