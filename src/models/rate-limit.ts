import { Schema } from "mongoose";
import { defineModel } from "./define-model";

/**
 * Internal fixed-window rate limit bucket with TTL cleanup.
 * Explicit fields only — this collection has no createdAt/updatedAt timestamps.
 */
export interface RateLimit {
  key: string;
  count: number;
  windowStart: Date;
  expiresAt: Date;
}

const rateLimitSchema = new Schema<RateLimit>(
  {
    key: { type: String, required: true, trim: true, maxlength: 200 },
    count: {
      type: Number,
      required: true,
      default: 0,
      min: 0,
      validate: {
        validator: (value: number) => Number.isInteger(value),
        message: "Count must be an integer",
      },
    },
    windowStart: { type: Date, required: true },
    expiresAt: { type: Date, required: true },
  },
  { timestamps: false, versionKey: false },
);

rateLimitSchema.index({ key: 1 }, { unique: true });
rateLimitSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

export const RateLimitModel = defineModel<RateLimit>("RateLimit", rateLimitSchema);
