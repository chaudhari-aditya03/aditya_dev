import { connection } from "next/server";
import { categoryLabel, OPPORTUNITY_PROGRESS_LABELS } from "@/config/labels";
import { listAdminOpportunities } from "@/features/collaboration/collaboration.service";
import { getVisibleCategories } from "@/features/taxonomy/taxonomy.queries";
import { formatLongDate } from "@/lib/format";
import { deleteOpportunityAction, setOpportunityStatus } from "@/features/admin/simple-actions";
import { Badge } from "@/components/ui/badge";
import { ModuleList } from "@/components/admin/module-list";

export const instant = false;
export const metadata = { title: "Opportunities — Admin", robots: { index: false, follow: false } };

export default async function AdminOpportunitiesPage() {
  await connection();
  const [opportunities, categories] = await Promise.all([
    listAdminOpportunities(),
    getVisibleCategories("collaboration"),
  ]);
  return (
    <ModuleList
      title="Opportunities"
      description="Collaboration invitations shown on the public collaborate page."
      newHref="/admin/opportunities/new"
      newLabel="New opportunity"
      basePath="/admin/opportunities"
      emptyTitle="No opportunities yet"
      emptyDescription="Create the first collaboration invitation draft."
      statusActions={{
        onPublish: setOpportunityStatus,
        onUnpublish: setOpportunityStatus,
        onArchive: setOpportunityStatus,
        onDelete: deleteOpportunityAction,
      }}
      rows={opportunities.map((opportunity) => ({
        id: opportunity.id,
        title: opportunity.title,
        subtitle: `/collaborate · ${opportunity.slug}`,
        badges: (
          <>
            <Badge variant="outline">{OPPORTUNITY_PROGRESS_LABELS[opportunity.progress]}</Badge>
            {opportunity.isSample ? <Badge variant="sample">Sample</Badge> : null}
            {opportunity.needsReview ? <Badge variant="warning">Review</Badge> : null}
          </>
        ),
        meta: `${categoryLabel(categories, opportunity.categorySlug)} · ${formatLongDate(opportunity.updatedAt) ?? "—"}`,
        status: opportunity.status,
      }))}
    />
  );
}
