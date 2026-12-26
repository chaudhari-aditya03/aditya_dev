import { Schema, type Types } from "mongoose";
import { AVAILABILITY_STATUSES } from "@/config/content";
import {
  createMaxItemsValidator,
  createStringArrayValidator,
  optionalAssetUrl,
  optionalEmail,
  optionalLinkUrl,
  isValidIconValue,
  isValidSlugValue,
} from "./shared";
import { defineModel } from "./define-model";

export { AVAILABILITY_STATUSES };

export interface SiteSettings {
  key: "main";
  siteName: string;
  tagline: string;
  defaultSeo: {
    title: string;
    description: string;
    ogImageUrl?: string;
  };
  availability: {
    status: (typeof AVAILABILITY_STATUSES)[number];
    label: string;
    note?: string;
    acceptingCollaborations: boolean;
    updatedAt: Date;
  };
  hero: {
    statusLine: string;
    headingLines: string[];
    intro: string;
    primaryCta: { label: string; href: string };
    secondaryCta: { label: string; href: string };
  };
  liveStatus: {
    workStatus: string;
    currentFocus: string;
    exploring: string[];
    latestProjectId: Types.ObjectId | null;
    updatedAt: Date;
  };
  stats: {
    key: string;
    label: string;
    value: number | null;
    prefix?: string;
    suffix?: string;
    note?: string;
    isPlaceholder: boolean;
    visible: boolean;
    order: number;
  }[];
  focusAreas: {
    title: string;
    description: string;
    iconKey: string;
    note?: string;
    visible: boolean;
    order: number;
  }[];
  collaborationCta: {
    heading: string;
    body: string;
    primaryLabel: string;
    secondaryLabel: string;
  };
  contactIntro: string;
  footerNote: string;
  notificationEmail: string | null;
  createdAt: Date;
  updatedAt: Date;
}

const ctaSchema = new Schema<{ label: string; href: string }>(
  {
    label: { type: String, required: true, trim: true, minlength: 1, maxlength: 32 },
    href: {
      type: String,
      required: true,
      trim: true,
      maxlength: 2048,
      validate: {
        validator: optionalLinkUrl,
        message: "CTA href must be an internal path or https URL",
      },
    },
  },
  { _id: false },
);

const defaultSeoSchema = new Schema<SiteSettings["defaultSeo"]>(
  {
    title: { type: String, required: true, trim: true, minlength: 1, maxlength: 70 },
    description: { type: String, required: true, trim: true, minlength: 1, maxlength: 180 },
    ogImageUrl: {
      type: String,
      trim: true,
      maxlength: 2048,
      validate: { validator: optionalAssetUrl, message: "OG image URL must be https:// or /path" },
    },
  },
  { _id: false },
);

const availabilitySchema = new Schema<SiteSettings["availability"]>(
  {
    status: { type: String, enum: AVAILABILITY_STATUSES, default: "open" },
    label: {
      type: String,
      required: true,
      trim: true,
      maxlength: 60,
      default: "Open to collaboration",
    },
    note: { type: String, trim: true, maxlength: 200 },
    acceptingCollaborations: { type: Boolean, default: true },
    updatedAt: { type: Date, default: Date.now },
  },
  { _id: false },
);

const heroSchema = new Schema<SiteSettings["hero"]>(
  {
    statusLine: { type: String, required: true, trim: true, minlength: 1, maxlength: 120 },
    headingLines: {
      type: [String],
      required: true,
      validate: {
        validator: (value: unknown): boolean =>
          Array.isArray(value) &&
          value.length >= 1 &&
          value.length <= 5 &&
          value.every(
            (line) => typeof line === "string" && line.trim().length >= 1 && line.length <= 60,
          ),
        message: "Heading must have 1–5 lines of at most 60 characters each",
      },
    },
    intro: { type: String, required: true, trim: true, maxlength: 360 },
    primaryCta: { type: ctaSchema, required: true },
    secondaryCta: { type: ctaSchema, required: true },
  },
  { _id: false },
);

