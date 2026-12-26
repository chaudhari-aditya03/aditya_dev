import { connection } from "next/server";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Pencil } from "lucide-react";
import { categoryLabel } from "@/config/labels";
import { getAdminProjectById, listAdminProjects } from "@/features/projects/project.service";
import { getVisibleCategories } from "@/features/taxonomy/taxonomy.queries";
import { ProjectDetailView, withCategoryName } from "@/components/projects/project-detail-view";
import { buttonStyles } from "@/components/ui/button";
import { Notice } from "@/components/ui/notice";

export const instant = false;

export const metadata = {
  title: "Project preview — Admin",
  robots: { index: false, follow: false },
};

/** Draft preview: renders the shared public case-study view inside the admin shell. */
export default async function ProjectPreviewPage({ params }: { params: Promise<{ id: string }> }) {
  await connection();
  const { id } = await params;
  const [project, categories, all] = await Promise.all([
    getAdminProjectById(id),
    getVisibleCategories("project"),
    listAdminProjects(),
  ]);
  if (!project) notFound();

  const categoryName = categoryLabel(categories, project.categorySlug);
  const published = all
    .filter((item) => item.status === "published" && item.id !== project.id)
    .map((item) => withCategoryName(item, categories));
  const related = published
    .filter((item) => item.categorySlug === project.categorySlug)
    .slice(0, 3);
  const currentIndex = all.findIndex((item) => item.id === project.id);
  const nextAdmin = currentIndex >= 0 ? all[currentIndex + 1] : undefined;
  const nextProject = nextAdmin ? withCategoryName(nextAdmin, categories) : null;

  return (
    <div>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <Notice tone="info" title="Admin preview" className="max-w-2xl flex-1">
          This is exactly how the public case-study page renders. Status:{" "}
          <strong>{project.status}</strong> — drafts are not reachable from the public site.
        </Notice>
        <Link
          href={`/admin/projects/${project.id}`}
          className={buttonStyles({ variant: "secondary", size: "md" })}
        >
          <Pencil aria-hidden="true" className="size-4" />
          Back to editing
        </Link>
      </div>
      <ProjectDetailView
        project={project}
        categoryName={categoryName}
        related={related}
        nextProject={nextProject}
      />
    </div>
  );
}
