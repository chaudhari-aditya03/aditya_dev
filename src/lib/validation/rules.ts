/**
 * Pure validation rules shared by Mongoose schemas and Zod input validation.
 * Keeping them framework-free avoids duplicating URL, slug, and email logic.
 */

export const SLUG_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
export const OBJECT_ID_PATTERN = /^[0-9a-fA-F]{24}$/;
export const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export function isValidSlug(value: string, options: { min?: number; max?: number } = {}): boolean {
  const { min = 2, max = 80 } = options;
  return value.length >= min && value.length <= max && SLUG_PATTERN.test(value);
}

export function isValidTag(value: string): boolean {
  return value.length >= 1 && value.length <= 32 && SLUG_PATTERN.test(value);
}

export function isValidEmail(value: string): boolean {
  return value.length <= 254 && EMAIL_PATTERN.test(value);
}

export function isValidObjectIdHex(value: string): boolean {
  return OBJECT_ID_PATTERN.test(value);
}

/** External links must be absolute https URLs (no credentials or whitespace). */
export function isHttpsUrl(value: string): boolean {
  if (typeof value !== "string" || value.length === 0 || value.length > 2048) return false;
  if (/\s/.test(value)) return false;

  try {
    const url = new URL(value);
    return url.protocol === "https:" && Boolean(url.hostname) && !url.username && !url.password;
  } catch {
    return false;
  }
}

/** Internal absolute path (never protocol-relative or backslash tricks). */
export function isInternalPath(value: string): boolean {
  return (
    typeof value === "string" &&
    value.length > 1 &&
    value.length <= 2048 &&
    value.startsWith("/") &&
    !value.startsWith("//") &&
    !value.includes("\\") &&
    !/\s/.test(value)
  );
}

/** Asset URLs: internal `/…` or absolute `https://…`. */
export function isAssetUrl(value: string): boolean {
  return isInternalPath(value) || isHttpsUrl(value);
}

/** Internal navigation hrefs or absolute `https://…` links. */
export function isInternalOrHttpsUrl(value: string): boolean {
  return isInternalPath(value) || isHttpsUrl(value);
}

/** Resume URL: absolute https URL or local `/resume/….pdf` path. */
export function isResumeUrl(value: string): boolean {
  if (isHttpsUrl(value)) return true;
  return (
    isInternalPath(value) && value.startsWith("/resume/") && value.toLowerCase().endsWith(".pdf")
  );
}

/** Escape user input before building a RegExp (search/filter queries). */
export function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}
