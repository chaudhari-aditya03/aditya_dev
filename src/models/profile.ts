import { Schema } from "mongoose";
import {
  optionalAssetUrl,
  optionalEmail,
  optionalHttps,
  optionalResumeUrl,
  createStringArrayValidator,
  createMaxItemsValidator,
} from "./shared";
import { defineModel } from "./define-model";

export interface Profile {
  key: "main";
  fullName: string;
  headline: string;
  role: string;
  company: {
    name: string;
    url?: string | null;
  };
  shortBio: string;
  publicEmail: string | null;
  location: string | null;
  avatarUrl: string | null;
  resume: {
    url: string | null;
    label: string;
    updatedAt: Date | null;
  };
  story: string;
  journeyIntro: string | null;
  pullQuote: string | null;
  beliefs: string[];
  philosophy: { title: string; body: string }[];
  goals: string[];
  interests: string[];
  needsReview: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const companySchema = new Schema<Profile["company"]>(
  {
    name: { type: String, required: true, trim: true, minlength: 2, maxlength: 120 },
    url: {
      type: String,
      default: null,
      trim: true,
      maxlength: 2048,
      validate: { validator: optionalHttps, message: "Company URL must be https://" },
    },
  },
  { _id: false },
);

const resumeSchema = new Schema<Profile["resume"]>(
  {
    url: {
      type: String,
      default: null,
      trim: true,
      maxlength: 2048,
      validate: {
        validator: optionalResumeUrl,
        message: "Resume URL must be https:// or an internal /resume/….pdf path",
      },
    },
    label: { type: String, default: "Download résumé", trim: true, minlength: 2, maxlength: 60 },
    updatedAt: { type: Date, default: null },
  },
  { _id: false },
);

const philosophyItemSchema = new Schema<Profile["philosophy"][number]>(
  {
    title: { type: String, required: true, trim: true, minlength: 2, maxlength: 80 },
    body: { type: String, required: true, trim: true, minlength: 2, maxlength: 400 },
  },
  { _id: false },
);

const profileSchema = new Schema<Profile>(
  {
    key: { type: String, enum: ["main"], unique: true, default: "main" },
    fullName: { type: String, required: true, trim: true, minlength: 2, maxlength: 100 },
    headline: { type: String, required: true, trim: true, minlength: 2, maxlength: 100 },
    role: { type: String, required: true, trim: true, minlength: 2, maxlength: 100 },
    company: { type: companySchema, required: true },
    shortBio: { type: String, required: true, trim: true, minlength: 40, maxlength: 320 },
    publicEmail: {
      type: String,
      default: null,
      trim: true,
      lowercase: true,
      validate: { validator: optionalEmail, message: "Public email is invalid" },
    },
    location: { type: String, default: null, trim: true, maxlength: 80 },
    avatarUrl: {
      type: String,
      default: null,
      trim: true,
      maxlength: 2048,
      validate: { validator: optionalAssetUrl, message: "Avatar URL must be https:// or /path" },
    },
    resume: {
      type: resumeSchema,
      default: () => ({ url: null, label: "Download résumé", updatedAt: null }),
    },
    story: { type: String, required: true, trim: true, minlength: 40, maxlength: 8000 },
    journeyIntro: { type: String, default: null, trim: true, maxlength: 400 },
    pullQuote: { type: String, default: null, trim: true, maxlength: 220 },
    beliefs: {
      type: [String],
      default: [],
      validate: createStringArrayValidator({ maxItems: 8, maxLength: 280 }),
    },
    philosophy: {
      type: [philosophyItemSchema],
      default: [],
      validate: createMaxItemsValidator(8),
    },
    goals: {
      type: [String],
      default: [],
      validate: createStringArrayValidator({ maxItems: 8, maxLength: 240 }),
    },
    interests: {
      type: [String],
      default: [],
      validate: createStringArrayValidator({ maxItems: 12, maxLength: 60 }),
    },
    needsReview: { type: Boolean, default: true },
  },
  { timestamps: true },
);

export const ProfileModel = defineModel<Profile>("Profile", profileSchema);
