/**
 * Deterministic, timezone-independent date formatting for public pages.
 * All timestamps are stored/returned as UTC ISO strings; rendering must not
 * depend on the server's local timezone.
 */

const MONTHS_SHORT = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
] as const;

const MONTHS_LONG = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
] as const;

export function parseIsoDate(value: string | null | undefined): Date | null {
  if (!value) return null;
  const parsed = new Date(value);
  return Number.isNaN(parsed.getTime()) ? null : parsed;
}

/** e.g. `Dec 2025`. */
export function formatMonthYear(value: string | null | undefined): string | null {
  const date = parseIsoDate(value);
  if (!date) return null;
  return `${MONTHS_SHORT[date.getUTCMonth()]} ${date.getUTCFullYear()}`;
}

/**
 * Human-readable range: `Jan 2024 — Present`, `Jan 2022 — Dec 2024`, or null
 * when no real dates exist. Never invents a start date.
 */
export function formatDateRange(
  startIso: string | null | undefined,
  endIso: string | null | undefined,
  isCurrent = false,
): string | null {
  const start = formatMonthYear(startIso);
  const end = formatMonthYear(endIso);
  if (start && end) return `${start} — ${end}`;
  if (start) return isCurrent ? `${start} — Present` : start;
  if (isCurrent) return "Current";
  return end ?? null;
}

/** e.g. `20 DEC` — used in the activity log and compact metadata. */
export function formatLogDay(value: string | null | undefined): string {
  const date = parseIsoDate(value);
  if (!date) return "—";
  return `${String(date.getUTCDate()).padStart(2, "0")} ${MONTHS_SHORT[
    date.getUTCMonth()
  ].toUpperCase()}`;
}

/** e.g. `20 December 2025`. */
export function formatLongDate(value: string | null | undefined): string | null {
  const date = parseIsoDate(value);
  if (!date) return null;
  return `${date.getUTCDate()} ${MONTHS_LONG[date.getUTCMonth()]} ${date.getUTCFullYear()}`;
}

/** Year only (`2025`), or null. */
export function formatYear(value: string | null | undefined): string | null {
  const date = parseIsoDate(value);
  return date ? String(date.getUTCFullYear()) : null;
}

/** First name for compact terminal output (`Aditya`). */
export function firstNameOf(fullName: string | null | undefined): string | null {
  const trimmed = fullName?.trim();
  if (!trimmed) return null;
  return trimmed.split(/\s+/)[0] ?? null;
}

/** Up to two uppercase initials for monogram plates (`AC`). */
export function initialsOf(name: string): string {
  const words = name
    .trim()
    .split(/\s+/)
    .filter((word) => /[A-Za-z0-9]/.test(word));
  if (words.length === 0) return "A";
  if (words.length === 1) return words[0].slice(0, 2).toUpperCase();
  return `${words[0][0]}${words[words.length - 1][0]}`.toUpperCase();
}

/** `ecomax-ecare-crm` → `Ecomax Ecare Crm` (fallback only; DB labels win). */
export function humanizeSlug(slug: string): string {
  return slug
    .split("-")
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ");
}