const liveStatusSchema = new Schema<SiteSettings["liveStatus"]>(
  {
    workStatus: { type: String, required: true, trim: true, maxlength: 120 },
    currentFocus: { type: String, required: true, trim: true, maxlength: 160 },
    exploring: {
      type: [String],
      default: [],
      validate: createStringArrayValidator({ maxItems: 8, maxLength: 40 }),
    },
    latestProjectId: { type: Schema.Types.ObjectId, ref: "Project", default: null },
    updatedAt: { type: Date, default: Date.now },
  },
  { _id: false },
);

const statSchema = new Schema<SiteSettings["stats"][number]>(
  {
    key: {
      type: String,
      required: true,
      trim: true,
      maxlength: 60,
      validate: {
        validator: (value: string) => isValidSlugValue(value, 60),
        message: "Stat key must be a slug",
      },
    },
    label: { type: String, required: true, trim: true, minlength: 1, maxlength: 48 },
    value: {
      type: Number,
      default: null,
      min: 0,
      validate: {
        validator: (value: number | null) => value == null || Number.isFinite(value),
        message: "Stat value must be a non-negative number or null",
      },
    },
    prefix: { type: String, trim: true, maxlength: 8 },
    suffix: { type: String, trim: true, maxlength: 8 },
    note: { type: String, trim: true, maxlength: 80 },
    isPlaceholder: { type: Boolean, default: false },
    visible: { type: Boolean, default: true },
    order: { type: Number, default: 0, min: 0, max: 9999 },
  },
  { _id: false },
);

const focusAreaSchema = new Schema<SiteSettings["focusAreas"][number]>(
  {
    title: { type: String, required: true, trim: true, minlength: 1, maxlength: 60 },
    description: { type: String, required: true, trim: true, minlength: 1, maxlength: 220 },
    iconKey: {
      type: String,
      required: true,
      validate: { validator: isValidIconValue, message: "Unknown icon key" },
    },
    note: { type: String, trim: true, maxlength: 120 },
    visible: { type: Boolean, default: true },
    order: { type: Number, default: 0, min: 0, max: 9999 },
  },
  { _id: false },
);

const collaborationCtaSchema = new Schema<SiteSettings["collaborationCta"]>(
  {
    heading: { type: String, required: true, trim: true, minlength: 1, maxlength: 120 },
    body: { type: String, required: true, trim: true, minlength: 1, maxlength: 300 },
    primaryLabel: { type: String, required: true, trim: true, minlength: 1, maxlength: 32 },
    secondaryLabel: { type: String, required: true, trim: true, minlength: 1, maxlength: 32 },
  },
  { _id: false },
);

const siteSettingsSchema = new Schema<SiteSettings>(
  {
    key: { type: String, enum: ["main"], unique: true, default: "main" },
    siteName: { type: String, default: "ADITYA.DEV", trim: true, maxlength: 40 },
    tagline: {
      type: String,
      default: "Building ideas into digital experiences.",
      trim: true,
      maxlength: 160,
    },
    defaultSeo: { type: defaultSeoSchema, required: true },
    availability: { type: availabilitySchema, required: true },
    hero: { type: heroSchema, required: true },
    liveStatus: { type: liveStatusSchema, required: true },
    stats: {
      type: [statSchema],
      default: [],
      validate: {
        validator: (value: unknown): boolean => {
          if (!Array.isArray(value) || value.length > 12) return false;
          const keys = value.map((item) => (item as { key?: string }).key);
          return new Set(keys).size === keys.length;
        },
        message: "At most 12 stats are allowed and keys must be unique",
      },
    },
    focusAreas: {
      type: [focusAreaSchema],
      default: [],
      validate: createMaxItemsValidator(10),
    },
    collaborationCta: { type: collaborationCtaSchema, required: true },
    contactIntro: { type: String, default: "", trim: true, maxlength: 300 },
    footerNote: { type: String, default: "", trim: true, maxlength: 200 },
    notificationEmail: {
      type: String,
      default: null,
      trim: true,
      lowercase: true,
      validate: { validator: optionalEmail, message: "Notification email is invalid" },
    },
  },
  { timestamps: true },
);

export const SiteSettingsModel = defineModel<SiteSettings>("SiteSettings", siteSettingsSchema);
