import type { Metadata } from "next";
import { categoryLabel } from "@/config/labels";
import { firstSearchParam } from "@/features/shared/query";
import { getVisibleCategories } from "@/features/taxonomy/taxonomy.queries";
import { getProjectTechOptions, getPublishedProjects } from "@/features/projects/project.queries";
import { projectFilterSchema } from "@/features/projects/project.schema";
import { normalizeExplorerFilters } from "@/features/projects/project-url";
import { ProjectsExplorer } from "@/components/projects/projects-explorer";
import { SectionHeading } from "@/components/shared/section-heading";
import { buildPageMetadata } from "@/lib/seo";

export const metadata: Metadata = buildPageMetadata({
  title: "Projects — Case studies from the workbench",
  description:
    "Explore full-stack, frontend, backend, and AI experiments by Aditya Bapusaheb Chaudhari. Filter published case studies by category, technology, and stage.",
  path: "/projects",
});

// URL-driven results render at request time; no streamed Suspense segment, so
// the complete list is present in the initial HTML for no-JS visitors too.
export const instant = false;

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

/**
 * `/projects` — server-filtered Project Explorer. Search params drive the
 * query (GET form works without JS); the client layer only enhances
 * transitions, debounced search, the mobile sheet, and view persistence.
 */
export default async function ProjectsPage({ searchParams }: { searchParams: SearchParams }) {
  const raw = await searchParams;
  const parsed = projectFilterSchema.parse(raw);

  const [categories, techOptions] = await Promise.all([
    getVisibleCategories("project"),
    getProjectTechOptions(),
  ]);

  const filters = normalizeExplorerFilters(parsed, {
    categories: categories.map((category) => category.slug),
    tech: techOptions,
  });

  const result = await getPublishedProjects(filters);
  const projects = result.items.map((project) => ({
    ...project,
    categoryName: categoryLabel(categories, project.categorySlug),
  }));
  const rawView = firstSearchParam(raw.view);
  const explicitView = rawView === "list" || rawView === "grid";

  return (
    <main id="main-content" tabIndex={-1} className="flex-1">
      <section className="container-page section-pad-dense pb-8 md:pb-12">
        <SectionHeading
          as="h1"
          index="03"
          label="Workbench"
          title="Every case study, *on the bench*."
          description="Published builds, experiments, and client-safe case-study placeholders — searchable by stack, category, and stage. Sample entries are labelled and will be replaced with owner-approved details."
        />
      </section>

      <ProjectsExplorer
        filters={filters}
        projects={projects}
        total={result.total}
        page={result.page}
        pageSize={result.pageSize}
        totalPages={result.totalPages}
        categories={categories.map((category) => ({ slug: category.slug, name: category.name }))}
        techOptions={techOptions}
        explicitView={explicitView}
      />
    </main>
  );
}
