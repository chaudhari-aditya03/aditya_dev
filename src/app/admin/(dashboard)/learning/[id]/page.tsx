import { connection } from "next/server";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Eye } from "lucide-react";
import { getAdminLearningResourceById } from "@/features/learning/learning.service";
import { listCategoriesWithVisibility } from "@/features/taxonomy/taxonomy.service";
import { LearningForm } from "@/components/admin/learning-form";
import { AdminPageHeader } from "@/components/admin/admin-ui";
import { buttonStyles } from "@/components/ui/button";

export const instant = false;
export const metadata = { title: "Edit resource — Admin", robots: { index: false, follow: false } };

export default async function EditLearningPage({ params }: { params: Promise<{ id: string }> }) {
  await connection();
  const { id } = await params;
  const [resource, categories] = await Promise.all([
    getAdminLearningResourceById(id),
    listCategoriesWithVisibility("learning"),
  ]);
  if (!resource) notFound();

  return (
    <div className="mx-auto max-w-4xl">
      <AdminPageHeader
        title={`Edit: ${resource.title}`}
        description={`Status: ${resource.status} · /learning/${resource.slug}`}
        action={
          <Link
            href={`/admin/learning/${resource.id}/preview`}
            className={buttonStyles({ variant: "secondary", size: "md" })}
          >
            <Eye aria-hidden="true" className="size-4" />
            Preview draft
          </Link>
        }
      />
      <LearningForm initial={resource} categories={categories} />
    </div>
  );
}
