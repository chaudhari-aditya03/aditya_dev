import "server-only";
import { categoryLabel } from "@/config/labels";
import { listPublishedProjects } from "@/features/projects/project.service";
import { listPublishedArticles } from "@/features/articles/article.service";
import { listPublishedLearningResources } from "@/features/learning/learning.service";
import { listPublishedExperiments } from "@/features/experiments/experiment.service";
import { getVisibleCategories } from "@/features/taxonomy/taxonomy.queries";
import { LEARNING_KIND_LABELS, PROJECT_STAGE_LABELS } from "@/config/labels";

export type SearchResultKind = "project" | "article" | "learning" | "experiment";

export interface SearchResultDTO {
  kind: SearchResultKind;
  title: string;
  href: string;
  meta: string;
  isSample: boolean;
}

/**
 * Public content search across published projects, journal entries, learning
 * resources, and lab experiments. Sample content stays labelled and only
 * published records are ever returned. Callers are responsible for rate limits.
 */
export async function searchPublicContent(query: string): Promise<SearchResultDTO[]> {
  const [
    projects,
    articles,
    learning,
    experiments,
    projectCategories,
    articleCategories,
    learningCategories,
    experimentCategories,
  ] = await Promise.all([
    listPublishedProjects({ q: query }, { limit: 4 }),
    listPublishedArticles({ q: query, sort: "newest" }, { limit: 3 }),
    listPublishedLearningResources({ q: query }, { limit: 4 }),
    listPublishedExperiments({ q: query }, { limit: 3 }),
    getVisibleCategories("project"),
    getVisibleCategories("article"),
    getVisibleCategories("learning"),
    getVisibleCategories("experiment"),
  ]);

  const results: SearchResultDTO[] = [];

  for (const project of projects.items) {
    results.push({
      kind: "project",
      title: project.title,
      href: `/projects/${project.slug}`,
      meta: `${categoryLabel(projectCategories, project.categorySlug)} · ${PROJECT_STAGE_LABELS[project.stage]}`,
      isSample: project.isSample,
    });
  }

  for (const article of articles.items) {
    results.push({
      kind: "article",
      title: article.title,
      href: `/journal/${article.slug}`,
      meta: `${categoryLabel(articleCategories, article.categorySlug)} · ${article.readingTimeMinutes} min read`,
      isSample: article.isSample,
    });
  }

  for (const resource of learning.items) {
    results.push({
      kind: "learning",
      title: resource.title,
      href: `/learning/${resource.slug}`,
      meta: `${LEARNING_KIND_LABELS[resource.kind]} · ${categoryLabel(learningCategories, resource.categorySlug)} · ${resource.estimatedReadMinutes} min`,
      isSample: resource.isSample,
    });
  }

  for (const experiment of experiments.items) {
    results.push({
      kind: "experiment",
      title: experiment.title,
      href: `/lab/experiments/${experiment.slug}`,
      meta: `${categoryLabel(experimentCategories, experiment.categorySlug)} · Lab experiment`,
      isSample: experiment.isSample,
    });
  }

  return results;
}
