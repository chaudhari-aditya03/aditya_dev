import Link from "next/link";
import { ArrowUpRight, FolderGit2 } from "lucide-react";
import { categoryLabel } from "@/config/labels";
import type { ProjectSummaryDTO } from "@/features/projects/project.types";
import type { CategoryDTO } from "@/features/taxonomy/taxonomy.service";
import { SectionHeading } from "@/components/shared/section-heading";
import { EmptyState } from "@/components/ui/empty-state";
import { buttonStyles } from "@/components/ui/button";
import { ProjectShowcaseClient } from "./project-showcase-client";

export interface ProjectShowcaseProps {
  projects: ProjectSummaryDTO[];
  categories: CategoryDTO[];
}

/**
 * `01 / SELECTED WORK` — asymmetric Workbench Ledger. Featured projects lead;
 * the data layer supplies up to six published records (featured first), so the
 * section shows only real rows and a designed empty state when none exist.
 */
export function ProjectShowcase({ projects, categories }: ProjectShowcaseProps) {
  const categoryList = categories.map((category) => ({
    slug: category.slug,
    name: category.name,
  }));

  const items = projects.map((project) => ({
    ...project,
    categoryName: categoryLabel(categories, project.categorySlug),
  }));

  return (
    <section
      id="work"
      aria-labelledby="work-title"
      className="container-page section-pad-dense hairline-top scroll-mt-24"
    >
      <SectionHeading
        id="work-title"
        index="01"
        label="Selected Work"
        title="Things I've built, *end to end*."
        description="Selected case studies from the workbench — what each product does, how it is put together, and what I learned while building it."
        action={
          <Link
            href="/projects"
            className={buttonStyles({
              variant: "signal",
              className: "min-h-11 gap-1.5 text-sm",
            })}
          >
            All projects
            <ArrowUpRight aria-hidden="true" className="size-4" />
          </Link>
        }
      />

      {items.length > 0 ? (
        <ProjectShowcaseClient projects={items} categories={categoryList} />
      ) : (
        <EmptyState
          icon={FolderGit2}
          title="No published case studies yet"
          description="The first build log is in progress. Published projects will appear here as soon as they are ready."
          action={
            <Link href="/projects" className={buttonStyles({ variant: "secondary", size: "md" })}>
              Browse projects
            </Link>
          }
          className="mt-10"
        />
      )}
    </section>
  );
}
