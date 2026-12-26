import type { Metadata } from "next";
import { notFound, permanentRedirect } from "next/navigation";
import { categoryLabel } from "@/config/labels";
import { SITE_OWNER } from "@/lib/constants";
import { articleJsonLd, breadcrumbJsonLd, buildPageMetadata, serializeJsonLd } from "@/lib/seo";
import { getVisibleCategories } from "@/features/taxonomy/taxonomy.queries";
import { getPublicProfile } from "@/features/profile/profile.queries";
import {
  getArticleBySlug,
  getPublishedArticles,
  getPublishedArticleSlugs,
} from "@/features/articles/article.queries";
import { ArticleDetailView } from "@/components/journal/article-detail-view";

export const instant = false;

type ArticlePageProps = {
  params: Promise<{ slug: string }>;
};

export async function generateStaticParams() {
  const slugs = await getPublishedArticleSlugs();
  return slugs.map((slug) => ({ slug }));
}

export async function generateMetadata({ params }: ArticlePageProps): Promise<Metadata> {
  const { slug } = await params;
  const resolution = await getArticleBySlug(slug);

  if (resolution.status === "not_found") {
    return { title: "Article not found", robots: { index: false, follow: false } };
  }
  if (resolution.status === "redirect") {
    return { title: "Redirecting to article", robots: { index: false, follow: true } };
  }

  const article = resolution.data;
  const seo = article.seo;
  const title = seo.title?.trim() || `${article.title} — Journal`;
  const description = seo.description?.trim() || article.excerpt;
  const image = seo.ogImageUrl?.trim() || `/api/og/article/${article.slug}`;

  return buildPageMetadata({
    title,
    description,
    path: `/journal/${article.slug}`,
    image,
    type: "article",
    publishedTime: article.publishedAt,
    modifiedTime: article.updatedAt,
    authors: [SITE_OWNER],
    noIndex: seo.noIndex || article.noIndex || article.isSample,
    keywords: article.tags.slice(0, 14),
  });
}

/**
 * `/journal/[slug]` — editorial article. Previous slugs permanently redirect;
 * unknown slugs 404. Sample entries carry a banner and `noindex`, and their
 * JSON-LD `Article` block only states facts present in the data.
 */
export default async function ArticleDetailPage({ params }: ArticlePageProps) {
  const { slug } = await params;
  const resolution = await getArticleBySlug(slug);

  if (resolution.status === "not_found") notFound();
  if (resolution.status === "redirect") permanentRedirect(`/journal/${resolution.toSlug}`);

  const article = resolution.data;
  const [categories, profile, sameCategory, latest] = await Promise.all([
    getVisibleCategories("article"),
    getPublicProfile(),
    getPublishedArticles({ category: article.categorySlug }),
    getPublishedArticles({}),
  ]);

  const categoryName = categoryLabel(categories, article.categorySlug);
  const pool = [...sameCategory.items, ...latest.items].filter((item) => item.id !== article.id);
  const seen = new Set<string>();
  const related = pool
    .filter((item) => {
      if (seen.has(item.id)) return false;
      seen.add(item.id);
      return true;
    })
    .slice(0, 3)
    .map((item) => ({ ...item, categoryName: categoryLabel(categories, item.categorySlug) }));

  const authorName = profile?.fullName?.trim() || SITE_OWNER;
  const jsonLd = articleJsonLd({
    title: article.title,
    description: article.seo.description?.trim() || article.excerpt,
    slug: article.slug,
    image: article.seo.ogImageUrl?.trim() || article.coverImage?.url || null,
    datePublished: article.publishedAt,
    dateModified: article.updatedAt,
    keywords: article.tags,
    authorName,
    section: categoryName,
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
              { name: "Journal", path: "/journal" },
              { name: article.title, path: `/journal/${article.slug}` },
            ]),
          ),
        }}
      />
      <ArticleDetailView
        article={article}
        categoryName={categoryName}
        categories={categories}
        author={{
          name: authorName,
          role: profile?.role?.trim() || null,
          avatarUrl: profile?.avatarUrl ?? null,
        }}
        related={related}
      />
    </>
  );
}
