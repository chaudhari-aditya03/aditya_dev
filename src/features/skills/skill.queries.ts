import "server-only";
import { CACHE_TAGS, cachedPublic } from "@/lib/cache";
import { listVisibleSkills, type SkillDTO } from "./skill.service";

/** Cached public skill list (tag: `skills`). */
export async function getPublicSkills(): Promise<SkillDTO[]> {
  return cachedPublic(["skills", "visible"], [CACHE_TAGS.skills], listVisibleSkills);
}
