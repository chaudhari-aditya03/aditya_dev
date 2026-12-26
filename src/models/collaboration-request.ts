import { Schema } from "mongoose";
import { REQUEST_STATUSES } from "@/config/content";
import { generateReference, isValidReference } from "@/lib/reference";
import { isValidEmail } from "@/lib/validation/rules";
import { defineModel } from "./define-model";

export { REQUEST_STATUSES };

export type RequestStatus = (typeof REQUEST_STATUSES)[number];

export interface CollaborationRequest {
  reference: string;
  name: string;
  email: string;
  role: string;
  collaborationType: string;
  projectDescription: string;
  links: string[];
  status: RequestStatus;
  adminNotes?: string | null;
  ipHash: string | null;
  userAgent: string | null;
  notificationSentAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

const collaborationRequestSchema = new Schema<CollaborationRequest>(
  {
    reference: {
      type: String,
      required: true,
      trim: true,
      uppercase: true,
      validate: {
        validator: (value: string) => isValidReference(value),
        message: "Reference must look like REQ-8F3A2C",
      },
    },
    name: { type: String, required: true, trim: true, minlength: 2, maxlength: 80 },
    email: {
      type: String,
      required: true,
      trim: true,
      lowercase: true,
      maxlength: 254,
      validate: { validator: (value: string) => isValidEmail(value), message: "Email is invalid" },
    },
    role: { type: String, required: true, trim: true, minlength: 2, maxlength: 80 },
    collaborationType: {
      type: String,
      required: true,
      trim: true,
      lowercase: true,
      maxlength: 60,
      validate: {
        validator: (value: string) => /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(value),
        message: "Collaboration type must be a category slug",
      },
    },
    projectDescription: {
      type: String,
      required: true,
      trim: true,
      minlength: 30,
      maxlength: 3000,
    },
    links: {
      type: [String],
      default: [],
      validate: {
        validator: (value: unknown): boolean =>
          Array.isArray(value) &&
          value.length <= 5 &&
          value.every(
            (item) =>
              typeof item === "string" &&
              item.length <= 500 &&
              /^https:\/\/\S+$/i.test(item) &&
              !/[\s]/.test(item),
          ),
        message: "Links must be up to 5 https:// URLs",
      },
    },
    status: { type: String, enum: REQUEST_STATUSES, default: "new" },
    adminNotes: { type: String, default: null, trim: true, maxlength: 4_000, select: false },
    ipHash: { type: String, default: null, trim: true, maxlength: 128 },
    userAgent: { type: String, default: null, trim: true, maxlength: 300 },
    notificationSentAt: { type: Date, default: null },
  },
  { timestamps: true },
);

collaborationRequestSchema.pre("validate", function assignReference() {
  if (!this.reference && this._id) {
    this.reference = generateReference("REQ", this._id.toString());
  }
});

collaborationRequestSchema.index({ reference: 1 }, { unique: true });
collaborationRequestSchema.index({ status: 1, createdAt: -1 });
collaborationRequestSchema.index({ createdAt: -1 });
collaborationRequestSchema.index({ email: 1, createdAt: -1 });

export const CollaborationRequestModel = defineModel<CollaborationRequest>(
  "CollaborationRequest",
  collaborationRequestSchema,
);
