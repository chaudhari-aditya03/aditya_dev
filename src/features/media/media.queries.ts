import "server-only";
import { getMediaAssetFile } from "./media.service";
import type { MediaAssetFileDTO } from "./media.types";

/**
 * Read a public media asset for the serving Route Handler.
 * HTTP responses are cached with `Cache-Control: public, max-age=31536000,
 * immutable` by the route because media URLs are content-addressed and never
 * mutated in place (alt edits do not change the URL or bytes).
 */
export async function getPublicMediaAsset(id: string): Promise<MediaAssetFileDTO | null> {
  return getMediaAssetFile(id.trim().toLowerCase());
}
