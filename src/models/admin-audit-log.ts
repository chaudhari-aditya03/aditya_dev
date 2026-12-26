import { Schema, type Types } from "mongoose";
import { AUDIT_ACTIONS, AUDIT_RESOURCES } from "@/config/content";
import { defineModel } from "./define-model";

export { AUDIT_ACTIONS, AUDIT_RESOURCES };

export type AuditAction = (typeof AUDIT_ACTIONS)[number];
export type AuditResource = (typeof AUDIT_RESOURCES)[number];

export interface AdminAuditLog {
  adminUserId: Types.ObjectId;
  actorEmail: string;
  action: AuditAction;
  resource: AuditResource;
  resourceId: string | null;
  summary: string;
  createdAt: Date;
}

const adminAuditLogSchema = new Schema<AdminAuditLog>(
  {
    adminUserId: { type: Schema.Types.ObjectId, ref: "AdminUser", required: true },
    actorEmail: { type: String, required: true, trim: true, lowercase: true, maxlength: 254 },
    action: { type: String, required: true, enum: AUDIT_ACTIONS },
    resource: { type: String, required: true, enum: AUDIT_RESOURCES },
    resourceId: { type: String, default: null, maxlength: 64 },
    summary: { type: String, required: true, trim: true, maxlength: 240 },
    // Audit entries are append-only: only createdAt exists.
    createdAt: { type: Date, default: Date.now, immutable: true },
  },
  { timestamps: false },
);

adminAuditLogSchema.index({ createdAt: -1 });
adminAuditLogSchema.index({ adminUserId: 1, createdAt: -1 });

export const AdminAuditLogModel = defineModel<AdminAuditLog>("AdminAuditLog", adminAuditLogSchema);
