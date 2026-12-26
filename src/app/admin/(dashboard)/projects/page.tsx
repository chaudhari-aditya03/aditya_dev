import { connection } from "next/server";
import Link from "next/link";
import { Eye, Pencil, Plus } from "lucide-react";
import { categoryLabel, PROJECT_STAGE_LABELS } from "@/config/labels";
import { listAdminProjects } from "@/features/projects/project.service";
import { getVisibleCategories } from "@/features/taxonomy/taxonomy.queries";
import { formatLongDate } from "@/lib/format";
import { StatusActions } from "@/components/admin/admin-form";
import { deleteProjectAction, setProjectStatus } from "@/features/admin/content-actions";
import {
  AdminEmptyState,
  AdminPageHeader,
  AdminTableShell,
  AdminTd,
  AdminTh,
  StatusBadge,
} from "@/components/admin/admin-ui";
import { Badge } from "@/components/ui/badge";
import { buttonStyles } from "@/components/ui/button";

export const instant = false;

export const metadata = { title: "Projects — Admin", robots: { index: false, follow: false } };

export default async function AdminProjectsPage() {
  await connection();
  const [projects, categories] = await Promise.all([
    listAdminProjects(),
    getVisibleCategories("project"),
  ]);

  return (
    <div>
      <AdminPageHeader
        title="Projects"
        description="Case studies in every state. Publishing runs the readiness checks (summary, overview, architecture) before anything goes live."
        action={
          <Link href="/admin/projects/new" className={buttonStyles({ size: "md" })}>
            <Plus aria-hidden="true" className="size-4" />
            New project
          </Link>
        }
      />

      {projects.length === 0 ? (
        <AdminEmptyState
          title="No projects yet"
          description="Create the first case study draft. It stays a draft until you publish it."
          action={
            <Link href="/admin/projects/new" className={buttonStyles({ size: "md" })}>
              <Plus aria-hidden="true" className="size-4" />
              New project
            </Link>
          }
        />
      ) : (
        <AdminTableShell label="Projects">
          <thead>
            <tr>
              <AdminTh>Project</AdminTh>
              <AdminTh>Category</AdminTh>
              <AdminTh>Stage</AdminTh>
              <AdminTh>Status</AdminTh>
              <AdminTh>Updated</AdminTh>
              <AdminTh className="text-right">Actions</AdminTh>
            </tr>
          </thead>
          <tbody>
            {projects.map((project) => (
              <tr key={project.id}>
                <AdminTd className="min-w-48 text-text">
                  <p className="flex flex-wrap items-center gap-1.5 font-medium">
                    {project.title}
                    {project.isSample ? <Badge variant="sample">Sample</Badge> : null}
                    {project.featured ? <Badge variant="accent">Featured</Badge> : null}
                    {project.needsReview ? <Badge variant="warning">Review</Badge> : null}
                  </p>
                  <p className="mt-0.5 font-mono text-[0.625rem] tracking-[0.06em] text-text-muted">
                    /projects/{project.slug}
                  </p>
                </AdminTd>
                <AdminTd>{categoryLabel(categories, project.categorySlug)}</AdminTd>
                <AdminTd>{PROJECT_STAGE_LABELS[project.stage]}</AdminTd>
                <AdminTd>
                  <StatusBadge status={project.status} />
                </AdminTd>
                <AdminTd>{formatLongDate(project.updatedAt) ?? "—"}</AdminTd>
                <AdminTd>
                  <div className="flex flex-col items-end gap-2">
                    <div className="flex flex-wrap justify-end gap-1.5">
                      <Link
                        href={`/admin/projects/${project.id}`}
                        className={buttonStyles({ variant: "secondary", size: "sm" })}
                      >
                        <Pencil aria-hidden="true" className="size-3.5" />
                        Edit
                      </Link>
                      <Link
                        href={`/admin/projects/${project.id}/preview`}
                        className={buttonStyles({ variant: "signal", size: "sm" })}
                      >
                        <Eye aria-hidden="true" className="size-3.5" />
                        Preview
                      </Link>
                    </div>
                    <StatusActions
                      id={project.id}
                      status={project.status}
                      itemLabel={project.title}
                      onPublish={setProjectStatus}
                      onUnpublish={setProjectStatus}
                      onArchive={setProjectStatus}
                      onDelete={deleteProjectAction}
                    />
                  </div>
                </AdminTd>
              </tr>
            ))}
          </tbody>
        </AdminTableShell>
      )}
    </div>
  );
}
