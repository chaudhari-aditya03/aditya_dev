import { connection } from "next/server";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Pencil } from "lucide-react";
import { categoryLabel } from "@/config/labels";
import {
  getAdminLearningResourceById,
  listAdminLearningResources,
} from "@/features/learning/learning.service";
import { getVisibleCategories } from "@/features/taxonomy/taxonomy.queries";
import { LearningDetailView } from "@/components/learning/learning-detail-view";
import { buttonStyles } from "@/components/ui/button";
import { Notice } from "@/components/ui/notice";

export const instant = false;
export const metadata = {
  title: "Resource preview — Admin",
  robots: { index: false, follow: false },
};

/** Draft preview: renders the shared public resource view inside the admin shell. */
export default async function LearningPreviewPage({ params }: { params: Promise<{ id: string }> }) {
  await connection();
  const { id } = await params;
  const [resource, categories, all] = await Promise.all([
    getAdminLearningResourceById(id),
    getVisibleCategories("learning"),
    listAdminLearningResources(),
  ]);
  if (!resource) notFound();

  const categoryName = categoryLabel(categories, resource.categorySlug);
  const related = all
    .filter((item) => item.status === "published" && item.id !== resource.id)
    .slice(0, 3)
    .map((item) => ({
      ...item,
      categoryName: categoryLabel(categories, item.categorySlug),
    }));

  return (
    <div>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <Notice tone="info" title="Admin preview" className="max-w-2xl flex-1">
          This is exactly how the public resource page renders. Status:{" "}
          <strong>{resource.status}</strong>.
        </Notice>
        <Link
          href={`/admin/learning/${resource.id}`}
          className={buttonStyles({ variant: "secondary", size: "md" })}
        >
          <Pencil aria-hidden="true" className="size-4" />
          Back to editing
        </Link>
      </div>
      <LearningDetailView
        resource={resource}
        categoryName={categoryName}
        categories={categories}
        related={related}
      />
    </div>
  );
}
