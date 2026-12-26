import "server-only";
import mongoose, { Types } from "mongoose";
import { AppError } from "@/lib/errors";
import { isValidSlug } from "@/lib/validation/rules";

/** Shared service-layer helpers: duplicate-key detection, slug history, publish dates. */

export const MAX_PREVIOUS_SLUGS = 20;

export function isDuplicateKeyError(error: unknown): boolean {
  return (
    typeof error === "object" &&
    error !== null &&
    "code" in error &&
    (error as { code?: unknown }).code === 11000
  );
}

export function notFoundError(resource: string): AppError {
  return new AppError(`${resource} not found.`, { code: "NOT_FOUND", status: 404 });
}

export function validationError(message: string, code = "VALIDATION_ERROR"): AppError {
  return new AppError(message, { code, status: 400 });
}

export function conflictError(message: string, code = "CONFLICT"): AppError {
  return new AppError(message, { code, status: 409 });
}

export function ensureObjectId(id: string, message = "Invalid identifier"): Types.ObjectId {
  if (!Types.ObjectId.isValid(id) || !/^[0-9a-fA-F]{24}$/.test(id)) {
    throw validationError(message);
  }
  return new Types.ObjectId(id);
}

export function normalizeSlugInput(value: string): string {
  return value.trim().toLowerCase();
}

/**
 * Merge an old slug into a document's slug history when the slug changes.
 * Removes duplicates, drops the new current slug, keeps the newest 20.
 */
export function mergeSlugHistory(
  previousSlugs: readonly string[] | null | undefined,
  oldSlug: string,
  newSlug: string,
): string[] {
  const history = [...(previousSlugs ?? []), oldSlug]
    .map((slug) => slug.trim().toLowerCase())
    .filter((slug) => slug && slug !== newSlug && isValidSlug(slug));
  return Array.from(new Set(history)).slice(-MAX_PREVIOUS_SLUGS);
}

/**
 * When a slug is reused as the current slug of another document, remove it
 * from this document's history? Services call this to keep redirects unique.
 */
export function removeSlugFromHistory(previousSlugs: readonly string[], slug: string): string[] {
  return previousSlugs.filter((item) => item !== slug);
}

export interface SlugOwnerQuery {
  findOne(filter: Record<string, unknown>): { lean(): Promise<unknown> } | Promise<unknown>;
}

/** Throw a field-level conflict when another document owns the slug. */
export async function assertSlugAvailable(
  model: {
    exists(filter: Record<string, unknown>): Promise<unknown>;
  },
  slug: string,
  excludeId?: Types.ObjectId | string,
): Promise<void> {
  const filter: Record<string, unknown> = { slug };
  // Operator filters are code-constructed and explicitly trusted for Mongoose sanitizeFilter.
  if (excludeId) filter._id = mongoose.trusted({ $ne: excludeId });
  if (await model.exists(filter)) {
    throw new AppError(`The slug "${slug}" is already in use.`, {
      code: "SLUG_TAKEN",
      status: 409,
    });
  }
}

/** Preserve the original first-publish timestamp on republish; set when first published. */
export function resolvePublishedAt(
  current: Date | null | undefined,
  status: string,
  now: Date,
): Date | null {
  if (status === "published") {
    return current ?? now;
  }
  return current ?? null;
}

/** Convert an untrusted Date input to a valid Date or null. */
export function toNullableDate(value: Date | string | null | undefined): Date | null {
  if (value == null) return null;
  const date = value instanceof Date ? value : new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
}
