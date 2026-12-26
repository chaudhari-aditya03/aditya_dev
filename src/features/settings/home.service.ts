import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { CACHE_TAGS } from "@/lib/cache";
import { getPublishedArticles } from "@/features/articles/article.queries";
import type { ArticleSummaryDTO } from "@/features/articles/article.types";
import {
  getPublishedExperiments,
  getFeaturedExperiments,
} from "@/features/experiments/experiment.queries";
import type { ExperimentSummaryDTO } from "@/features/experiments/experiment.types";
import {
  getPublishedLearningResources,
  getLearningRoadmaps,
} from "@/features/learning/learning.queries";
import type { LearningResourceSummaryDTO } from "@/features/learning/learning.types";
import {
  getRecentActivities,
  getVerifiedRecentActivities,
} from "@/features/activities/activity.queries";
import type { ActivityDTO } from "@/features/activities/activity.types";
import { getPublishedOpportunities } from "@/features/collaboration/collaboration.queries";
import type { CollaborationOpportunityDTO } from "@/features/collaboration/collaboration.types";
import { getPublicProfile } from "@/features/profile/profile.queries";
import type { ProfileDTO } from "@/features/profile/profile.service";
import {
  getPublishedProjects,
  getShowcaseProjects,
  getVerifiedInProgressProjects,
} from "@/features/projects/project.queries";
import type { ProjectStage, ProjectSummaryDTO } from "@/features/projects/project.types";
import { getPublicSkills } from "@/features/skills/skill.queries";
import type { SkillDTO } from "@/features/skills/skill.service";
import { getPublicExperience } from "@/features/experience/experience.queries";
import type { ExperienceDTO } from "@/features/experience/experience.service";
import { getPublicEducation } from "@/features/education/education.queries";
import type { EducationDTO } from "@/features/education/education.service";
import { getPublicSocialLinks } from "@/features/social-links/social-link.queries";
import type { PublicSocialLinkDTO } from "@/features/social-links/social-link.service";
import { getVisibleCategories } from "@/features/taxonomy/taxonomy.queries";
import type { CategoryDTO } from "@/features/taxonomy/taxonomy.service";
import type { ImageRefDTO } from "@/types/common";
import { getPublicSettings } from "./settings.queries";
import type { SiteSettingsDTO } from "./settings.service";

/**
 * Verified in-progress work for the NOW BUILDING micro-card.
 * Only published projects/activities that are neither sample nor needsReview
 * may appear here — never inferred or invented progress.
 */
export type NowBuildingDTO =
  | {
      kind: "project";
      title: string;
      slug: string;
      href: string;
      stage: ProjectStage;
      thumbnail: ImageRefDTO | null;
    }
  | {
      kind: "activity";
      title: string;
      href: string | null;
      occurredAt: string;
    };

export interface HomeCategories {
  projects: CategoryDTO[];
  learning: CategoryDTO[];
  experiments: CategoryDTO[];
  skills: CategoryDTO[];
  collaboration: CategoryDTO[];
  articles: CategoryDTO[];
  activities: CategoryDTO[];
}

export interface HomeData {
  settings: SiteSettingsDTO | null;
  profile: ProfileDTO | null;
  featuredProjects: ProjectSummaryDTO[];
  showcaseProjects: ProjectSummaryDTO[];
  latestArticles: ArticleSummaryDTO[];
  socialLinks: PublicSocialLinkDTO[];
  skills: SkillDTO[];
  experience: ExperienceDTO[];
  education: EducationDTO[];
  activities: ActivityDTO[];
  learningResources: LearningResourceSummaryDTO[];
  roadmaps: LearningResourceSummaryDTO[];
  experiments: ExperimentSummaryDTO[];
  featuredExperiments: ExperimentSummaryDTO[];
  opportunities: CollaborationOpportunityDTO[];
  categories: HomeCategories;
  nowBuilding: NowBuildingDTO | null;
}

export interface GetHomeDataOptions {
  featuredProjectLimit?: number;
  showcaseProjectLimit?: number;
  articleLimit?: number;
  activityLimit?: number;
  learningLimit?: number;
  experimentLimit?: number;
  opportunityLimit?: number;
}

const clamp = (value: number | undefined, fallback: number, min: number, max: number): number => {
  const resolved = value === undefined || !Number.isFinite(value) ? fallback : Math.trunc(value);
  return Math.min(Math.max(min, resolved), max);
};

/**
 * Verified "currently building" signal:
 * 1) latest verified published project in an active stage (in-progress / maintained)
 * 2) otherwise the latest verified published activity record (no project claim)
 * 3) otherwise null — the micro-card stays hidden.
 */
