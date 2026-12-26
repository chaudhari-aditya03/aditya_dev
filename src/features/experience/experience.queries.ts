import "server-only";
import { CACHE_TAGS, cachedPublic } from "@/lib/cache";
import { listVisibleExperience, type ExperienceDTO } from "./experience.service";

/** Cached public experience timeline (tag: `experience`). */
export async function getPublicExperience(): Promise<ExperienceDTO[]> {
  return cachedPublic(["experience", "visible"], [CACHE_TAGS.experience], listVisibleExperience);
}
