import { connection } from "next/server";
import { notFound } from "next/navigation";
import { getAdminEducationById } from "@/features/education/education.service";
import { EducationForm } from "@/components/admin/simple-forms";
import { AdminPageHeader } from "@/components/admin/admin-ui";

export const instant = false;
export const metadata = {
  title: "Edit education entry — Admin",
  robots: { index: false, follow: false },
};

export default async function EditEducationPage({ params }: { params: Promise<{ id: string }> }) {
  await connection();
  const { id } = await params;
  const item = await getAdminEducationById(id);
  if (!item) notFound();

  return (
    <div className="mx-auto max-w-4xl">
      <AdminPageHeader
        title={`Edit: ${item.degree}`}
        description={`Status: ${item.visible ? "Visible" : "Hidden"}`}
      />
      <EducationForm initial={item} />
    </div>
  );
}
