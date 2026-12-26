import { Schema } from "mongoose";
import { CATEGORY_KINDS } from "@/config/content";
import { isValidSlugValue, optionalIconValue } from "./shared";
import { defineModel } from "./define-model";

export { CATEGORY_KINDS };

export type CategoryKind = (typeof CATEGORY_KINDS)[number];

export interface Category {
  kind: CategoryKind;
  name: string;
  slug: string;
  description?: string | null;
  iconKey?: string | null;
  order: number;
  isVisible: boolean;
  seedKey?: string;
  createdAt: Date;
  updatedAt: Date;
}

const categorySchema = new Schema<Category>(
  {
    kind: { type: String, required: true, enum: CATEGORY_KINDS },
    name: { type: String, required: true, trim: true, minlength: 2, maxlength: 60 },
    slug: {
      type: String,
      required: true,
      trim: true,
      lowercase: true,
      maxlength: 60,
      validate: {
        validator: (value: string) => isValidSlugValue(value, 60),
        message: "Category slug must use lowercase letters, numbers, and single hyphens",
      },
    },
    description: { type: String, default: null, trim: true, maxlength: 200 },
    iconKey: {
      type: String,
      default: null,
      validate: { validator: optionalIconValue, message: "Unknown icon key" },
    },
    order: { type: Number, default: 0, min: 0, max: 9999 },
    isVisible: { type: Boolean, default: true },
    seedKey: { type: String, trim: true },
  },
  { timestamps: true },
);

categorySchema.index({ kind: 1, slug: 1 }, { unique: true });
categorySchema.index({ kind: 1, isVisible: 1, order: 1 });
categorySchema.index({ seedKey: 1 }, { unique: true, sparse: true });

export const CategoryModel = defineModel<Category>("Category", categorySchema);
