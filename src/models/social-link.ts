import { Schema } from "mongoose";
import { SOCIAL_PLATFORMS } from "@/config/content";
import { optionalHttps, optionalIconValue } from "./shared";
import { defineModel } from "./define-model";

export { SOCIAL_PLATFORMS };

export type SocialPlatform = (typeof SOCIAL_PLATFORMS)[number];

export interface SocialLink {
  platform: SocialPlatform;
  label: string;
  url: string | null;
  iconKey?: string | null;
  visible: boolean;
  order: number;
  needsReview: boolean;
  seedKey?: string;
  createdAt: Date;
  updatedAt: Date;
}

const socialLinkSchema = new Schema<SocialLink>(
  {
    platform: { type: String, required: true, enum: SOCIAL_PLATFORMS },
    label: { type: String, required: true, trim: true, minlength: 2, maxlength: 50 },
    url: {
      type: String,
      default: null,
      trim: true,
      maxlength: 2048,
      validate: { validator: optionalHttps, message: "Social URL must be https://" },
    },
    iconKey: {
      type: String,
      default: null,
      validate: { validator: optionalIconValue, message: "Unknown icon key" },
    },
    visible: { type: Boolean, default: false },
    order: { type: Number, default: 0, min: 0, max: 9999 },
    needsReview: { type: Boolean, default: false },
    seedKey: { type: String, trim: true },
  },
  { timestamps: true },
);

socialLinkSchema.index({ visible: 1, order: 1 });
socialLinkSchema.index({ seedKey: 1 }, { unique: true, sparse: true });

export const SocialLinkModel = defineModel<SocialLink>("SocialLink", socialLinkSchema);
