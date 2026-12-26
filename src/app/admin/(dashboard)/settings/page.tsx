import { connection } from "next/server";
import { notFound } from "next/navigation";
import { getSiteSettings } from "@/features/settings/settings.service";
import { listAdminProjects } from "@/features/projects/project.service";
import { SettingsForm } from "@/components/admin/settings-form";
import { AdminPageHeader } from "@/components/admin/admin-ui";

export const instant = false;
export const metadata = { title: "Settings — Admin", robots: { index: false, follow: false } };

export default async function AdminSettingsPage() {
  await connection();
  const [settings, projects] = await Promise.all([getSiteSettings(), listAdminProjects()]);
  if (!settings) notFound();

  return (
    <div className="mx-auto max-w-4xl">
      <AdminPageHeader
        title="Settings"
        description="Hero, availability, live status, stats, and site-wide copy. Changes revalidate the public pages immediately."
      />
      <SettingsForm
        initial={settings}
        projectOptions={projects
          .filter((project) => project.status === "published")
          .map((project) => ({ id: project.id, label: `${project.title} (/${project.slug})` }))}
      />
    </div>
  );
}
