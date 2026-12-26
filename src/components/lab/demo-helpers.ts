/**
 * Pure helpers for the interactive Lab demos (Easing Lab, Contrast Check).
 * Kept framework-free so they can be unit-tested directly.
 */

export interface RgbColor {
  r: number;
  g: number;
  b: number;
}

/** Parse `#rgb` / `#rrggbb` (with or without `#`) into RGB channels. */
export function parseHexColor(value: string): RgbColor | null {
  const trimmed = value.trim().replace(/^#/, "");
  if (/^[0-9a-fA-F]{3}$/.test(trimmed)) {
    return {
      r: parseInt(trimmed[0]! + trimmed[0]!, 16),
      g: parseInt(trimmed[1]! + trimmed[1]!, 16),
      b: parseInt(trimmed[2]! + trimmed[2]!, 16),
    };
  }
  if (/^[0-9a-fA-F]{6}$/.test(trimmed)) {
    return {
      r: parseInt(trimmed.slice(0, 2), 16),
      g: parseInt(trimmed.slice(2, 4), 16),
      b: parseInt(trimmed.slice(4, 6), 16),
    };
  }
  return null;
}

/** Format RGB channels back to a lowercase `#rrggbb` string. */
export function rgbToHex({ r, g, b }: RgbColor): string {
  const part = (n: number) =>
    Math.round(Math.min(255, Math.max(0, n)))
      .toString(16)
      .padStart(2, "0");
  return `#${part(r)}${part(g)}${part(b)}`;
}

/** WCAG 2.x relative luminance for an sRGB color. */
export function relativeLuminance({ r, g, b }: RgbColor): number {
  const channel = (value: number) => {
    const srgb = value / 255;
    return srgb <= 0.04045 ? srgb / 12.92 : Math.pow((srgb + 0.055) / 1.055, 2.4);
  };
  return 0.2126 * channel(r) + 0.7152 * channel(g) + 0.0722 * channel(b);
}

/** WCAG contrast ratio (1–21) between two RGB colors. */
export function contrastRatio(a: RgbColor, b: RgbColor): number {
  const [lighter, darker] = [relativeLuminance(a), relativeLuminance(b)].sort((x, y) => y - x);
  return (lighter! + 0.05) / (darker! + 0.05);
}

/** Display form like `4.54:1`. */
export function formatContrastRatio(ratio: number): string {
  return `${ratio.toFixed(2)}:1`;
}

export interface WcagLevels {
  aaNormal: boolean;
  aaLarge: boolean;
  aaaNormal: boolean;
  aaaLarge: boolean;
}

/** WCAG pass/fail levels for a contrast ratio. */
export function wcagLevels(ratio: number): WcagLevels {
  return {
    aaNormal: ratio >= 4.5,
    aaLarge: ratio >= 3,
    aaaNormal: ratio >= 7,
    aaaLarge: ratio >= 4.5,
  };
}

/** Clamp cubic-bezier control points (x in [0,1], y in [-2,2]) and round to 2dp. */
export function clampBezierPoints(
  points: readonly [number, number, number, number],
): [number, number, number, number] {
  const clamp = (value: number, min: number, max: number) => {
    if (!Number.isFinite(value)) return min;
    return Math.round(Math.min(max, Math.max(min, value)) * 100) / 100;
  };
  return [
    clamp(points[0], 0, 1),
    clamp(points[1], -2, 2),
    clamp(points[2], 0, 1),
    clamp(points[3], -2, 2),
  ];
}

/** Format control points as a CSS `cubic-bezier(...)` value. */
export function formatCubicBezier(points: readonly [number, number, number, number]): string {
  const fmt = (value: number) => {
    const rounded = Math.round(value * 100) / 100;
    return Number.isInteger(rounded) ? String(rounded) : rounded.toFixed(2).replace(/0$/, "");
  };
  return `cubic-bezier(${points.map(fmt).join(", ")})`;
}

/** Sample the cubic-bezier curve at `t` in [0,1] (for SVG previews). */
export function cubicBezierPoint(
  points: readonly [number, number, number, number],
  t: number,
): { x: number; y: number } {
  const [x1, y1, x2, y2] = points;
  const mt = 1 - t;
  const a = mt * mt * mt;
  const b = 3 * mt * mt * t;
  const c = 3 * mt * t * t;
  const d = t * t * t;
  return { x: a * 0 + b * x1 + c * x2 + d * 1, y: a * 0 + b * y1 + c * y2 + d * 1 };
}

export interface EasingPreset {
  name: string;
  points: [number, number, number, number];
}

export const EASING_PRESETS: EasingPreset[] = [
  { name: "Linear", points: [0, 0, 1, 1] },
  { name: "Ease out", points: [0, 0, 0.58, 1] },
  { name: "Ease in-out", points: [0.42, 0, 0.58, 1] },
  { name: "Snap out", points: [0.16, 1, 0.3, 1] },
  { name: "Overshoot", points: [0.34, 1.56, 0.64, 1] },
];
