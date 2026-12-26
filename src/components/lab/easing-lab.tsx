"use client";

import { useId, useRef, useState } from "react";
import { Check, Copy, Play } from "lucide-react";
import { cn } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  EASING_PRESETS,
  clampBezierPoints,
  cubicBezierPoint,
  formatCubicBezier,
} from "@/components/lab/demo-helpers";

const POINT_LABELS = ["x1", "y1", "x2", "y2"] as const;
const POINT_RANGES: Array<{ min: number; max: number }> = [
  { min: 0, max: 1 },
  { min: -2, max: 2 },
  { min: 0, max: 1 },
  { min: -2, max: 2 },
];

/**
 * Easing Lab demo: edit cubic-bezier control points, watch the timing preview,
 * and copy the CSS value. Timing is always shown as text; reduced-motion
 * users get an instant state change instead of an animated run.
 */
export function EasingLab() {
  const [points, setPoints] = useState<[number, number, number, number]>([0.16, 1, 0.3, 1]);
  const [copied, setCopied] = useState(false);
  const dotRef = useRef<HTMLSpanElement>(null);
  const trackRef = useRef<HTMLDivElement>(null);
  const inputIds = [useId(), useId(), useId(), useId()];
  const cssValue = formatCubicBezier(points);

  function updatePoint(index: number, raw: string) {
    const value = Number(raw);
    if (!Number.isFinite(value)) return;
    const next = [...points] as [number, number, number, number];
    next[index] = value;
    setPoints(clampBezierPoints(next));
    setCopied(false);
  }

  function play() {
    const dot = dotRef.current;
    const track = trackRef.current;
    if (!dot || !track) return;
    const travel = track.clientWidth - 16;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    dot.getAnimations().forEach((animation) => animation.cancel());
    if (reduced) {
      dot.style.transform = `translateX(${travel}px)`;
      return;
    }
    dot.style.transform = "translateX(0px)";
    void dot.offsetWidth; // restart from the start position
    dot.animate([{ transform: "translateX(0px)" }, { transform: `translateX(${travel}px)` }], {
      duration: 900,
      easing: cssValue,
      fill: "forwards",
    });
  }

  async function copyCss() {
    try {
      await navigator.clipboard.writeText(cssValue);
      setCopied(true);
    } catch {
      setCopied(false);
    }
  }

  const curvePath = Array.from({ length: 25 }, (_, i) => {
    const { x, y } = cubicBezierPoint(points, i / 24);
    const px = 16 + x * 168;
    const py = 132 - y * 116;
    return `${i === 0 ? "M" : "L"}${px.toFixed(1)},${py.toFixed(1)}`;
  }).join(" ");

  return (
    <div className="rounded-md border border-border bg-surface-1 p-5 md:p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="font-mono text-[0.6875rem] leading-none font-medium tracking-[0.12em] text-accent-violet uppercase">
          Interactive demo — Easing Lab
        </p>
        <Badge variant="experiment">Live preview</Badge>
      </div>

      <div className="mt-5 grid min-w-0 gap-6 md:grid-cols-2">
        <div className="min-w-0">
          <svg
            viewBox="0 0 200 148"
            role="img"
            aria-label={`Cubic bezier curve for ${cssValue}`}
            className="w-full max-w-[320px] rounded-sm border border-border bg-surface-2"
          >
            <line
              x1="16"
              y1="132"
              x2="184"
              y2="132"
              stroke="var(--border-strong)"
              strokeWidth="1"
            />
            <line
              x1="16"
              y1="16"
              x2="184"
              y2="16"
              stroke="var(--border)"
              strokeWidth="1"
              strokeDasharray="3 4"
            />
            <line
              x1="16"
              y1="132"
              x2="184"
              y2="16"
              stroke="var(--border)"
              strokeWidth="1"
              strokeDasharray="3 4"
            />
            <path d={curvePath} fill="none" stroke="var(--accent-violet)" strokeWidth="2.5" />
            <circle
              cx={16 + points[0] * 168}
              cy={132 - points[1] * 116}
              r="4"
              fill="var(--accent)"
            />
            <circle
              cx={16 + points[2] * 168}
              cy={132 - points[3] * 116}
              r="4"
              fill="var(--accent)"
            />
          </svg>

          <div
            ref={trackRef}
            aria-hidden="true"
            className="relative mt-5 h-8 max-w-[320px] rounded-pill border border-border bg-surface-2"
          >
            <span
              ref={dotRef}
              className="absolute top-1/2 left-1 size-4 -translate-y-1/2 rounded-full bg-accent-violet will-change-transform"
            />
          </div>

          <Button type="button" variant="secondary" size="sm" className="mt-4" onClick={play}>
            <Play aria-hidden="true" className="size-3.5" />
            Run preview
          </Button>
          <p className="mt-2 text-xs leading-relaxed text-text-muted">
            Reduced-motion preferences skip the animation and jump to the end state.
          </p>
        </div>

        <div className="min-w-0">
          <div className="flex flex-wrap gap-1.5" role="group" aria-label="Easing presets">
            {EASING_PRESETS.map((preset) => (
              <button
                key={preset.name}
                type="button"
                onClick={() => {
                  setPoints(clampBezierPoints(preset.points));
                  setCopied(false);
                }}
                aria-pressed={preset.points.every((value, i) => value === points[i])}
                className={cn(
                  "inline-flex min-h-9 items-center rounded-pill border px-3 font-mono text-[0.625rem] leading-none font-medium tracking-[0.08em] uppercase transition-colors",
                  preset.points.every((value, i) => value === points[i])
                    ? "border-accent-violet-line bg-accent-violet-soft text-accent-violet"
                    : "border-border-strong text-text-secondary hover:border-text-muted hover:text-text",
                )}
              >
                {preset.name}
              </button>
            ))}
          </div>

          <div className="mt-5 grid grid-cols-2 gap-3">
            {POINT_LABELS.map((label, index) => (
              <div key={label}>
                <label
                  htmlFor={inputIds[index]}
                  className="font-mono text-[0.625rem] leading-none font-medium tracking-[0.1em] text-text-muted uppercase"
                >
                  {label} ({POINT_RANGES[index].min}–{POINT_RANGES[index].max})
                </label>
                <Input
                  id={inputIds[index]}
                  type="number"
                  inputMode="decimal"
                  step="0.01"
                  min={POINT_RANGES[index].min}
                  max={POINT_RANGES[index].max}
                  value={points[index]}
                  onChange={(event) => updatePoint(index, event.target.value)}
                  className="mt-2"
                />
              </div>
            ))}
          </div>

          <div className="mt-5 rounded-sm border border-border bg-surface-2 px-3.5 py-3">
            <p className="font-mono text-xs leading-relaxed break-all text-text">{cssValue}</p>
          </div>

          <div className="mt-3 flex items-center gap-3">
            <Button type="button" size="sm" onClick={copyCss}>
              {copied ? (
                <Check aria-hidden="true" className="size-3.5" />
              ) : (
                <Copy aria-hidden="true" className="size-3.5" />
              )}
              {copied ? "Copied" : "Copy CSS"}
            </Button>
            <span
              aria-live="polite"
              className="font-mono text-[0.625rem] tracking-[0.08em] text-text-muted uppercase"
            >
              {copied ? "CSS value copied" : ""}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
