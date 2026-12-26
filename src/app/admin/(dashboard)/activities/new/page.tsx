import { connection } from "next/server";
import { listCategoriesWithVisibility } from "@/features/taxonomy/taxonomy.service";
import { ActivityForm } from "@/components/admin/simple-forms";
import { AdminPageHeader } from "@/components/admin/admin-ui";

export const instant = false;
export const metadata = { title: "New activity — Admin", robots: { index: false, follow: false } };

export default async function NewActivityPage() {
  await connection();
  const categories = await listCategoriesWithVisibility("activity");
  return (
    <div className="mx-auto max-w-4xl">
      <AdminPageHeader
        title="New activity"
        description="Log an activity — it stays a draft until published."
      />
      <ActivityForm initial={null} categories={categories} />
    </div>
  );
}
