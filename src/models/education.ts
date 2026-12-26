import { Schema } from "mongoose";
import { createStringArrayValidator, optionalHttps } from "./shared";
import { defineModel } from "./define-model";

export interface Education {
  institution: string | null;
  institutionUrl: string | null;
  degree: string;
  field: string | null;
  location: string | null;
  startDate: Date | null;
  endDate: Date | null;
  isCurrent: boolean;
  description?: string | null;
  highlights: string[];
  visible: boolean;
  order: number;
  needsReview: boolean;
  seedKey?: string;
  createdAt: Date;
  updatedAt: Date;
}

const educationSchema = new Schema<Education>(
  {
    institution: { type: String, default: null, trim: true, maxlength: 120 },
    institutionUrl: {
      type: String,
      default: null,
      trim: true,
      maxlength: 2048,
      validate: {
        validator: optionalHttps,
        message: "Institution URL must be an https URL or null",
      },
    },
    degree: { type: String, required: true, trim: true, minlength: 2, maxlength: 120 },
    field: { type: String, default: null, trim: true, maxlength: 100 },
    location: { type: String, default: null, trim: true, maxlength: 80 },
    startDate: { type: Date, default: null },
    endDate: { type: Date, default: null },
    isCurrent: { type: Boolean, default: false },
    description: { type: String, default: null, trim: true, maxlength: 1_500 },
    highlights: {
      type: [String],
      default: [],
      validate: createStringArrayValidator({ maxItems: 8, maxLength: 200 }),
    },
    visible: { type: Boolean, default: true },
    order: { type: Number, default: 0, min: 0, max: 9999 },
    needsReview: { type: Boolean, default: false },
    seedKey: { type: String, trim: true },
  },
  { timestamps: true },
);

educationSchema.pre("validate", function validateEducationDates() {
  if (this.isCurrent && this.endDate != null) {
    this.invalidate("endDate", "Current education entries cannot have an end date");
  }
  if (this.startDate && this.endDate && this.endDate.getTime() < this.startDate.getTime()) {
    this.invalidate("endDate", "End date must be on or after the start date");
  }
});

educationSchema.index({ visible: 1, order: 1 });
educationSchema.index({ seedKey: 1 }, { unique: true, sparse: true });

export const EducationModel = defineModel<Education>("Education", educationSchema);
