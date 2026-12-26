import { connection } from "next/server";
import { EducationForm } from "@/components/admin/simple-forms";
import { AdminPageHeader } from "@/components/admin/admin-ui";

export const instant = false;
export const metadata = {
  title: "New education entry — Admin",
  robots: { index: false, follow: false },
};

export default async function NewEducationPage() {
  await connection();
  return (
    <div className="mx-auto max-w-4xl">
      <AdminPageHeader
        title="New education entry"
        description="Add an education entry — institution stays hidden until you set it."
      />
      <EducationForm initial={null} />
    </div>
  );
}
