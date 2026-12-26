import "server-only";
import { Types } from "mongoose";
import { generateReference } from "@/lib/reference";

export type SubmissionReferencePrefix = "MSG" | "REQ";

function isDuplicateKeyError(error: unknown): boolean {
  return (
    typeof error === "object" &&
    error !== null &&
    "code" in error &&
    (error as { code?: unknown }).code === 11000
  );
}

export interface SubmissionIdentity {
  id: Types.ObjectId;
  reference: string;
}

/**
 * Derive a public reference from a fresh ObjectId and retry with a new id if
 * a reference collision ever occurs (unique index). At most 3 attempts.
 */
export async function withUniqueReference<T>(
  prefix: SubmissionReferencePrefix,
  create: (identity: SubmissionIdentity) => Promise<T>,
): Promise<T> {
  let lastError: unknown = null;

  for (let attempt = 0; attempt < 3; attempt += 1) {
    const id = new Types.ObjectId();
    const reference = generateReference(prefix, id.toString());
    try {
      return await create({ id, reference });
    } catch (error) {
      if (!isDuplicateKeyError(error)) throw error;
      lastError = error;
    }
  }

  throw lastError instanceof Error
    ? lastError
    : new Error("Could not allocate a unique submission reference");
}
