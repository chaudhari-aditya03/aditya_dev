import { assertSafeMediaQueryId, getMediaAssetFile } from "@/features/media/media.service";
import { AppError } from "@/lib/errors";

/**
 * Public media file serving: immutable caching + ETag on the stored WebP.
 * Only validated 24-hex asset ids are accepted.
 */
export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;

  let file;
  try {
    assertSafeMediaQueryId(id);
    file = await getMediaAssetFile(id);
  } catch (error) {
    if (error instanceof AppError) {
      return new Response("Invalid media id", {
        status: 400,
        headers: { "Cache-Control": "no-store" },
      });
    }
    throw error;
  }

  if (!file) {
    return new Response("Media not found", {
      status: 404,
      headers: { "Cache-Control": "no-store" },
    });
  }

  const etag = `"${file.size}-${new Date(file.updatedAt).getTime()}"`;
  return new Response(new Uint8Array(file.buffer), {
    status: 200,
    headers: {
      "Content-Type": file.mimeType,
      "Content-Length": String(file.buffer.length),
      "Cache-Control": "public, max-age=31536000, immutable",
      ETag: etag,
      "X-Content-Type-Options": "nosniff",
    },
  });
}
