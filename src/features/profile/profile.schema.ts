import { z } from "zod";
import { emailSchema } from "@/lib/validation/common";
import { isAssetUrl, isHttpsUrl, isResumeUrl } from "@/lib/validation/rules";

export const profileCompanySchema = z
  .object({
    name: z.string().trim().min(2).max(120),
    url: z
      .string()
      .trim()
      .refine(isHttpsUrl, "Company URL must be an https:// URL")
      .nullable()
      .optional(),
  })
  .strict();

export const profileResumeSchema = z
  .object({
    url: z
      .string()
      .trim()
      .refine(isResumeUrl, "Resume URL must be https:// or /resume/….pdf")
      .nullable(),
    label: z.string().trim().min(2).max(60).default("Download résumé"),
  })
  .strict();

export const philosophyItemSchema = z
  .object({
    title: z.string().trim().min(2).max(80),
    body: z.string().trim().min(2).max(400),
  })
  .strict();

const boundedStringArray = (maxItems: number, maxLength: number) =>
  z
    .array(z.string().trim().min(1).max(maxLength))
    .max(maxItems)
    .transform((values) => Array.from(new Set(values)));

/** Strict admin input schema for the Profile singleton. */
export const profileInputSchema = z
  .object({
    fullName: z.string().trim().min(2).max(100),
    headline: z.string().trim().min(2).max(100),
    role: z.string().trim().min(2).max(100),
    company: profileCompanySchema,
    shortBio: z.string().trim().min(40).max(320),
    publicEmail: emailSchema.nullable(),
    location: z.string().trim().max(80).nullable(),
    avatarUrl: z
      .string()
      .trim()
      .refine(isAssetUrl, "Avatar URL must be https:// or an internal path")
      .nullable(),
    resume: profileResumeSchema,
    story: z.string().trim().min(40).max(8_000),
    journeyIntro: z.string().trim().max(400).nullable(),
    pullQuote: z.string().trim().max(220).nullable(),
    beliefs: boundedStringArray(8, 280),
    philosophy: z.array(philosophyItemSchema).max(8),
    goals: boundedStringArray(8, 240),
    interests: boundedStringArray(12, 60),
  })
  .strict();

export type ProfileInput = z.infer<typeof profileInputSchema>;
