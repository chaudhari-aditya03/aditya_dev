import { connection } from "next/server";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Pencil } from "lucide-react";
import { categoryLabel } from "@/config/labels";
import {
  getAdminExperimentById,
  listAdminExperiments,
} from "@/features/experiments/experiment.service";
import { getVisibleCategories } from "@/features/taxonomy/taxonomy.queries";
import { ExperimentDetailView } from "@/components/lab/experiment-detail-view";
import { buttonStyles } from "@/components/ui/button";
import { Notice } from "@/components/ui/notice";

export const instant = false;
export const metadata = {
  title: "Experiment preview — Admin",
  robots: { index: false, follow: false },
};

/** Draft preview: renders the shared public experiment view inside the admin shell. */
export default async function ExperimentPreviewPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  await connection();
  const { id } = await params;
  const [experiment, categories, all] = await Promise.all([
    getAdminExperimentById(id),
    getVisibleCategories("experiment"),
    listAdminExperiments(),
  ]);
  if (!experiment) notFound();

  const categoryName = categoryLabel(categories, experiment.categorySlug);
  const related = all
    .filter((item) => item.status === "published" && item.id !== experiment.id)
    .slice(0, 3)
    .map((item) => ({
      ...item,
      categoryName: categoryLabel(categories, item.categorySlug),
    }));

  return (
    <div>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <Notice tone="info" title="Admin preview" className="max-w-2xl flex-1">
          This is exactly how the public experiment page renders. Status:{" "}
          <strong>{experiment.status}</strong>.
        </Notice>
        <Link
          href={`/admin/experiments/${experiment.id}`}
          className={buttonStyles({ variant: "secondary", size: "md" })}
        >
          <Pencil aria-hidden="true" className="size-4" />
          Back to editing
        </Link>
      </div>
      <ExperimentDetailView
        experiment={experiment}
        categoryName={categoryName}
        categories={categories}
        related={related}
      />
    </div>
  );
}
