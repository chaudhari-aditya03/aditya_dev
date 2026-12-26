import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { CACHE_TAGS } from "@/lib/cache";
import { getPublicEducation } from "@/features/education/education.queries";
import type { EducationDTO } from "@/features/education/education.service";
import { getPublicExperience } from "@/features/experience/experience.queries";
import type { ExperienceDTO } from "@/features/experience/experience.service";
import { getPublicProfile } from "@/features/profile/profile.queries";
import type { ProfileDTO } from "@/features/profile/profile.service";
import { getPublicSettings } from "@/features/settings/settings.queries";
import type { SiteSettingsDTO } from "@/features/settings/settings.service";
import { getPublicSkills } from "@/features/skills/skill.queries";
import type { SkillDTO } from "@/features/skills/skill.service";
import { getVisibleCategories } from "@/features/taxonomy/taxonomy.queries";
import type { CategoryDTO } from "@/features/taxonomy/taxonomy.service";

export interface AboutData {
  profile: ProfileDTO | null;
  settings: SiteSettingsDTO | null;
  experience: ExperienceDTO[];
  education: EducationDTO[];
  skills: SkillDTO[];
  skillCategories: CategoryDTO[];
}

/**
 * Cached `/about` aggregate: profile, story, journey, education, skills, and
 * availability settings. Tagged so profile/experience mutations refresh it.
 */
export async function getCachedAboutData(): Promise<AboutData> {
  "use cache";
  cacheLife("hours");
  cacheTag(
    CACHE_TAGS.profile,
    CACHE_TAGS.settings,
    CACHE_TAGS.experience,
    CACHE_TAGS.education,
    CACHE_TAGS.skills,
    CACHE_TAGS.taxonomy,
  );

  const [profile, settings, experience, education, skills, skillCategories] = await Promise.all([
    getPublicProfile(),
    getPublicSettings(),
    getPublicExperience(),
    getPublicEducation(),
    getPublicSkills(),
    getVisibleCategories("skill"),
  ]);

  return { profile, settings, experience, education, skills, skillCategories };
}

/** Plain data helper shared with tests and any later admin preview. */
export async function getAboutData(): Promise<AboutData> {
  const [profile, settings, experience, education, skills, skillCategories] = await Promise.all([
    getPublicProfile(),
    getPublicSettings(),
    getPublicExperience(),
    getPublicEducation(),
    getPublicSkills(),
    getVisibleCategories("skill"),
  ]);
  return { profile, settings, experience, education, skills, skillCategories };
}
