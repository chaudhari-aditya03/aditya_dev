import type { Metadata } from "next";
import { notFound, permanentRedirect } from "next/navigation";
import { categoryLabel } from "@/config/labels";
import { SITE_OWNER } from "@/lib/constants";
import { breadcrumbJsonLd, buildPageMetadata, projectJsonLd, serializeJsonLd } from "@/lib/seo";
import { isSafePublicUrl } from "@/lib/url";
import { getVisibleCategories } from "@/features/taxonomy/taxonomy.queries";
import {
  getProjectBySlug,
  getPublishedProjectSlugs,
  getPublishedProjects,
} from "@/features/projects/project.queries";
import { ProjectDetailView, withCategoryName } from "@/components/projects/project-detail-view";

export const instant = false;

type ProjectPageProps = {
  params: Promise<{ slug: string }>;
};

export async function generateStaticParams() {
  const slugs = await getPublishedProjectSlugs();
  return slugs.map((slug) => ({ slug }));
}

function httpLinks(links: Array<string | null>): string[] {
  return links.filter(
    (link): link is string =>
      typeof link === "string" && isSafePublicUrl(link) && /^https?:\/\//i.test(link.trim()),
  );
}

export async function generateMetadata({ params }: ProjectPageProps): Promise<Metadata> {
  const { slug } = await params;
  const resolution = await getProjectBySlug(slug);

  if (resolution.status === "not_found") {
    return {
      title: "Project not found",
      robots: { index: false, follow: false },
    };
  }
  if (resolution.status === "redirect") {
    return {
      title: "Redirecting to case study",
      robots: { index: false, follow: true },
    };
  }

  const project = resolution.data;
  const seo = project.seo;
  const title = seo.title?.trim() || `${project.title} — Case study`;
  const description = seo.description?.trim() || project.summary;
  const explicitOg = seo.ogImageUrl?.trim();
  const image = explicitOg || `/api/og/project/${project.slug}`;

  return buildPageMetadata({
    title,
    description,
    path: `/projects/${project.slug}`,
    image,
    noIndex: seo.noIndex || project.noIndex || project.isSample,
    keywords: [...project.tags, ...project.techStack].slice(0, 14),
  });
}

/**
 * `/projects/[slug]` — case study route. Previous slugs permanently redirect
 * to the current slug; unknown slugs 404. Related and next-project rows come
 * from the same published list (sample projects stay visibly labelled).
 */
export default async function ProjectDetailPage({ params }: ProjectPageProps) {
  const { slug } = await params;
  const resolution = await getProjectBySlug(slug);

  if (resolution.status === "not_found") notFound();
  if (resolution.status === "redirect") permanentRedirect(`/projects/${resolution.toSlug}`);

  const project = resolution.data;
  const [projectsPage, categories] = await Promise.all([
    getPublishedProjects({ sort: "featured" }),
    getVisibleCategories("project"),
  ]);

  const categoryName = categoryLabel(categories, project.categorySlug);
  const allProjects = projectsPage.items.map((item) => withCategoryName(item, categories));
  const related = allProjects
    .filter((item) => item.id !== project.id && item.categorySlug === project.categorySlug)
    .slice(0, 3);
  const currentIndex = allProjects.findIndex((item) => item.id === project.id);
  const nextProject = currentIndex >= 0 ? (allProjects[currentIndex + 1] ?? null) : null;

  const jsonLd = projectJsonLd({
    title: project.title,
    description: project.seo.description?.trim() || project.summary,
    slug: project.slug,
    image: project.seo.ogImageUrl?.trim() || null,
    datePublished: project.publishedAt,
    dateModified: project.updatedAt,
    keywords: [...project.tags, ...project.techStack],
    authorName: SITE_OWNER,
    links: httpLinks([project.links.github, project.links.live]),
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
              { name: "Projects", path: "/projects" },
              { name: project.title, path: `/projects/${project.slug}` },
            ]),
          ),
        }}
      />
      <ProjectDetailView
        project={project}
        categoryName={categoryName}
        related={related}
        nextProject={nextProject}
      />
    </>
  );
}
