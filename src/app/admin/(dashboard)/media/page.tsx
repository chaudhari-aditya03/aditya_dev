import { connection } from "next/server";
import { getMediaReferenceUsage, listMediaAssets } from "@/features/media/media.service";
import type { MediaReferenceUsage } from "@/features/media/media.types";
import { AdminPageHeader } from "@/components/admin/admin-ui";
import { MediaLibrary } from "@/components/admin/media-library";

export const instant = false;
export const metadata = { title: "Media library — Admin", robots: { index: false, follow: false } };

export default async function AdminMediaPage() {
  await connection();
  const assets = await listMediaAssets();
  const usageEntries = await Promise.all(
    assets.map(async (asset) => [asset.id, await getMediaReferenceUsage(asset.id)] as const),
  );
  const usageById: Record<string, MediaReferenceUsage> = Object.fromEntries(usageEntries);

  return (
    <div>
      <AdminPageHeader
        title="Media library"
        description="Uploaded images are re-encoded to WebP and served from stable /api/media URLs. In-use assets cannot be deleted."
      />
      <MediaLibrary assets={assets} usageById={usageById} />
    </div>
  );
}
