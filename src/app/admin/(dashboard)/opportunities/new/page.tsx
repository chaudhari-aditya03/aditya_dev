import { connection } from "next/server";
import { listCategoriesWithVisibility } from "@/features/taxonomy/taxonomy.service";
import { OpportunityForm } from "@/components/admin/simple-forms";
import { AdminPageHeader } from "@/components/admin/admin-ui";

export const instant = false;
export const metadata = {
  title: "New opportunity — Admin",
  robots: { index: false, follow: false },
};

export default async function NewOpportunityPage() {
  await connection();
  const categories = await listCategoriesWithVisibility("collaboration");
  return (
    <div className="mx-auto max-w-4xl">
      <AdminPageHeader
        title="New opportunity"
        description="Draft an invitation, then publish when the description is solid."
      />
      <OpportunityForm initial={null} categories={categories} />
    </div>
  );
}
