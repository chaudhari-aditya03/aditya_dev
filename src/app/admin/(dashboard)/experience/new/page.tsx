import { connection } from "next/server";
import { ExperienceForm } from "@/components/admin/simple-forms";
import { AdminPageHeader } from "@/components/admin/admin-ui";

export const instant = false;
export const metadata = {
  title: "New experience entry — Admin",
  robots: { index: false, follow: false },
};

export default async function NewExperiencePage() {
  await connection();
  return (
    <div className="mx-auto max-w-4xl">
      <AdminPageHeader
        title="New experience entry"
        description="Add a role — hidden entries stay off the public timeline."
      />
      <ExperienceForm initial={null} />
    </div>
  );
}
