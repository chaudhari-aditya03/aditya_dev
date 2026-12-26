import { connection } from "next/server";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Eye } from "lucide-react";
import { getAdminProjectById } from "@/features/projects/project.service";
import { listCategoriesWithVisibility } from "@/features/taxonomy/taxonomy.service";
import { ProjectForm } from "@/components/admin/project-form";
import { AdminPageHeader } from "@/components/admin/admin-ui";
import { buttonStyles } from "@/components/ui/button";

export const instant = false;

export const metadata = { title: "Edit project — Admin", robots: { index: false, follow: false } };

export default async function EditProjectPage({ params }: { params: Promise<{ id: string }> }) {
  await connection();
  const { id } = await params;
  const [project, categories] = await Promise.all([
    getAdminProjectById(id),
    listCategoriesWithVisibility("project"),
  ]);
  if (!project) notFound();

  return (
    <div className="mx-auto max-w-4xl">
      <AdminPageHeader
        title={`Edit: ${project.title}`}
        description={`Status: ${project.status} · /projects/${project.slug}`}
        action={
          <Link
            href={`/admin/projects/${project.id}/preview`}
            className={buttonStyles({ variant: "secondary", size: "md" })}
          >
            <Eye aria-hidden="true" className="size-4" />
            Preview draft
          </Link>
        }
      />
      <ProjectForm initial={project} categories={categories} />
    </div>
  );
}
