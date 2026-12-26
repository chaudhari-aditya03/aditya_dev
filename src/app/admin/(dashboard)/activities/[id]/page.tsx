import { connection } from "next/server";
import { notFound } from "next/navigation";
import { getAdminActivityById } from "@/features/activities/activity.service";
import { listCategoriesWithVisibility } from "@/features/taxonomy/taxonomy.service";
import { ActivityForm } from "@/components/admin/simple-forms";
import { AdminPageHeader } from "@/components/admin/admin-ui";

export const instant = false;
export const metadata = { title: "Edit activity — Admin", robots: { index: false, follow: false } };

export default async function EditActivityPage({ params }: { params: Promise<{ id: string }> }) {
  await connection();
  const { id } = await params;
  const [item, categories] = await Promise.all([
    getAdminActivityById(id),
    listCategoriesWithVisibility("activity"),
  ]);
  if (!item) notFound();

  return (
    <div className="mx-auto max-w-4xl">
      <AdminPageHeader title={`Edit: ${item.title}`} description={`Status: ${item.status}`} />
      <ActivityForm initial={item} categories={categories} />
    </div>
  );
}
