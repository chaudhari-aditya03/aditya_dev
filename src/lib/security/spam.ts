/**
 * Lightweight spam heuristics shared by public contact/collaboration forms:
 * hidden honeypot field, minimum fill time, maximum form age, and link count.
 * These are pure helpers so server handlers can compose them before Turnstile
 * and rate limiting.
 */

export const HONEYPOT_FIELD = "website";
export const MIN_FORM_FILL_MS = 3_000;
export const MAX_FORM_AGE_MS = 12 * 60 * 60 * 1_000;
export const DEFAULT_MAX_LINKS = 3;

/** True when the hidden honeypot field contains anything. */
export function isHoneypotFilled(value: unknown): boolean {
  if (value == null) return false;
  if (typeof value === "string") return value.trim().length > 0;
  return true;
}

export type FormTimingReason = "missing" | "invalid" | "too_fast" | "expired";

export interface FormTimingResult {
  ok: boolean;
  reason?: FormTimingReason;
  elapsedMs?: number;
}

function parseStartedAt(value: unknown): number | null {
  if (typeof value === "number") return Number.isFinite(value) ? value : null;
  if (typeof value === "string") {
    const trimmed = value.trim();
    if (!trimmed) return null;
    if (/^\d{10,16}$/.test(trimmed)) {
      const parsed = Number(trimmed);
      return Number.isFinite(parsed) ? parsed : null;
    }
    const parsed = Date.parse(trimmed);
    return Number.isNaN(parsed) ? null : parsed;
  }
  return null;
}

export interface FormTimingOptions {
  now?: number;
  minFillMs?: number;
  maxAgeMs?: number;
}

/** Reject missing clients timestamps, sub-3s submissions, and stale forms. */
export function evaluateFormTiming(
  startedAt: unknown,
  options: FormTimingOptions = {},
): FormTimingResult {
  const started = parseStartedAt(startedAt);
  if (startedAt == null || startedAt === "") return { ok: false, reason: "missing" };
  if (started === null) return { ok: false, reason: "invalid" };

  const now = options.now ?? Date.now();
  const minFillMs = options.minFillMs ?? MIN_FORM_FILL_MS;
  const maxAgeMs = options.maxAgeMs ?? MAX_FORM_AGE_MS;
  const elapsedMs = now - started;

  if (elapsedMs < minFillMs) return { ok: false, reason: "too_fast", elapsedMs };
  if (elapsedMs > maxAgeMs) return { ok: false, reason: "expired", elapsedMs };

  return { ok: true, elapsedMs };
}

/** Count http(s) URLs and bare `www.` links in free text. */
export function countLinks(text: string): number {
  if (!text) return 0;
  const matches = text.match(/(?:https?:\/\/|www\.)[^\s<>"']+/gi);
  return matches?.length ?? 0;
}

export type SpamReason = "honeypot" | FormTimingReason | "too_many_links";

export interface SpamSignalInput extends FormTimingOptions {
  honeypot?: unknown;
  startedAt?: unknown;
  text?: string;
  maxLinks?: number;
}

export interface SpamSignalResult {
  ok: boolean;
  reason?: SpamReason;
}

/** Combined spam-signal evaluation (Turnstile and rate limits run separately). */
export function evaluateSpamSignals(input: SpamSignalInput): SpamSignalResult {
  if (isHoneypotFilled(input.honeypot)) {
    return { ok: false, reason: "honeypot" };
  }

  const timing = evaluateFormTiming(input.startedAt, {
    now: input.now,
    minFillMs: input.minFillMs,
    maxAgeMs: input.maxAgeMs,
  });
  if (!timing.ok) return { ok: false, reason: timing.reason };

  const maxLinks = input.maxLinks ?? DEFAULT_MAX_LINKS;
  if (input.text && countLinks(input.text) > maxLinks) {
    return { ok: false, reason: "too_many_links" };
  }

  return { ok: true };
}
