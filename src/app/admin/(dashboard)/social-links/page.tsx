import { connection } from "next/server";
import { listAdminSocialLinks } from "@/features/social-links/social-link.service";
import { deleteSocialLinkAction } from "@/features/admin/simple-actions";
import { Badge } from "@/components/ui/badge";
import { ModuleList } from "@/components/admin/module-list";

export const instant = false;
export const metadata = { title: "Social links — Admin", robots: { index: false, follow: false } };

export default async function AdminSocialLinksPage() {
  await connection();
  const links = await listAdminSocialLinks();
  return (
    <ModuleList
      title="Social links"
      description="Public social channels. Unconfigured or hidden links never render publicly."
      newHref="/admin/social-links/new"
      newLabel="New social link"
      basePath="/admin/social-links"
      emptyTitle="No social links yet"
      emptyDescription="Add a channel when its real URL is ready."
      statusActions={{ onDelete: deleteSocialLinkAction }}
      rows={links.map((link) => ({
        id: link.id,
        title: link.label,
        subtitle: link.url ?? "Not configured",
        badges: link.visible ? (
          <Badge variant="success">Visible</Badge>
        ) : (
          <Badge variant="outline">Hidden</Badge>
        ),
        meta: link.platform,
      }))}
    />
  );
}
