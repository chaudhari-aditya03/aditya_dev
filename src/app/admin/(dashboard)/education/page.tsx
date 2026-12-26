import { connection } from "next/server";
import { listAdminEducation } from "@/features/education/education.service";
import { formatDateRange } from "@/lib/format";
import { deleteEducationAction } from "@/features/admin/simple-actions";
import { Badge } from "@/components/ui/badge";
import { ModuleList } from "@/components/admin/module-list";

export const instant = false;
export const metadata = { title: "Education — Admin", robots: { index: false, follow: false } };

export default async function AdminEducationPage() {
  await connection();
  const entries = await listAdminEducation();
  return (
    <ModuleList
      title="Education"
      description="Education entries for the public journey timeline."
      newHref="/admin/education/new"
      newLabel="New education"
      basePath="/admin/education"
      emptyTitle="No education entries yet"
      emptyDescription="Add the first education entry."
      statusActions={{ onDelete: deleteEducationAction }}
      rows={entries.map((entry) => ({
        id: entry.id,
        title: entry.degree,
        subtitle: entry.institution ?? entry.field,
        badges: entry.visible ? null : <Badge variant="outline">Hidden</Badge>,
        meta: formatDateRange(entry.startDate, entry.endDate, entry.isCurrent) ?? "—",
      }))}
    />
  );
}
