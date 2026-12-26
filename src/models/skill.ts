import { Schema } from "mongoose";
import { optionalIconValue, slugField } from "./shared";
import { defineModel } from "./define-model";

export interface Skill {
  name: string;
  slug: string;
  categorySlug: string;
  description: string;
  usageNote?: string | null;
  iconKey?: string | null;
  isCore: boolean;
  visible: boolean;
  order: number;
  needsReview: boolean;
  seedKey?: string;
  createdAt: Date;
  updatedAt: Date;
}

const skillSchema = new Schema<Skill>(
  {
    name: { type: String, required: true, trim: true, minlength: 1, maxlength: 40 },
    slug: { ...slugField },
    categorySlug: { ...slugField, maxlength: 60 },
    description: { type: String, required: true, trim: true, minlength: 20, maxlength: 320 },
    usageNote: { type: String, default: null, trim: true, maxlength: 200 },
    iconKey: {
      type: String,
      default: null,
      validate: { validator: optionalIconValue, message: "Unknown icon key" },
    },
    isCore: { type: Boolean, default: false },
    visible: { type: Boolean, default: true },
    order: { type: Number, default: 0, min: 0, max: 9999 },
    needsReview: { type: Boolean, default: false },
    seedKey: { type: String, trim: true },
  },
  { timestamps: true },
);

skillSchema.index({ slug: 1 }, { unique: true });
skillSchema.index({ visible: 1, categorySlug: 1, order: 1 });
skillSchema.index({ seedKey: 1 }, { unique: true, sparse: true });

export const SkillModel = defineModel<Skill>("Skill", skillSchema);
