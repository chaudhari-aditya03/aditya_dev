import { z } from "zod";
import { ARTICLE_STATUSES } from "@/config/content";
import { imageRefSchema, seoSchema, slugSchema, tagsSchema } from "@/lib/validation/common";
import {
  categoryParamSchema,
  firstSearchParam,
  pageParamSchema,
  qParamSchema,
} from "@/features/shared/query";

export const articleInputSchema = z
  .object({
    title: z.string().trim().min(3).max(140),
    slug: slugSchema,
    excerpt: z.string().trim().min(40).max(320),
    categorySlug: slugSchema.pipe(z.string().max(60)),
    tags: tagsSchema.default([]),
    coverImage: imageRefSchema.nullable().default(null),
    content: z.string().trim().max(60_000).default(""),
    featured: z.boolean().default(false),
    status: z.enum(ARTICLE_STATUSES).default("draft"),
    isSample: z.boolean().default(false),
    needsReview: z.boolean().default(false),
    seo: seoSchema.default({ noIndex: false }),
  })
  .strict();

export type ArticleInput = z.infer<typeof articleInputSchema>;

export const articleTagFilterSchema = z.preprocess(
  firstSearchParam,
  z
    .string()
    .trim()
    .toLowerCase()
    .max(32)
    .transform((value) =>
      value && /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(value) && value.length <= 32
        ? (value as string)
        : "all",
    )
    .catch("all"),
);

export const articleFilterSchema = z.object({
  q: qParamSchema,
  category: categoryParamSchema,
  tag: articleTagFilterSchema.default("all"),
  sort: z.preprocess(firstSearchParam, z.enum(["newest", "oldest", "title"]).catch("newest")),
  page: pageParamSchema,
});

export type ArticleFilters = z.infer<typeof articleFilterSchema>;
