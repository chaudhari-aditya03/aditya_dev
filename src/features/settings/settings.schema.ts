import { z } from "zod";
import { AVAILABILITY_STATUSES } from "@/config/content";
import {
  assetUrlSchema,
  emailSchema,
  iconKeySchema,
  linkUrlSchema,
  objectIdSchema,
  orderSchema,
} from "@/lib/validation/common";
import { isValidSlug } from "@/lib/validation/rules";

const boundedText = (min: number, max: number) => z.string().trim().min(min).max(max);

export const siteCtaSchema = z
  .object({
    label: boundedText(1, 32),
    href: linkUrlSchema,
  })
  .strict();

export const siteStatSchema = z
  .object({
    key: z
      .string()
      .trim()
      .max(60)
      .refine((value) => isValidSlug(value, { max: 60 }), "Stat key must be a slug"),
    label: boundedText(1, 48),
    value: z
      .number()
      .refine(Number.isFinite, "Stat value must be finite")
      .min(0)
      .nullable()
      .default(null),
    prefix: z.string().trim().max(8).optional(),
    suffix: z.string().trim().max(8).optional(),
    note: z.string().trim().max(80).optional(),
    isPlaceholder: z.boolean().default(false),
    visible: z.boolean().default(true),
    order: orderSchema.default(0),
  })
  .strict();

export const siteFocusAreaSchema = z
  .object({
    title: boundedText(1, 60),
    description: boundedText(1, 220),
    iconKey: iconKeySchema,
    note: z.string().trim().max(120).optional(),
    visible: z.boolean().default(true),
    order: orderSchema.default(0),
  })
  .strict();

const defaultSeoSchema = z
  .object({
    title: boundedText(1, 70),
    description: boundedText(1, 180),
    ogImageUrl: assetUrlSchema.optional(),
  })
  .strict();

const availabilitySchema = z
  .object({
    status: z.enum(AVAILABILITY_STATUSES).default("open"),
    label: boundedText(1, 60),
    note: z.string().trim().max(200).optional(),
    acceptingCollaborations: z.boolean(),
  })
  .strict();

const heroSchema = z
  .object({
    statusLine: boundedText(1, 120),
    headingLines: z.array(z.string().trim().min(1).max(60)).min(1).max(5),
    intro: boundedText(1, 360),
    primaryCta: siteCtaSchema,
    secondaryCta: siteCtaSchema,
  })
  .strict();

const liveStatusSchema = z
  .object({
    workStatus: boundedText(1, 120),
    currentFocus: boundedText(1, 160),
    exploring: z.array(z.string().trim().min(1).max(40)).max(8).default([]),
    latestProjectId: objectIdSchema.nullable().optional(),
  })
  .strict();

const collaborationCtaSchema = z
  .object({
    heading: boundedText(1, 120),
    body: boundedText(1, 300),
    primaryLabel: boundedText(1, 32),
    secondaryLabel: boundedText(1, 32),
  })
  .strict();

/** Strict admin input schema for the SiteSettings singleton. */
export const siteSettingsInputSchema = z
  .object({
    siteName: boundedText(1, 40),
    tagline: boundedText(1, 160),
    defaultSeo: defaultSeoSchema,
    availability: availabilitySchema,
    hero: heroSchema,
    liveStatus: liveStatusSchema,
    stats: z
      .array(siteStatSchema)
      .max(12)
      .refine(
        (stats) => new Set(stats.map((stat) => stat.key)).size === stats.length,
        "Stat keys must be unique",
      ),
    focusAreas: z.array(siteFocusAreaSchema).max(10),
    collaborationCta: collaborationCtaSchema,
    contactIntro: z.string().trim().max(300),
    footerNote: z.string().trim().max(200),
    notificationEmail: emailSchema.nullable(),
  })
  .strict();

export type SiteSettingsInput = z.infer<typeof siteSettingsInputSchema>;
