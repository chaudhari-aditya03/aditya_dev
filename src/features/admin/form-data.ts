import "server-only";

/**
 * FormData readers for admin Server Actions. Forms are native (progressive
 * enhancement friendly); actions assemble plain objects for the strict
 * service schemas, which re-validate everything.
 */

export function str(formData: FormData, name: string): string {
  const value = formData.get(name);
  return typeof value === "string" ? value.trim() : "";
}

export function optStr(formData: FormData, name: string): string | null {
  const value = str(formData, name);
  return value === "" ? null : value;
}

export function bool(formData: FormData, name: string): boolean {
  const value = formData.get(name);
  return value === "on" || value === "true";
}

export function num(formData: FormData, name: string, fallback = 0): number {
  const value = Number(str(formData, name));
  return Number.isFinite(value) ? Math.trunc(value) : fallback;
}

/** One-item-per-line textarea → trimmed non-empty lines. */
export function lines(formData: FormData, name: string): string[] {
  return str(formData, name)
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean);
}

/** Hidden JSON input from `RepeatableFields` → parsed rows (trimmed strings). */
export function jsonRows<T extends Record<string, string>>(formData: FormData, name: string): T[] {
  const raw = str(formData, name);
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter((row): row is Record<string, unknown> => typeof row === "object" && row !== null)
      .map((row) =>
        Object.fromEntries(
          Object.entries(row).map(([key, value]) => [
            key,
            typeof value === "string" ? value.trim() : "",
          ]),
        ),
      ) as T[];
  } catch {
    return [];
  }
}

export interface FormImageValue {
  url: string;
  alt: string;
  isPlaceholder: boolean;
}

/** Image reference from prefixed fields (`${prefix}_url/_alt/_placeholder`). */
export function imageFrom(formData: FormData, prefix: string): FormImageValue | null {
  const url = str(formData, `${prefix}_url`);
  if (!url) return null;
  return {
    url,
    alt: str(formData, `${prefix}_alt`),
    isPlaceholder: bool(formData, `${prefix}_placeholder`),
  };
}

export function seoFrom(formData: FormData) {
  const seo: { title?: string; description?: string; ogImageUrl?: string; noIndex: boolean } = {
    noIndex: bool(formData, "seo_noIndex"),
  };
  const title = optStr(formData, "seo_title");
  if (title) seo.title = title;
  const description = optStr(formData, "seo_description");
  if (description) seo.description = description;
  const ogImageUrl = optStr(formData, "seo_ogImageUrl");
  if (ogImageUrl) seo.ogImageUrl = ogImageUrl;
  return seo;
}

export function statusFrom(formData: FormData, fallback = "draft"): string {
  const value = str(formData, "status");
  return value === "" ? fallback : value;
}
