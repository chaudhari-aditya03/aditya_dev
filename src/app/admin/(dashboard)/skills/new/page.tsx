import { connection } from "next/server";
import { listCategoriesWithVisibility } from "@/features/taxonomy/taxonomy.service";
import { SkillForm } from "@/components/admin/simple-forms";
import { AdminPageHeader } from "@/components/admin/admin-ui";

export const instant = false;
export const metadata = { title: "New skill — Admin", robots: { index: false, follow: false } };

export default async function NewSkillPage() {
  await connection();
  const categories = await listCategoriesWithVisibility("skill");
  return (
    <div className="mx-auto max-w-4xl">
      <AdminPageHeader
        title="New skill"
        description="Add a skill — descriptions feed the Stack Explorer detail panel."
      />
      <SkillForm initial={null} categories={categories} />
    </div>
  );
}
