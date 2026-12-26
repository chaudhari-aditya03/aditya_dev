import "server-only";
import { CACHE_TAGS, cachedPublic } from "@/lib/cache";
import { listVisibleEducation, type EducationDTO } from "./education.service";

/** Cached public education timeline (tag: `education`). */
export async function getPublicEducation(): Promise<EducationDTO[]> {
  return cachedPublic(["education", "visible"], [CACHE_TAGS.education], listVisibleEducation);
}
