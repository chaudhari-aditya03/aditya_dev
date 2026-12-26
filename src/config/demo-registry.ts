/**
 * Static registry keys for interactive Lab demos. Database content may only
 * reference these keys — never a module path — so later dynamic imports stay
 * closed to arbitrary code execution.
 */
export const ALLOWED_DEMO_KEYS = ["easing-lab", "contrast-check", "grid-composer"] as const;

export type DemoKey = (typeof ALLOWED_DEMO_KEYS)[number];

const allowedDemoKeySet: ReadonlySet<string> = new Set(ALLOWED_DEMO_KEYS);

export function isAllowedDemoKey(value: string): value is DemoKey {
  return allowedDemoKeySet.has(value);
}
