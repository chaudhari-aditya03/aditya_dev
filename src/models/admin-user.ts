import { Schema } from "mongoose";
import { isValidEmail } from "@/lib/validation/rules";
import { defineModel } from "./define-model";

export type AdminRole = "owner" | "admin";

export interface AdminUser {
  name: string;
  email: string;
  /** Argon2id encoded hash — never selected by default. */
  passwordHash: string;
  role: AdminRole;
  isActive: boolean;
  failedLoginAttempts: number;
  lockedUntil: Date | null;
  lastLoginAt: Date | null;
  passwordChangedAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

const adminUserSchema = new Schema<AdminUser>(
  {
    name: {
      type: String,
      required: true,
      trim: true,
      minlength: 2,
      maxlength: 80,
      default: "Aditya",
    },
    email: {
      type: String,
      required: true,
      trim: true,
      lowercase: true,
      maxlength: 254,
      validate: {
        validator: (value: string) => isValidEmail(value),
        message: "Email address is invalid",
      },
    },
    passwordHash: {
      type: String,
      required: true,
      select: false,
    },
    role: {
      type: String,
      enum: ["owner", "admin"],
      default: "owner",
    },
    isActive: { type: Boolean, default: true },
    failedLoginAttempts: { type: Number, default: 0, min: 0 },
    lockedUntil: { type: Date, default: null },
    lastLoginAt: { type: Date, default: null },
    passwordChangedAt: { type: Date, default: null },
  },
  { timestamps: true },
);

adminUserSchema.index({ email: 1 }, { unique: true });

export const AdminUserModel = defineModel<AdminUser>("AdminUser", adminUserSchema);