export async function getNowBuilding(): Promise<NowBuildingDTO | null> {
  const verifiedProjects = await getVerifiedInProgressProjects(1);
  const project = verifiedProjects[0];
  if (project) {
    return {
      kind: "project",
      title: project.title,
      slug: project.slug,
      href: `/projects/${project.slug}`,
      stage: project.stage,
      thumbnail: project.thumbnail,
    };
  }

  const verifiedActivities = await getVerifiedRecentActivities(1);
  const activity = verifiedActivities[0];
  if (activity) {
    return {
      kind: "activity",
      title: activity.title,
      href: activity.link?.href ?? null,
      occurredAt: activity.occurredAt,
    };
  }

  return null;
}

/**
 * Static-shell homepage aggregate. `"use cache"` keeps the hero identity,
 * terminal session, project previews, and every section in the prerendered
 * HTML (content-complete without JS); tagged invalidation still runs through
 * the underlying `cachedPublic` readers.
 */
export async function getCachedHomeData(options: GetHomeDataOptions = {}): Promise<HomeData> {
  "use cache";
  cacheLife("hours");
  cacheTag(
    CACHE_TAGS.settings,
    CACHE_TAGS.profile,
    CACHE_TAGS.projects,
    CACHE_TAGS.articles,
    CACHE_TAGS.skills,
    CACHE_TAGS.experience,
    CACHE_TAGS.education,
    CACHE_TAGS.activities,
    CACHE_TAGS.learning,
    CACHE_TAGS.experiments,
    CACHE_TAGS.opportunities,
    CACHE_TAGS.socialLinks,
    CACHE_TAGS.taxonomy,
  );

  return getHomeData(options);
}

/**
 * Aggregate serializable data for the homepage. Each read is individually
 * cached with its own feature tag; this function only fans out in parallel
 * after a single connection and returns plain DTOs. Failures propagate so the
 * route-level error boundary can show a retry state.
 */
export async function getHomeData(options: GetHomeDataOptions = {}): Promise<HomeData> {
  const featuredProjectLimit = clamp(options.featuredProjectLimit, 3, 1, 6);
  const showcaseProjectLimit = clamp(options.showcaseProjectLimit, 6, 1, 6);
  const articleLimit = clamp(options.articleLimit, 3, 1, 9);
  const activityLimit = clamp(options.activityLimit, 6, 1, 12);
  const learningLimit = clamp(options.learningLimit, 9, 1, 24);
  const experimentLimit = clamp(options.experimentLimit, 3, 1, 6);
  const opportunityLimit = clamp(options.opportunityLimit, 3, 1, 6);

  const [
    settings,
    profile,
    projectsPage,
    showcaseProjects,
    articlesPage,
    socialLinks,
    skills,
    experience,
    education,
    activities,
    learningPage,
    roadmaps,
    experimentsPage,
    featuredExperiments,
    opportunitiesPage,
    projectCategories,
    learningCategories,
    experimentCategories,
    skillCategories,
    collaborationCategories,
    articleCategories,
    activityCategories,
    nowBuilding,
  ] = await Promise.all([
    getPublicSettings(),
    getPublicProfile(),
    getPublishedProjects({ sort: "featured" }),
    getShowcaseProjects(showcaseProjectLimit),
    getPublishedArticles({ sort: "newest" }),
    getPublicSocialLinks(),
    getPublicSkills(),
    getPublicExperience(),
    getPublicEducation(),
    getRecentActivities(activityLimit),
    getPublishedLearningResources({ sort: "newest" }),
    getLearningRoadmaps(4),
    getPublishedExperiments({ sort: "order" }),
    getFeaturedExperiments(3),
    getPublishedOpportunities({}),
    getVisibleCategories("project"),
    getVisibleCategories("learning"),
    getVisibleCategories("experiment"),
    getVisibleCategories("skill"),
    getVisibleCategories("collaboration"),
    getVisibleCategories("article"),
    getVisibleCategories("activity"),
    getNowBuilding(),
  ]);

  return {
    settings,
    profile,
    featuredProjects: projectsPage.items.slice(0, featuredProjectLimit),
    showcaseProjects: showcaseProjects.slice(0, showcaseProjectLimit),
    latestArticles: articlesPage.items.slice(0, articleLimit),
    socialLinks,
    skills,
    experience,
    education,
    activities,
    learningResources: learningPage.items.slice(0, learningLimit),
    roadmaps,
    experiments: experimentsPage.items.slice(0, experimentLimit),
    featuredExperiments,
    opportunities: opportunitiesPage.items.slice(0, opportunityLimit),
    categories: {
      projects: projectCategories,
      learning: learningCategories,
      experiments: experimentCategories,
      skills: skillCategories,
      collaboration: collaborationCategories,
      articles: articleCategories,
      activities: activityCategories,
    },
    nowBuilding,
  };
}
