import { connection } from "next/server";
import { notFound } from "next/navigation";
import { getAdminSocialLinkById } from "@/features/social-links/social-link.service";
import { SocialLinkForm } from "@/components/admin/simple-forms";
import { AdminPageHeader } from "@/components/admin/admin-ui";

export const instant = false;
export const metadata = {
  title: "Edit social link — Admin",
  robots: { index: false, follow: false },
};

export default async function EditSocialLinkPage({ params }: { params: Promise<{ id: string }> }) {
  await connection();
  const { id } = await params;
  const item = await getAdminSocialLinkById(id);
  if (!item) notFound();

  return (
    <div className="mx-auto max-w-4xl">
      <AdminPageHeader
        title={`Edit: ${item.label}`}
        description={`Status: ${item.visible ? "Visible" : "Hidden"}`}
      />
      <SocialLinkForm initial={item} />
    </div>
  );
}
