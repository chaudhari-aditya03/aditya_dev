import { connection } from "next/server";
import { listAdminExperience } from "@/features/experience/experience.service";
import { formatDateRange } from "@/lib/format";
import { deleteExperienceAction } from "@/features/admin/simple-actions";
import { Badge } from "@/components/ui/badge";
import { ModuleList } from "@/components/admin/module-list";

export const instant = false;
export const metadata = { title: "Experience — Admin", robots: { index: false, follow: false } };

export default async function AdminExperiencePage() {
  await connection();
  const entries = await listAdminExperience();
  return (
    <ModuleList
      title="Experience"
      description="Professional timeline entries for the public journey."
      newHref="/admin/experience/new"
      newLabel="New experience"
      basePath="/admin/experience"
      emptyTitle="No experience entries yet"
      emptyDescription="Add the first role entry."
      statusActions={{ onDelete: deleteExperienceAction }}
      rows={entries.map((entry) => ({
        id: entry.id,
        title: `${entry.role} — ${entry.company}`,
        subtitle: entry.isCurrent ? "Current role" : null,
        badges: entry.visible ? null : <Badge variant="outline">Hidden</Badge>,
        meta: formatDateRange(entry.startDate, entry.endDate, entry.isCurrent) ?? "—",
      }))}
    />
  );
}
