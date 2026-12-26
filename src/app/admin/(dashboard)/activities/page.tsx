import { connection } from "next/server";
import { categoryLabel } from "@/config/labels";
import { listAdminActivities } from "@/features/activities/activity.service";
import { getVisibleCategories } from "@/features/taxonomy/taxonomy.queries";
import { formatLongDate } from "@/lib/format";
import { deleteActivityAction, setActivityStatus } from "@/features/admin/simple-actions";
import { Badge } from "@/components/ui/badge";
import { ModuleList } from "@/components/admin/module-list";

export const instant = false;
export const metadata = { title: "Activities — Admin", robots: { index: false, follow: false } };

export default async function AdminActivitiesPage() {
  await connection();
  const [activities, categories] = await Promise.all([
    listAdminActivities(),
    getVisibleCategories("activity"),
  ]);
  return (
    <ModuleList
      title="Activities"
      description="Timeline entries for the home activity log."
      newHref="/admin/activities/new"
      newLabel="New activity"
      basePath="/admin/activities"
      emptyTitle="No activities yet"
      emptyDescription="Log the first activity entry as a draft."
      statusActions={{
        onPublish: setActivityStatus,
        onUnpublish: setActivityStatus,
        onArchive: setActivityStatus,
        onDelete: deleteActivityAction,
      }}
      rows={activities.map((activity) => ({
        id: activity.id,
        title: activity.title,
        subtitle: activity.sourceRef ?? activity.source,
        badges: (
          <>
            {activity.isSample ? <Badge variant="sample">Sample</Badge> : null}
            {activity.needsReview ? <Badge variant="warning">Review</Badge> : null}
          </>
        ),
        meta: `${categoryLabel(categories, activity.categorySlug)} · ${formatLongDate(activity.occurredAt) ?? "—"}`,
        status: activity.status,
      }))}
    />
  );
}
