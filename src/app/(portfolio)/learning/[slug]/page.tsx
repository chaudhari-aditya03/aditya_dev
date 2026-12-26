import type { Metadata } from "next";
import { notFound, permanentRedirect } from "next/navigation";
import { categoryLabel } from "@/config/labels";
import { SITE_OWNER } from "@/lib/constants";
import { breadcrumbJsonLd, buildPageMetadata, courseJsonLd, serializeJsonLd } from "@/lib/seo";
import { getVisibleCategories } from "@/features/taxonomy/taxonomy.queries";
import {
  getLearningResourceBySlug,
  getPublishedLearningResources,
  getPublishedLearningSlugs,
} from "@/features/learning/learning.queries";
import { LearningDetailView } from "@/components/learning/learning-detail-view";

export const instant = false;

type LearningPageProps = {
  params: Promise<{ slug: string }>;
};

export async function generateStaticParams() {
  const slugs = await getPublishedLearningSlugs();
  return slugs.map((slug) => ({ slug }));
}

export async function generateMetadata({ params }: LearningPageProps): Promise<Metadata> {
  const { slug } = await params;
  const resolution = await getLearningResourceBySlug(slug);

  if (resolution.status === "not_found") {
    return { title: "Resource not found", robots: { index: false, follow: false } };
  }
  if (resolution.status === "redirect") {
    return { title: "Redirecting to resource", robots: { index: false, follow: true } };
  }

  const resource = resolution.data;
  const seo = resource.seo;
  const title = seo.title?.trim() || `${resource.title} — Learning resource`;
  const description = seo.description?.trim() || resource.summary;

  return buildPageMetadata({
    title,
    description,
    path: `/learning/${resource.slug}`,
    image: seo.ogImageUrl?.trim() || `/api/og/learning/${resource.slug}`,
    noIndex: seo.noIndex || resource.noIndex || resource.isSample,
    keywords: resource.tags.slice(0, 14),
  });
}

/**
 * `/learning/[slug]` — study note / roadmap detail. Previous slugs permanently
 * redirect; unknown slugs 404. Sample resources carry a visible banner and
 * `noindex`.
 */
export default async function LearningDetailPage({ params }: LearningPageProps) {
  const { slug } = await params;
  const resolution = await getLearningResourceBySlug(slug);

  if (resolution.status === "not_found") notFound();
  if (resolution.status === "redirect") permanentRedirect(`/learning/${resolution.toSlug}`);

  const resource = resolution.data;
  const [categories, sameCategory, latest] = await Promise.all([
    getVisibleCategories("learning"),
    getPublishedLearningResources({ category: resource.categorySlug }),
    getPublishedLearningResources({}),
  ]);

  const categoryName = categoryLabel(categories, resource.categorySlug);
  const pool = [...sameCategory.items, ...latest.items].filter((item) => item.id !== resource.id);
  const seen = new Set<string>();
  const related = pool
    .filter((item) => {
      if (seen.has(item.id)) return false;
      seen.add(item.id);
      return true;
    })
    .slice(0, 3)
    .map((item) => ({ ...item, categoryName: categoryLabel(categories, item.categorySlug) }));

  const jsonLd = courseJsonLd({
    title: resource.title,
    description: resource.seo.description?.trim() || resource.summary,
    slug: resource.slug,
    datePublished: resource.publishedAt,
    dateModified: resource.updatedAt,
    keywords: resource.tags,
    authorName: SITE_OWNER,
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
              { name: "Learning", path: "/learning" },
              { name: resource.title, path: `/learning/${resource.slug}` },
            ]),
          ),
        }}
      />
      <LearningDetailView
        resource={resource}
        categoryName={categoryName}
        categories={categories}
        related={related}
      />
    </>
  );
}
