import { z } from "zod";
import { orderSchema } from "@/lib/validation/common";
import { isHttpsUrl } from "@/lib/validation/rules";

const optionalHttpsSchema = z
  .string()
  .trim()
  .refine(isHttpsUrl, "Must be an https:// URL")
  .nullable();

const optionalDateSchema = z.coerce.date().nullable();

export const experienceInputSchema = z
  .object({
    company: z.string().trim().min(2).max(100),
    companyUrl: optionalHttpsSchema,
    role: z.string().trim().min(2).max(100),
    employmentType: z.string().trim().max(40).nullable(),
    location: z.string().trim().max(80).nullable(),
    startDate: optionalDateSchema,
    endDate: optionalDateSchema,
    isCurrent: z.boolean().default(false),
    summary: z.string().trim().max(240).nullable(),
    description: z.string().trim().max(4_000).nullable(),
    skills: z
      .array(z.string().trim().min(1).max(40))
      .max(16)
      .transform((values) => Array.from(new Set(values))),
    achievements: z.array(z.string().trim().min(1).max(240)).max(10),
    visible: z.boolean().default(true),
    order: orderSchema.default(0),
  })
  .strict()
  .superRefine((value, ctx) => {
    if (value.isCurrent && value.endDate !== null) {
      ctx.addIssue({
        code: "custom",
        path: ["endDate"],
        message: "Current roles cannot have an end date",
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

export type ExperienceInput = z.infer<typeof experienceInputSchema>;
