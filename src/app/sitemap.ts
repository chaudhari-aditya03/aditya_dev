import type { MetadataRoute } from "next";
import { absoluteUrl, isIndexingAllowed } from "@/lib/seo";
import { getPublishedProjects } from "@/features/projects/project.queries";
import { getPublishedArticles } from "@/features/articles/article.queries";
import { getPublishedLearningResources } from "@/features/learning/learning.queries";
import { getPublishedExperiments } from "@/features/experiments/experiment.queries";

const STATIC_ROUTES = [
  "/",
  "/about",
  "/projects",
  "/lab",
  "/learning",
  "/journal",
  "/collaborate",
  "/contact",
] as const;

/**
 * Sitemap: static routes plus published, non-sample, indexable detail pages.
 * Empty while `ALLOW_INDEXING=false` (staging/demo builds stay out of indexes).
 */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  if (!isIndexingAllowed()) return [];

  const [projects, articles, learning, experiments] = await Promise.all([
    getPublishedProjects({}),
    getPublishedArticles({}),
    getPublishedLearningResources({}),
    getPublishedExperiments({}),
  ]);

  const entries: MetadataRoute.Sitemap = STATIC_ROUTES.map((path) => ({
    url: absoluteUrl(path),
    changeFrequency: path === "/" ? "weekly" : "monthly",
    priority: path === "/" ? 1 : path === "/projects" ? 0.9 : 0.7,
  }));

  const push = (
    prefix: string,
    items: Array<{
      slug: string;
      isSample: boolean;
      noIndex: boolean;
      updatedAt?: string | null;
      publishedAt?: string | null;
    }>,
  ) => {
    for (const item of items) {
      if (item.isSample || item.noIndex) continue;
      const lastModified = item.updatedAt ?? item.publishedAt ?? undefined;
      entries.push({
        url: absoluteUrl(`${prefix}/${item.slug}`),
        ...(lastModified ? { lastModified: new Date(lastModified) } : {}),
        changeFrequency: "monthly",
        priority: 0.8,
      });
    }
  };

  push("/projects", projects.items);
  push("/journal", articles.items);
  push("/learning", learning.items);
  push("/lab/experiments", experiments.items);

  return entries;
}
