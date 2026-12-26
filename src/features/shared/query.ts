import { z } from "zod";
import { PUBLIC_PAGE_SIZE } from "@/config/limits";
import { escapeRegExp, isValidSlug } from "@/lib/validation/rules";

/** Shared helpers for parsing public `searchParams` and pagination. */

export function firstSearchParam(value: unknown): unknown {
  return Array.isArray(value) ? value[0] : value;
}

/** Normalize a search string; queries shorter than 2 chars are ignored. */
export function normalizeSearchQuery(value: unknown, maxLength = 100): string {
  const raw = firstSearchParam(value);
  if (typeof raw !== "string") return "";
  const normalized = raw.replace(/\s+/g, " ").trim().slice(0, maxLength);
  return normalized.length >= 2 ? normalized : "";
}

/** Escape user search text before building a case-insensitive RegExp. */
export function buildSearchRegex(query: string): RegExp {
  return new RegExp(escapeRegExp(query), "i");
}

export const qParamSchema = z.preprocess((value) => normalizeSearchQuery(value), z.string());

export const pageParamSchema = z.preprocess(
  firstSearchParam,
  z.coerce.number().int().min(1).max(10_000).catch(1),
);

/** `"all"` or a valid taxonomy slug. */
export const categoryParamSchema = z.preprocess(
  firstSearchParam,
  z
    .string()
    .trim()
    .toLowerCase()
    .max(60)
    .transform((value) =>
      value === "all" ? "all" : isValidSlug(value, { max: 60 }) ? value : "all",
    )
    .catch("all"),
);

/** Free-text tech filter, `"all"`, or a safe fallback. */
export function optionalTextParamSchema(maxLength = 40) {
  return z.preprocess(
    firstSearchParam,
    z
      .string()
      .trim()
      .max(maxLength)
      .transform((value) => value || "all")
      .catch("all"),
  );
}

/** Enum filter param with a safe fallback for unknown values. */
export function enumParamSchema<const T extends readonly [string, ...string[]]>(
  values: T,
  fallback: T[number],
) {
  return z.preprocess(
    firstSearchParam,
    z.string().trim().toLowerCase().pipe(z.enum(values)).catch(fallback),
  );
}

export interface ResolvedPagination {
  page: number;
  pageSize: number;
  skip: number;
}

export function resolvePagination(
  page: number,
  options: { pageSize?: number; maxPageSize?: number } = {},
): ResolvedPagination {
  const maxPageSize = options.maxPageSize ?? PUBLIC_PAGE_SIZE.max;
  const requested = options.pageSize ?? PUBLIC_PAGE_SIZE.default;
  const pageSize = Math.min(Math.max(1, Math.trunc(requested)), maxPageSize);
  const safePage = Number.isFinite(page) && page >= 1 ? Math.trunc(page) : 1;
  return { page: safePage, pageSize, skip: (safePage - 1) * pageSize };
}
