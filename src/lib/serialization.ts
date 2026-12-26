/** Small, dependency-free helpers for mapping database values into DTOs. */
import type { Paginated } from "@/types/common";

export function toIsoDate(value: Date | string): string {
  return value instanceof Date ? value.toISOString() : new Date(value).toISOString();
}

export function toIsoDateOrNull(value: Date | string | null | undefined): string | null {
  if (value == null) return null;
  return toIsoDate(value);
}

export function calculateTotalPages(total: number, pageSize: number): number {
  if (total <= 0 || pageSize <= 0) return 0;
  return Math.ceil(total / pageSize);
}

export function buildPaginated<T>(
  items: T[],
  total: number,
  page: number,
  pageSize: number,
): Paginated<T> {
  return {
    items,
    total,
    page,
    pageSize,
    totalPages: calculateTotalPages(total, pageSize),
  };
}

/** Normalize user-entered display text for safe single-line summaries. */
export function normalizeWhitespace(value: string): string {
  return value.replace(/\s+/g, " ").trim();
}
