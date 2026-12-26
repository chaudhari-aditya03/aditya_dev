import { Schema } from "mongoose";
import { OPPORTUNITY_PROGRESS, OPPORTUNITY_STATUSES } from "@/config/content";
import { createMaxItemsValidator, createStringArrayValidator, slugField } from "./shared";
import { defineModel } from "./define-model";

export { OPPORTUNITY_PROGRESS, OPPORTUNITY_STATUSES };

export type OpportunityProgress = (typeof OPPORTUNITY_PROGRESS)[number];
export type OpportunityStatus = (typeof OPPORTUNITY_STATUSES)[number];

export interface OpportunityLink {
  label: string;
  url: string;
}

export interface CollaborationOpportunity {
  title: string;
  slug: string;
  summary: string;
  description: string;
  categorySlug: string;
  progress: OpportunityProgress;
  skillsNeeded: string[];
  links: OpportunityLink[];
  status: OpportunityStatus;
  publishedAt: Date | null;
  order: number;
  isSample: boolean;
  needsReview: boolean;
  seedKey?: string;
  createdAt: Date;
  updatedAt: Date;
}

const opportunityLinkSchema = new Schema<OpportunityLink>(
  {
    label: { type: String, required: true, trim: true, minlength: 1, maxlength: 40 },
    url: {
      type: String,
      required: true,
      trim: true,
      maxlength: 2048,
      validate: {
        validator: (value: string) => /^https:\/\/\S+$/i.test(value) && value.length <= 2048,
        message: "Opportunity links must be https:// URLs",
      },
    },
  },
  { _id: false },
);

const collaborationOpportunitySchema = new Schema<CollaborationOpportunity>(
  {
    title: { type: String, required: true, trim: true, minlength: 3, maxlength: 120 },
    slug: { ...slugField },
    summary: { type: String, required: true, trim: true, minlength: 20, maxlength: 300 },
    description: { type: String, default: "", trim: true, maxlength: 8_000 },
    categorySlug: { ...slugField, maxlength: 60 },
    progress: { type: String, enum: OPPORTUNITY_PROGRESS, default: "open" },
    skillsNeeded: {
      type: [String],
      default: [],
      validate: createStringArrayValidator({ maxItems: 10, maxLength: 40 }),
    },
    links: { type: [opportunityLinkSchema], default: [], validate: createMaxItemsValidator(3) },
    status: { type: String, enum: OPPORTUNITY_STATUSES, default: "draft" },
    publishedAt: { type: Date, default: null },
    order: { type: Number, default: 0, min: 0, max: 9999 },
    isSample: { type: Boolean, default: false },
    needsReview: { type: Boolean, default: false },
    seedKey: { type: String, trim: true },
  },
  { timestamps: true },
);

collaborationOpportunitySchema.index({ slug: 1 }, { unique: true });
collaborationOpportunitySchema.index({ status: 1, progress: 1, order: 1 });
collaborationOpportunitySchema.index({ seedKey: 1 }, { unique: true, sparse: true });

export const CollaborationOpportunityModel = defineModel<CollaborationOpportunity>(
  "CollaborationOpportunity",
  collaborationOpportunitySchema,
);
