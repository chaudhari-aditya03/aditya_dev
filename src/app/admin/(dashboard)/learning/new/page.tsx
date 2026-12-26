import { connection } from "next/server";
import { listCategoriesWithVisibility } from "@/features/taxonomy/taxonomy.service";
import { LearningForm } from "@/components/admin/learning-form";
import { AdminPageHeader } from "@/components/admin/admin-ui";

export const instant = false;
export const metadata = { title: "New resource — Admin", robots: { index: false, follow: false } };

export default async function NewLearningPage() {
  await connection();
  const categories = await listCategoriesWithVisibility("learning");
  return (
    <div className="mx-auto max-w-4xl">
      <AdminPageHeader
        title="New learning resource"
        description="Start as a draft, preview it, then publish."
      />
      <LearningForm initial={null} categories={categories} />
    </div>
  );
}
