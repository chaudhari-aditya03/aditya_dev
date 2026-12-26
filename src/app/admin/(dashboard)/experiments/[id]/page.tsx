import { connection } from "next/server";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Eye } from "lucide-react";
import { getAdminExperimentById } from "@/features/experiments/experiment.service";
import { listCategoriesWithVisibility } from "@/features/taxonomy/taxonomy.service";
import { ExperimentForm } from "@/components/admin/experiment-form";
import { AdminPageHeader } from "@/components/admin/admin-ui";
import { buttonStyles } from "@/components/ui/button";

export const instant = false;
export const metadata = {
  title: "Edit experiment — Admin",
  robots: { index: false, follow: false },
};

export default async function EditExperimentPage({ params }: { params: Promise<{ id: string }> }) {
  await connection();
  const { id } = await params;
  const [experiment, categories] = await Promise.all([
    getAdminExperimentById(id),
    listCategoriesWithVisibility("experiment"),
  ]);
  if (!experiment) notFound();

  return (
    <div className="mx-auto max-w-4xl">
      <AdminPageHeader
        title={`Edit: ${experiment.title}`}
        description={`Status: ${experiment.status} · /lab/experiments/${experiment.slug}`}
        action={
          <Link
            href={`/admin/experiments/${experiment.id}/preview`}
            className={buttonStyles({ variant: "secondary", size: "md" })}
          >
            <Eye aria-hidden="true" className="size-4" />
            Preview draft
          </Link>
        }
      />
      <ExperimentForm initial={experiment} categories={categories} />
    </div>
  );
}
