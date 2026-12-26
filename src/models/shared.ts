import { Schema } from "mongoose";
import { isAllowedIconKey } from "@/config/icons";
import {
  isAssetUrl,
  isHttpsUrl,
  isInternalOrHttpsUrl,
  isResumeUrl,
  isValidEmail,
  isValidSlug,
  isValidTag,
} from "@/lib/validation/rules";

/** Shared sub-document contracts (`_id: false` everywhere). */

export interface Seo {
  title?: string;
  description?: string;
  ogImageUrl?: string;
  noIndex: boolean;
}

export interface ImageRef {
  url: string;
  alt: string;
  isPlaceholder: boolean;
  width?: number;
  height?: number;
}

export interface GalleryImage extends ImageRef {
  caption?: string;
}

export function createSeoSchema() {
  return new Schema<Seo>(
    {
      title: { type: String, trim: true, maxlength: 70 },
      description: { type: String, trim: true, maxlength: 180 },
      ogImageUrl: {
        type: String,
        trim: true,
        maxlength: 2048,
        validate: {
          validator: (value: string) => isAssetUrl(value),
          message: "SEO image URL must be an https URL or internal path",
        },
      },
      noIndex: { type: Boolean, default: false },
    },
    { _id: false },
  );
}

export function createImageRefSchema(options: { caption?: boolean } = {}) {
  const fields = {
    url: {
      type: String,
      required: true,
      trim: true,
      maxlength: 2048,
      validate: {
        validator: (value: string) => isAssetUrl(value),
        message: "Image URL must be an https URL or internal path",
      },
    },
    alt: { type: String, required: true, trim: true, minlength: 1, maxlength: 160 },
    isPlaceholder: { type: Boolean, default: false },
    width: { type: Number, min: 1, max: 10_000 },
    height: { type: Number, min: 1, max: 10_000 },
    ...(options.caption
      ? {
          caption: {
            type: String,
            trim: true,
            maxlength: 160,
          },
        }
      : {}),
  };

  return new Schema<ImageRef & { caption?: string }>(fields, { _id: false });
}

/** Reusable field validators (nullable-aware). */

export function optionalHttps(value: string | null | undefined): boolean {
  return value == null || isHttpsUrl(value);
}

export function optionalAssetUrl(value: string | null | undefined): boolean {
  return value == null || isAssetUrl(value);
}

export function optionalLinkUrl(value: string | null | undefined): boolean {
  return value == null || isInternalOrHttpsUrl(value);
}

export function optionalEmail(value: string | null | undefined): boolean {
  return value == null || isValidEmail(value);
}

export function optionalResumeUrl(value: string | null | undefined): boolean {
  return value == null || isResumeUrl(value);
}

export function isValidTagValue(value: string): boolean {
  return isValidTag(value);
}

export function isValidSlugValue(value: string, max = 80): boolean {
  return isValidSlug(value, { max });
}

export function isValidIconValue(value: string): boolean {
  return isAllowedIconKey(value);
}

export function optionalIconValue(value: string | null | undefined): boolean {
  return value == null || isAllowedIconKey(value);
}

export const slugField = {
  type: String,
  required: true,
  trim: true,
  lowercase: true,
  maxlength: 80,
  validate: {
    validator: (value: string) => isValidSlug(value),
    message: "Slug must use lowercase letters, numbers, and single hyphens",
  },
};

type ArrayValidatorOptions = {
  maxItems: number;
  maxLength: number;
  minItems?: number;
  minLength?: number;
};

/** Array path validator for plain string lists (skills, achievements, tags, …). */
export function createStringArrayValidator({
  maxItems,
  maxLength,
  minItems = 0,
  minLength = 1,
}: ArrayValidatorOptions) {
  return {
    validator: (value: unknown): boolean =>
      Array.isArray(value) &&
      value.length >= minItems &&
      value.length <= maxItems &&
      value.every(
        (item) =>
          typeof item === "string" &&
          item.trim().length >= minLength &&
          item.trim().length <= maxLength,
      ),
    message: `Must contain ${minItems}–${maxItems} items, each ${minLength}–${maxLength} characters`,
  };
}

/** Validator for slug-style tag arrays (lowercase kebab, max 12 × 32). */
export const tagArrayValidator = {
  validator: (value: unknown): boolean =>
    Array.isArray(value) &&
    value.length <= 12 &&
    value.every((item) => typeof item === "string" && isValidTag(item)),
  message: "Tags must be lowercase kebab-case values of at most 32 characters (max 12)",
};

/** Validate max item count for subdocument arrays. */
export function createMaxItemsValidator(maxItems: number) {
  return {
    validator: (value: unknown): boolean => Array.isArray(value) && value.length <= maxItems,
    message: `At most ${maxItems} items are allowed`,
  };
}

/** Validate min item count for subdocument arrays. */
export function createMinItemsValidator(minItems: number) {
  return {
    validator: (value: unknown): boolean => Array.isArray(value) && value.length >= minItems,
    message: `At least ${minItems} item(s) are required`,
  };
}
