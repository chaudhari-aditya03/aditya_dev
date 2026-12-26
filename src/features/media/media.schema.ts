import { z } from "zod";

/** Optional alt text supplied at upload or edited later in the media library. */
export const mediaAltSchema = z.string().trim().min(1).max(160).nullable();

export const mediaUploadMetaSchema = z
  .object({
    alt: mediaAltSchema.optional(),
    originalName: z.string().trim().max(260).nullable().optional(),
  })
  .strict();

export type MediaUploadMeta = z.infer<typeof mediaUploadMetaSchema>;
