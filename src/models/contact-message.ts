import { Schema } from "mongoose";
import { CONTACT_STATUSES } from "@/config/content";
import { generateReference, isValidReference } from "@/lib/reference";
import { isValidEmail } from "@/lib/validation/rules";
import { defineModel } from "./define-model";

export { CONTACT_STATUSES };

export type ContactStatus = (typeof CONTACT_STATUSES)[number];

export interface ContactMessage {
  reference: string;
  name: string;
  email: string;
  subject: string;
  message: string;
  status: ContactStatus;
  adminNotes?: string | null;
  ipHash: string | null;
  userAgent: string | null;
  notificationSentAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

const contactMessageSchema = new Schema<ContactMessage>(
  {
    reference: {
      type: String,
      required: true,
      trim: true,
      uppercase: true,
      validate: {
        validator: (value: string) => isValidReference(value),
        message: "Reference must look like MSG-7F3A2C",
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
    subject: { type: String, required: true, trim: true, minlength: 3, maxlength: 120 },
    message: { type: String, required: true, trim: true, minlength: 20, maxlength: 4000 },
    status: { type: String, enum: CONTACT_STATUSES, default: "new" },
    adminNotes: { type: String, default: null, trim: true, maxlength: 4_000, select: false },
    ipHash: { type: String, default: null, trim: true, maxlength: 128 },
    userAgent: { type: String, default: null, trim: true, maxlength: 300 },
    notificationSentAt: { type: Date, default: null },
  },
  { timestamps: true },
);

contactMessageSchema.pre("validate", function assignReference() {
  if (!this.reference && this._id) {
    this.reference = generateReference("MSG", this._id.toString());
  }
});

contactMessageSchema.index({ reference: 1 }, { unique: true });
contactMessageSchema.index({ status: 1, createdAt: -1 });
contactMessageSchema.index({ createdAt: -1 });
contactMessageSchema.index({ email: 1, createdAt: -1 });

export const ContactMessageModel = defineModel<ContactMessage>(
  "ContactMessage",
  contactMessageSchema,
);
