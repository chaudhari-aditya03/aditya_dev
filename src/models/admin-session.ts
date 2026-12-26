import { Schema, type Types } from "mongoose";
import { defineModel } from "./define-model";

export interface AdminSession {
  adminUserId: Types.ObjectId;
  /** SHA-256 hex of the raw session token — never selected by default. */
  tokenHash: string;
  expiresAt: Date;
  lastUsedAt: Date;
  revokedAt: Date | null;
  ipHash: string | null;
  userAgent: string | null;
  createdAt: Date;
  updatedAt: Date;
}

const adminSessionSchema = new Schema<AdminSession>(
  {
    adminUserId: { type: Schema.Types.ObjectId, ref: "AdminUser", required: true },
    tokenHash: { type: String, required: true, select: false },
    expiresAt: { type: Date, required: true },
    lastUsedAt: { type: Date, required: true, default: Date.now },
    revokedAt: { type: Date, default: null },
    ipHash: { type: String, default: null },
    userAgent: { type: String, default: null, maxlength: 300 },
  },
  { timestamps: true },
);

adminSessionSchema.index({ tokenHash: 1 }, { unique: true });
adminSessionSchema.index({ adminUserId: 1, revokedAt: 1 });
// TTL cleanup is best-effort (MongoDB's monitor runs roughly every 60 s);
// session validation always checks timestamps explicitly.
adminSessionSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

export const AdminSessionModel = defineModel<AdminSession>("AdminSession", adminSessionSchema);
