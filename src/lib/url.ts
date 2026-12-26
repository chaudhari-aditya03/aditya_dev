/**
 * URL safety helpers for owner/DB-provided links before they reach an `href`.
 * Accepts site-relative paths and absolute http(s) URLs only; everything else
 * (javascript:, data:, protocol-relative `//`, malformed values) is rejected.
 */
export function isSafePublicUrl(value: string | null | undefined): value is string {
  const trimmed = value?.trim();
  if (!trimmed) return false;
  if (trimmed.startsWith("/")) {
    return !trimmed.startsWith("//") && !trimmed.startsWith("/\\");
  }
  try {
    const url = new URL(trimmed);
    return url.protocol === "http:" || url.protocol === "https:";
  } catch {
    return false;
  }
}

/** True for same-site paths (use `next/link` instead of an external anchor). */
export function isInternalPath(value: string): boolean {
  return value.startsWith("/") && !value.startsWith("//");
}

/** `target`/`rel` attributes for an external URL; empty for internal paths. */
export function externalLinkAttributes(value: string): {
  target?: "_blank";
  rel?: "noopener noreferrer";
} {
  if (isInternalPath(value)) return {};
  return { target: "_blank", rel: "noopener noreferrer" };
}
