/**
 * Human-friendly, non-sequential public submission references derived from a
 * MongoDB ObjectId's suffix (for example `MSG-7F3A2C`). Pure helper so both
 * Mongoose defaults and service-level collision retries share one format.
 */
export function generateReference(prefix: "MSG" | "REQ", objectId: string): string {
  const suffix = objectId.slice(-6).toUpperCase();
  return `${prefix}-${suffix}`;
}

export function isValidReference(value: string): boolean {
  return /^[A-Z]{2,6}-[A-Z0-9]{4,12}$/.test(value);
}

/** True when a reference prefix matches the expected collection prefix. */
export function hasReferencePrefix(value: string, prefix: "MSG" | "REQ"): boolean {
  return value.startsWith(`${prefix}-`) && isValidReference(value);
}
