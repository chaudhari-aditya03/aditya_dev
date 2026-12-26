import type { Metadata } from "next";
import { notFound, permanentRedirect } from "next/navigation";
import { categoryLabel } from "@/config/labels";
import { SITE_OWNER } from "@/lib/constants";
import { breadcrumbJsonLd, buildPageMetadata, projectJsonLd, serializeJsonLd } from "@/lib/seo";
import { isSafePublicUrl } from "@/lib/url";
import { getVisibleCategories } from "@/features/taxonomy/taxonomy.queries";
import {
  getExperimentBySlug,
  getPublishedExperiments,
  getPublishedExperimentSlugs,
} from "@/features/experiments/experiment.queries";
import { ExperimentDetailView } from "@/components/lab/experiment-detail-view";

export const instant = false;

type ExperimentPageProps = {
  params: Promise<{ slug: string }>;
};

export async function generateStaticParams() {
  const slugs = await getPublishedExperimentSlugs();
  return slugs.map((slug) => ({ slug }));
}

function httpLinks(links: Array<string | null>): string[] {
  return links.filter(
    (link): link is string =>
      typeof link === "string" && isSafePublicUrl(link) && /^https?:\/\//i.test(link.trim()),
  );
}

export async function generateMetadata({ params }: ExperimentPageProps): Promise<Metadata> {
  const { slug } = await params;
  const resolution = await getExperimentBySlug(slug);

  if (resolution.status === "not_found") {
    return { title: "Experiment not found", robots: { index: false, follow: false } };
  }
  if (resolution.status === "redirect") {
    return { title: "Redirecting to experiment", robots: { index: false, follow: true } };
  }

  const experiment = resolution.data;
  const seo = experiment.seo;
  const title = seo.title?.trim() || `${experiment.title} — Lab experiment`;
  const description = seo.description?.trim() || experiment.summary;
  const image = seo.ogImageUrl?.trim() || experiment.thumbnail?.url || undefined;

  return buildPageMetadata({
    title,
    description,
    path: `/lab/experiments/${experiment.slug}`,
    image,
    noIndex: seo.noIndex || experiment.noIndex || experiment.isSample,
    keywords: [...experiment.tags, ...experiment.techStack].slice(0, 14),
  });
}

/**
 * `/lab/experiments/[slug]` — experiment page with its allow-listed demo
 * (Easing Lab / Contrast Check) or honest write-up card. Previous slugs
 * permanently redirect; unknown slugs 404.
 */
export default async function ExperimentDetailPage({ params }: ExperimentPageProps) {
  const { slug } = await params;
  const resolution = await getExperimentBySlug(slug);

  if (resolution.status === "not_found") notFound();
  if (resolution.status === "redirect") permanentRedirect(`/lab/experiments/${resolution.toSlug}`);

  const experiment = resolution.data;
  const categories = await getVisibleCategories("experiment");
  const categoryName = categoryLabel(categories, experiment.categorySlug);

  const list = await getPublishedExperiments({ category: experiment.categorySlug });
  const related = list.items
    .filter((item) => item.id !== experiment.id)
    .slice(0, 3)
    .map((item) => ({ ...item, categoryName: categoryLabel(categories, item.categorySlug) }));

  const jsonLd = projectJsonLd({
    title: experiment.title,
    description: experiment.seo.description?.trim() || experiment.summary,
    slug: experiment.slug,
    image: experiment.seo.ogImageUrl?.trim() || experiment.thumbnail?.url || null,
    datePublished: experiment.publishedAt,
    dateModified: experiment.updatedAt,
    keywords: [...experiment.tags, ...experiment.techStack],
    authorName: SITE_OWNER,
    links: httpLinks([experiment.externalDemoUrl, experiment.repoUrl]),
  });

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: serializeJsonLd(jsonLd) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: serializeJsonLd(
            breadcrumbJsonLd([
              { name: "Home", path: "/" },
              { name: "Lab", path: "/lab" },
              { name: experiment.title, path: `/lab/experiments/${experiment.slug}` },
            ]),
          ),
        }}
      />
      <ExperimentDetailView
        experiment={experiment}
        categoryName={categoryName}
        categories={categories}
        related={related}
      />
    </>
  );
}
