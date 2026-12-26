import "server-only";
import { CACHE_TAGS, cachedPublic } from "@/lib/cache";
import { getProfile, type ProfileDTO } from "./profile.service";

/** Cached public profile read (tag: `profile`). */
export async function getPublicProfile(): Promise<ProfileDTO | null> {
  return cachedPublic(["profile", "main"], [CACHE_TAGS.profile], getProfile);
}
