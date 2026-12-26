import { connection } from "next/server";
import { getProfile } from "@/features/profile/profile.service";
import { ProfileForm } from "@/components/admin/profile-form";
import { AdminPageHeader } from "@/components/admin/admin-ui";

export const instant = false;
export const metadata = { title: "Profile — Admin", robots: { index: false, follow: false } };

export default async function AdminProfilePage() {
  await connection();
  const profile = await getProfile();
  return (
    <div className="mx-auto max-w-4xl">
      <AdminPageHeader
        title="Profile"
        description="Identity and About-page content. Empty optional fields (email, résumé, location) stay honestly absent on public pages."
      />
      <ProfileForm initial={profile} />
    </div>
  );
}
