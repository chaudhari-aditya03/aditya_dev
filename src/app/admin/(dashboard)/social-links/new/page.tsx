import { connection } from "next/server";
import { SocialLinkForm } from "@/components/admin/simple-forms";
import { AdminPageHeader } from "@/components/admin/admin-ui";

export const instant = false;
export const metadata = {
  title: "New social link — Admin",
  robots: { index: false, follow: false },
};

export default async function NewSocialLinkPage() {
  await connection();
  return (
    <div className="mx-auto max-w-4xl">
      <AdminPageHeader
        title="New social link"
        description="Add a channel — leave the URL empty until it is configured."
      />
      <SocialLinkForm initial={null} />
    </div>
  );
}
