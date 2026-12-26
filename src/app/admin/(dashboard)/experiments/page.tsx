import { connection } from "next/server";
import { categoryLabel } from "@/config/labels";
import { listAdminExperiments } from "@/features/experiments/experiment.service";
import { getVisibleCategories } from "@/features/taxonomy/taxonomy.queries";
import { formatLongDate } from "@/lib/format";
import { ModuleList } from "@/components/admin/module-list";
import { deleteExperimentAction, setExperimentStatus } from "@/features/admin/content-actions";
import { Badge } from "@/components/ui/badge";

export const instant = false;
export const metadata = { title: "Experiments — Admin", robots: { index: false, follow: false } };

export default async function AdminExperimentsPage() {
  await connection();
  const [experiments, categories] = await Promise.all([
    listAdminExperiments(),
    getVisibleCategories("experiment"),
  ]);

  return (
    <ModuleList
      title="Experiments"
      description="Lab experiments and their allow-listed demos. Publishing requires a 60+ character description."
      newHref="/admin/experiments/new"
      newLabel="New experiment"
      basePath="/admin/experiments"
      emptyTitle="No experiments yet"
      emptyDescription="Create the first experiment draft — attach a demo key only when a real demo exists."
      previewHref={(id) => `/admin/experiments/${id}/preview`}
      statusActions={{
        onPublish: setExperimentStatus,
        onUnpublish: setExperimentStatus,
        onArchive: setExperimentStatus,
        onDelete: deleteExperimentAction,
      }}
      rows={experiments.map((experiment) => ({
        id: experiment.id,
        title: experiment.title,
        subtitle: `/lab/experiments/${experiment.slug}`,
        badges: (
          <>
            {experiment.demoKey ? (
              <Badge variant="experiment">Demo: {experiment.demoKey}</Badge>
            ) : (
              <Badge variant="outline">Write-up</Badge>
            )}
            {experiment.isSample ? <Badge variant="sample">Sample</Badge> : null}
            {experiment.needsReview ? <Badge variant="warning">Review</Badge> : null}
          </>
        ),
        meta: `${categoryLabel(categories, experiment.categorySlug)} · ${formatLongDate(experiment.updatedAt) ?? "—"}`,
        status: experiment.status,
      }))}
    />
  );
}
