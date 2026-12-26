import { z } from "zod";
import { isAllowedIconKey } from "@/config/icons";
import {
  isAssetUrl,
  isHttpsUrl,
  isInternalOrHttpsUrl,
  isValidEmail,
  isValidObjectIdHex,
  isValidSlug,
  isValidTag,
} from "@/lib/validation/rules";

/**
 * Shared Zod primitives for untrusted input. Server services re-parse every
 * write payload through strict schemas built from these primitives.
 */

export const slugSchema = z
  .string()
  .trim()
  .transform((value) => value.toLowerCase())
  .pipe(
    z
      .string()
      .min(2, "Slug must be at least 2 characters")
      .max(80, "Slug must be at most 80 characters")
      .refine((value) => isValidSlug(value), "Use lowercase letters, numbers, and single hyphens"),
  );

export const tagSchema = z
  .string()
  .trim()
  .transform((value) => value.toLowerCase())
  .pipe(
    z
      .string()
      .min(1, "Tag cannot be empty")
      .max(32, "Tag must be at most 32 characters")
      .refine((value) => isValidTag(value), "Tags use lowercase letters, numbers, and hyphens"),
  );

export const tagsSchema = z
  .array(tagSchema)
  .max(12, "At most 12 tags are allowed")
  .transform((values) => Array.from(new Set(values)));

export const emailSchema = z
  .string()
  .trim()
  .transform((value) => value.toLowerCase())
  .pipe(
    z
      .string()
      .max(254, "Email is too long")
      .refine((value) => isValidEmail(value), "Enter a valid email address"),
  );

export const objectIdSchema = z
  .string()
  .trim()
  .refine((value) => isValidObjectIdHex(value), "Invalid identifier")
  .transform((value) => value.toLowerCase());

export const httpsUrlSchema = z
  .string()
  .trim()
  .refine((value) => isHttpsUrl(value), "Enter a valid https:// URL");

export const assetUrlSchema = z
  .string()
  .trim()
  .refine((value) => isAssetUrl(value), "Use an https:// URL or an internal /path");

export const linkUrlSchema = z
  .string()
  .trim()
  .refine((value) => isInternalOrHttpsUrl(value), "Use an internal /path or an https:// URL");

export const iconKeySchema = z
  .string()
  .refine((value) => isAllowedIconKey(value), "Unknown icon key");

export const seoSchema = z
  .object({
    title: z.string().trim().max(70).optional(),
    description: z.string().trim().max(180).optional(),
    ogImageUrl: assetUrlSchema.optional(),
    noIndex: z.boolean().default(false),
  })
  .strict();

export const imageRefSchema = z
  .object({
    url: assetUrlSchema,
    alt: z.string().trim().min(1).max(160),
    isPlaceholder: z.boolean().default(false),
    width: z.number().int().positive().max(10_000).optional(),
    height: z.number().int().positive().max(10_000).optional(),
  })
  .strict();

export const galleryImageSchema = imageRefSchema
  .extend({
    caption: z.string().trim().max(160).optional(),
  })
  .strict();

export const orderSchema = z.number().int().min(0).max(9999);

export const paginationSchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(48).default(12),
});
