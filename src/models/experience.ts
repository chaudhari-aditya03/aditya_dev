import { Schema } from "mongoose";
import { createStringArrayValidator, optionalHttps } from "./shared";
import { defineModel } from "./define-model";

export interface Experience {
  company: string;
  companyUrl: string | null;
  role: string;
  employmentType: string | null;
  location: string | null;
  startDate: Date | null;
  endDate: Date | null;
  isCurrent: boolean;
  summary?: string | null;
  description?: string | null;
  skills: string[];
  achievements: string[];
  visible: boolean;
  order: number;
  needsReview: boolean;
  seedKey?: string;
  createdAt: Date;
  updatedAt: Date;
}

const experienceSchema = new Schema<Experience>(
  {
    company: { type: String, required: true, trim: true, minlength: 2, maxlength: 100 },
    companyUrl: {
      type: String,
      default: null,
      trim: true,
      maxlength: 2048,
      validate: { validator: optionalHttps, message: "Company URL must be an https URL or null" },
    },
    role: { type: String, required: true, trim: true, minlength: 2, maxlength: 100 },
    employmentType: { type: String, default: null, trim: true, maxlength: 40 },
    location: { type: String, default: null, trim: true, maxlength: 80 },
    startDate: { type: Date, default: null },
    endDate: { type: Date, default: null },
    isCurrent: { type: Boolean, default: false },
    summary: { type: String, default: null, trim: true, maxlength: 240 },
    description: { type: String, default: null, trim: true, maxlength: 4_000 },
    skills: {
      type: [String],
      default: [],
      validate: createStringArrayValidator({ maxItems: 16, maxLength: 40 }),
    },
    achievements: {
      type: [String],
      default: [],
      validate: createStringArrayValidator({ maxItems: 10, maxLength: 240 }),
    },
    visible: { type: Boolean, default: true },
    order: { type: Number, default: 0, min: 0, max: 9999 },
    needsReview: { type: Boolean, default: false },
    seedKey: { type: String, trim: true },
  },
  { timestamps: true },
);

experienceSchema.pre("validate", function validateExperienceDates() {
  if (this.isCurrent && this.endDate != null) {
    this.invalidate("endDate", "Current roles cannot have an end date");
  }
  if (this.startDate && this.endDate && this.endDate.getTime() < this.startDate.getTime()) {
    this.invalidate("endDate", "End date must be on or after the start date");
  }
});

experienceSchema.index({ visible: 1, order: 1 });
experienceSchema.index({ seedKey: 1 }, { unique: true, sparse: true });

export const ExperienceModel = defineModel<Experience>("Experience", experienceSchema);
