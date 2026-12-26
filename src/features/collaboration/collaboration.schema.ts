import { z } from "zod";
import { OPPORTUNITY_PROGRESS, OPPORTUNITY_STATUSES, REQUEST_STATUSES } from "@/config/content";
import { emailSchema, httpsUrlSchema, orderSchema, slugSchema } from "@/lib/validation/common";
import { categoryParamSchema, enumParamSchema, pageParamSchema } from "@/features/shared/query";

const opportunityLinkSchema = z
  .object({
    label: z.string().trim().min(1).max(40),
    url: httpsUrlSchema,
  })
  .strict();

/** Strict admin input schema for a collaboration opportunity. */
export const opportunityInputSchema = z
  .object({
    title: z.string().trim().min(3).max(120),
    slug: slugSchema,
    summary: z.string().trim().min(20).max(300),
    description: z.string().trim().max(8_000).default(""),
    categorySlug: slugSchema.pipe(z.string().max(60)),
    progress: z.enum(OPPORTUNITY_PROGRESS).default("open"),
    skillsNeeded: z
      .array(z.string().trim().min(1).max(40))
      .max(10)
      .transform((values) => Array.from(new Set(values)))
      .default([]),
    links: z.array(opportunityLinkSchema).max(3).default([]),
    status: z.enum(OPPORTUNITY_STATUSES).default("draft"),
    order: orderSchema.default(0),
    isSample: z.boolean().default(false),
    needsReview: z.boolean().default(false),
  })
  .strict();

export type OpportunityInput = z.infer<typeof opportunityInputSchema>;

export const opportunityFilterSchema = z.object({
  category: categoryParamSchema,
  progress: enumParamSchema(["all", ...OPPORTUNITY_PROGRESS] as const, "all"),
  page: pageParamSchema,
});

export type OpportunityFilters = z.infer<typeof opportunityFilterSchema>;

/** Strict public submission schema for collaboration requests (no status/reference accepted). */
export const collaborationRequestInputSchema = z
  .object({
    name: z.string().trim().min(2).max(80),
    email: emailSchema,
    role: z.string().trim().min(2).max(80),
    collaborationType: z
      .string()
      .trim()
      .toLowerCase()
      .refine(
        (value) => /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(value) && value.length <= 60,
        "Choose a collaboration type",
      ),
    projectDescription: z.string().trim().min(30).max(3_000),
    links: z
      .array(httpsUrlSchema.pipe(z.string().max(500)))
      .max(5)
      .default([]),
  })
  .strict();

export type CollaborationRequestInput = z.infer<typeof collaborationRequestInputSchema>;

export const collaborationRequestUpdateSchema = z
  .object({
    status: z.enum(REQUEST_STATUSES),
    adminNotes: z.string().trim().max(4_000).nullable().optional(),
  })
  .strict();
