import { connection } from "next/server";
import { listCategoriesWithVisibility } from "@/features/taxonomy/taxonomy.service";
import { ExperimentForm } from "@/components/admin/experiment-form";
import { AdminPageHeader } from "@/components/admin/admin-ui";

export const instant = false;
export const metadata = {
  title: "New experiment — Admin",
  robots: { index: false, follow: false },
};

export default async function NewExperimentPage() {
  await connection();
  const categories = await listCategoriesWithVisibility("experiment");
  return (
    <div className="mx-auto max-w-4xl">
      <AdminPageHeader
        title="New experiment"
        description="Start as a draft, preview it, then publish."
      />
      <ExperimentForm initial={null} categories={categories} />
    </div>
  );
}
