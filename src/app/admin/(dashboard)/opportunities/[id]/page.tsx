import { connection } from "next/server";
import { notFound } from "next/navigation";
import { getAdminOpportunityById } from "@/features/collaboration/collaboration.service";
import { listCategoriesWithVisibility } from "@/features/taxonomy/taxonomy.service";
import { OpportunityForm } from "@/components/admin/simple-forms";
import { AdminPageHeader } from "@/components/admin/admin-ui";

export const instant = false;
export const metadata = {
  title: "Edit opportunity — Admin",
  robots: { index: false, follow: false },
};

export default async function EditOpportunityPage({ params }: { params: Promise<{ id: string }> }) {
  await connection();
  const { id } = await params;
  const [item, categories] = await Promise.all([
    getAdminOpportunityById(id),
    listCategoriesWithVisibility("collaboration"),
  ]);
  if (!item) notFound();

  return (
    <div className="mx-auto max-w-4xl">
      <AdminPageHeader title={`Edit: ${item.title}`} description={`Status: ${item.status}`} />
      <OpportunityForm initial={item} categories={categories} />
    </div>
  );
}
