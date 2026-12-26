import { connection } from "next/server";
import { listCategoriesWithVisibility } from "@/features/taxonomy/taxonomy.service";
import { ProjectForm } from "@/components/admin/project-form";
import { AdminPageHeader } from "@/components/admin/admin-ui";

export const instant = false;

export const metadata = { title: "New project — Admin", robots: { index: false, follow: false } };

export default async function NewProjectPage() {
  await connection();
  const categories = await listCategoriesWithVisibility("project");
  return (
    <div className="mx-auto max-w-4xl">
      <AdminPageHeader
        title="New project"
        description="Start as a draft, preview it, then publish when the readiness checks pass."
      />
      <ProjectForm initial={null} categories={categories} />
    </div>
  );
}
