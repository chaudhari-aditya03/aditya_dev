import { z } from "zod";
import { orderSchema } from "@/lib/validation/common";
import { isHttpsUrl } from "@/lib/validation/rules";

const optionalHttpsSchema = z
  .string()
  .trim()
  .refine(isHttpsUrl, "Must be an https:// URL")
  .nullable();

const optionalDateSchema = z.coerce.date().nullable();

export const educationInputSchema = z
  .object({
    institution: z.string().trim().max(120).nullable(),
    institutionUrl: optionalHttpsSchema,
    degree: z.string().trim().min(2).max(120),
    field: z.string().trim().max(100).nullable(),
    location: z.string().trim().max(80).nullable(),
    startDate: optionalDateSchema,
    endDate: optionalDateSchema,
    isCurrent: z.boolean().default(false),
    description: z.string().trim().max(1_500).nullable(),
    highlights: z.array(z.string().trim().min(1).max(200)).max(8),
    visible: z.boolean().default(true),
    order: orderSchema.default(0),
  })
  .strict()
  .superRefine((value, ctx) => {
    if (value.isCurrent && value.endDate !== null) {
      ctx.addIssue({
        code: "custom",
        path: ["endDate"],
        message: "Current education entries cannot have an end date",
      });
    }
    if (value.startDate && value.endDate && value.endDate.getTime() < value.startDate.getTime()) {
      ctx.addIssue({
        code: "custom",
        path: ["endDate"],
        message: "End date must be on or after the start date",
      });
    }
  });

export type EducationInput = z.infer<typeof educationInputSchema>;
