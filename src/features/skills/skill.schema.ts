import { z } from "zod";
import { iconKeySchema, orderSchema } from "@/lib/validation/common";
import { isValidSlug } from "@/lib/validation/rules";

export const skillInputSchema = z
  .object({
    name: z.string().trim().min(1).max(40),
    slug: z
      .string()
      .trim()
      .toLowerCase()
      .refine(
        (value) => isValidSlug(value),
        "Slug must use lowercase letters, numbers, and single hyphens",
      ),
    categorySlug: z
      .string()
      .trim()
      .toLowerCase()
      .refine((value) => isValidSlug(value, { max: 60 }), "Category slug is invalid"),
    description: z.string().trim().min(20).max(320),
    usageNote: z.string().trim().max(200).nullable().optional(),
    iconKey: iconKeySchema.nullable().optional(),
    isCore: z.boolean().default(false),
    visible: z.boolean().default(true),
    order: orderSchema.default(0),
  })
  .strict();

export type SkillInput = z.infer<typeof skillInputSchema>;
