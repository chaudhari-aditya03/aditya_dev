import { z } from "zod";
import { ACTIVITY_SOURCES, ACTIVITY_STATUSES } from "@/config/content";
import { linkUrlSchema, slugSchema } from "@/lib/validation/common";
import { categoryParamSchema, pageParamSchema } from "@/features/shared/query";

const activityLinkSchema = z
  .object({
    label: z.string().trim().min(1).max(40),
    href: linkUrlSchema,
  })
  .strict();

export const activityInputSchema = z
  .object({
    title: z.string().trim().min(3).max(120),
    description: z.string().trim().max(280).nullable().optional(),
    categorySlug: slugSchema.pipe(z.string().max(60)),
    occurredAt: z.coerce.date(),
    link: activityLinkSchema.nullable().default(null),
    status: z.enum(ACTIVITY_STATUSES).default("draft"),
    isSample: z.boolean().default(false),
    needsReview: z.boolean().default(false),
    source: z.enum(ACTIVITY_SOURCES).default("manual"),
    sourceRef: z.string().trim().max(200).nullable().optional(),
  })
  .strict();

export type ActivityInput = z.infer<typeof activityInputSchema>;

export const activityFilterSchema = z.object({
  category: categoryParamSchema,
  page: pageParamSchema,
});

export type ActivityFilters = z.infer<typeof activityFilterSchema>;
