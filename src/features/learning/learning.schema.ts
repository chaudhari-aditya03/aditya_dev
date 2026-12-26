import { z } from "zod";
import { LEARNING_DIFFICULTIES, LEARNING_KINDS, LEARNING_STATUSES } from "@/config/content";
import { httpsUrlSchema, seoSchema, slugSchema, tagsSchema } from "@/lib/validation/common";
import {
  categoryParamSchema,
  enumParamSchema,
  firstSearchParam,
  pageParamSchema,
  qParamSchema,
} from "@/features/shared/query";

const roadmapStepSchema = z
  .object({
    title: z.string().trim().min(2).max(100),
    description: z.string().trim().min(2).max(500),
    resourceSlugs: z.array(slugSchema).max(14).optional(),
  })
  .strict();

const externalReferenceSchema = z
  .object({
    title: z.string().trim().min(2).max(120),
    url: httpsUrlSchema,
  })
  .strict();

export const learningResourceInputSchema = z
  .object({
    title: z.string().trim().min(3).max(140),
    slug: slugSchema,
    kind: z.enum(LEARNING_KINDS),
    categorySlug: slugSchema.pipe(z.string().max(60)),
    difficulty: z.enum(LEARNING_DIFFICULTIES).default("beginner"),
    summary: z.string().trim().min(30).max(300),
    content: z.string().trim().max(60_000).default(""),
    roadmapSteps: z.array(roadmapStepSchema).max(14).default([]),
    externalReferences: z.array(externalReferenceSchema).max(12).default([]),
    tags: tagsSchema.default([]),
    featured: z.boolean().default(false),
    status: z.enum(LEARNING_STATUSES).default("draft"),
    isSample: z.boolean().default(false),
    needsReview: z.boolean().default(false),
    seo: seoSchema.default({ noIndex: false }),
  })
  .strict();

export type LearningResourceInput = z.infer<typeof learningResourceInputSchema>;

export const learningFilterSchema = z.object({
  q: qParamSchema,
  category: categoryParamSchema,
  kind: enumParamSchema(["all", ...LEARNING_KINDS] as const, "all"),
  difficulty: enumParamSchema(["all", ...LEARNING_DIFFICULTIES] as const, "all"),
  sort: z.preprocess(firstSearchParam, z.enum(["newest", "oldest", "title"]).catch("newest")),
  page: pageParamSchema,
});

export type LearningFilters = z.infer<typeof learningFilterSchema>;
