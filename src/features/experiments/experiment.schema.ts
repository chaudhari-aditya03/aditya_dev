import { z } from "zod";
import { EXPERIMENT_STATUSES } from "@/config/content";
import { isAllowedDemoKey } from "@/config/demo-registry";
import {
  httpsUrlSchema,
  imageRefSchema,
  orderSchema,
  seoSchema,
  slugSchema,
  tagsSchema,
} from "@/lib/validation/common";
import {
  categoryParamSchema,
  firstSearchParam,
  pageParamSchema,
  qParamSchema,
} from "@/features/shared/query";

export const demoKeySchema = z
  .string()
  .trim()
  .refine((value) => isAllowedDemoKey(value), "Demo key is not registered");

export const experimentInputSchema = z
  .object({
    title: z.string().trim().min(3).max(120),
    slug: slugSchema,
    summary: z.string().trim().min(20).max(300),
    categorySlug: slugSchema.pipe(z.string().max(60)),
    tags: tagsSchema.default([]),
    techStack: z
      .array(z.string().trim().min(1).max(40))
      .max(12)
      .transform((values) => Array.from(new Set(values)))
      .default([]),
    thumbnail: imageRefSchema.nullable().default(null),
    description: z.string().trim().max(20_000).default(""),
    demoKey: demoKeySchema.nullable().default(null),
    externalDemoUrl: httpsUrlSchema.nullable().default(null),
    repoUrl: httpsUrlSchema.nullable().default(null),
    featured: z.boolean().default(false),
    order: orderSchema.default(0),
    status: z.enum(EXPERIMENT_STATUSES).default("draft"),
    isSample: z.boolean().default(false),
    needsReview: z.boolean().default(false),
    seo: seoSchema.default({ noIndex: false }),
  })
  .strict();

export type ExperimentInput = z.infer<typeof experimentInputSchema>;

export const experimentFilterSchema = z.object({
  q: qParamSchema,
  category: categoryParamSchema,
  sort: z.preprocess(firstSearchParam, z.enum(["order", "newest", "title"]).catch("order")),
  page: pageParamSchema,
});

export type ExperimentFilters = z.infer<typeof experimentFilterSchema>;
