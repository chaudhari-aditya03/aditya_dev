import { z } from "zod";
import { CATEGORY_KINDS } from "@/models/category";
import { iconKeySchema, orderSchema, slugSchema } from "@/lib/validation/common";
import { categoryParamSchema } from "@/features/shared/query";

export const categoryKindSchema = z.enum(CATEGORY_KINDS);

export const categorySlugSchema = slugSchema.pipe(z.string().max(60));

export const categorySlugFilterSchema = categoryParamSchema;

export const categoryListQuerySchema = z.object({
  kind: z.preprocess(
    (value) => (Array.isArray(value) ? value[0] : value),
    categoryKindSchema.catch("project"),
  ),
});

export const categoryInputSchema = z
  .object({
    kind: categoryKindSchema,
    name: z.string().trim().min(2).max(60),
    slug: categorySlugSchema,
    description: z.string().trim().max(200).nullable().optional(),
    iconKey: iconKeySchema.nullable().optional(),
    order: orderSchema.default(0),
    isVisible: z.boolean().default(true),
  })
  .strict();

export type CategoryInput = z.infer<typeof categoryInputSchema>;
