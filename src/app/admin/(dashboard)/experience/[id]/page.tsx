import { connection } from "next/server";
import { notFound } from "next/navigation";
import { getAdminExperienceById } from "@/features/experience/experience.service";
import { ExperienceForm } from "@/components/admin/simple-forms";
import { AdminPageHeader } from "@/components/admin/admin-ui";

export const instant = false;
export const metadata = {
  title: "Edit experience entry — Admin",
  robots: { index: false, follow: false },
};

export default async function EditExperiencePage({ params }: { params: Promise<{ id: string }> }) {
  await connection();
  const { id } = await params;
  const item = await getAdminExperienceById(id);
  if (!item) notFound();

  return (
    <div className="mx-auto max-w-4xl">
      <AdminPageHeader
        title={`Edit: ${`${item.role} — ${item.company}`}`}
        description={`Status: ${item.visible ? "Visible" : "Hidden"}`}
      />
      <ExperienceForm initial={item} />
    </div>
  );
}
