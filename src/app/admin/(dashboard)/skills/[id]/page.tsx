import { connection } from "next/server";
import { notFound } from "next/navigation";
import { getAdminSkillById } from "@/features/skills/skill.service";
import { listCategoriesWithVisibility } from "@/features/taxonomy/taxonomy.service";
import { SkillForm } from "@/components/admin/simple-forms";
import { AdminPageHeader } from "@/components/admin/admin-ui";

export const instant = false;
export const metadata = { title: "Edit skill — Admin", robots: { index: false, follow: false } };

export default async function EditSkillPage({ params }: { params: Promise<{ id: string }> }) {
  await connection();
  const { id } = await params;
  const [item, categories] = await Promise.all([
    getAdminSkillById(id),
    listCategoriesWithVisibility("skill"),
  ]);
  if (!item) notFound();

  return (
    <div className="mx-auto max-w-4xl">
      <AdminPageHeader
        title={`Edit: ${item.name}`}
        description={`Status: ${item.visible ? "Visible" : "Hidden"}`}
      />
      <SkillForm initial={item} categories={categories} />
    </div>
  );
}
