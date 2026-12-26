import { connection } from "next/server";
import { categoryLabel, LEARNING_KIND_LABELS } from "@/config/labels";
import { listAdminLearningResources } from "@/features/learning/learning.service";
import { getVisibleCategories } from "@/features/taxonomy/taxonomy.queries";
import { formatLongDate } from "@/lib/format";
import { ModuleList } from "@/components/admin/module-list";
import { deleteLearningAction, setLearningStatus } from "@/features/admin/content-actions";
import { Badge } from "@/components/ui/badge";

export const instant = false;
export const metadata = { title: "Learning — Admin", robots: { index: false, follow: false } };

export default async function AdminLearningPage() {
  await connection();
  const [resources, categories] = await Promise.all([
    listAdminLearningResources(),
    getVisibleCategories("learning"),
  ]);

  return (
    <ModuleList
      title="Learning resources"
      description="Roadmaps, tutorials, and notes. Publishing requires at least 100 characters of body content."
      newHref="/admin/learning/new"
      newLabel="New resource"
      basePath="/admin/learning"
      emptyTitle="No learning resources yet"
      emptyDescription="Create the first study note or roadmap draft."
      previewHref={(id) => `/admin/learning/${id}/preview`}
      statusActions={{
        onPublish: setLearningStatus,
        onUnpublish: setLearningStatus,
        onArchive: setLearningStatus,
        onDelete: deleteLearningAction,
      }}
      rows={resources.map((resource) => ({
        id: resource.id,
        title: resource.title,
        subtitle: `/learning/${resource.slug}`,
        badges: (
          <>
            {resource.isSample ? <Badge variant="sample">Sample</Badge> : null}
            {resource.featured ? <Badge variant="accent">Featured</Badge> : null}
            {resource.needsReview ? <Badge variant="warning">Review</Badge> : null}
          </>
        ),
        meta: `${LEARNING_KIND_LABELS[resource.kind]} · ${categoryLabel(categories, resource.categorySlug)} · ${resource.difficulty} · ${formatLongDate(resource.updatedAt) ?? "—"}`,
        status: resource.status,
      }))}
    />
  );
}
