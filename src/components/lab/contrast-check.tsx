"use client";

import { useId, useMemo, useState } from "react";
import { ArrowRightLeft, Check, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  contrastRatio,
  formatContrastRatio,
  parseHexColor,
  rgbToHex,
  wcagLevels,
} from "@/components/lab/demo-helpers";

interface LevelRow {
  label: string;
  pass: boolean;
}

function verdict(pass: boolean) {
  return pass ? (
    <span className="inline-flex items-center gap-1 text-success">
      <Check aria-hidden="true" className="size-3.5" /> Pass
    </span>
  ) : (
    <span className="inline-flex items-center gap-1 text-danger">
      <X aria-hidden="true" className="size-3.5" /> Fail
    </span>
  );
}

/**
 * Contrast Check demo: foreground/background pickers with a WCAG contrast
 * ratio and AA/AAA pass indicators. Solid colors only — translucent layers,
 * gradients, and text over photos need manual review.
 */
export function ContrastCheck() {
  const [foreground, setForeground] = useState("#f3f5ec");
  const [background, setBackground] = useState("#090b0a");
  const fgId = useId();
  const bgId = useId();
  const fgTextId = useId();
  const bgTextId = useId();

  const fg = useMemo(() => parseHexColor(foreground), [foreground]);
  const bg = useMemo(() => parseHexColor(background), [background]);
  const ratio = fg && bg ? contrastRatio(fg, bg) : null;
  const levels = ratio !== null ? wcagLevels(ratio) : null;
  const valid = Boolean(fg && bg);

  const rows: LevelRow[] = levels
    ? [
        { label: "AA — normal text (4.5:1)", pass: levels.aaNormal },
        { label: "AA — large text (3:1)", pass: levels.aaLarge },
        { label: "AAA — normal text (7:1)", pass: levels.aaaNormal },
        { label: "AAA — large text (4.5:1)", pass: levels.aaaLarge },
      ]
    : [];

  function pickHandler(setter: (value: string) => void) {
    return (event: React.ChangeEvent<HTMLInputElement>) => setter(event.target.value);
  }

  return (
    <div className="rounded-md border border-border bg-surface-1 p-5 md:p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="font-mono text-[0.6875rem] leading-none font-medium tracking-[0.12em] text-accent-violet uppercase">
          Interactive demo — Contrast Check
        </p>
        <Badge variant="experiment">Live preview</Badge>
      </div>

      <div className="mt-5 grid min-w-0 gap-6 md:grid-cols-2">
        <div className="min-w-0 space-y-4">
          <div>
            <label
              htmlFor={fgId}
              className="font-mono text-[0.625rem] leading-none font-medium tracking-[0.1em] text-text-muted uppercase"
            >
              Foreground (text) color
            </label>
            <div className="mt-2 flex items-center gap-2">
              <input
                id={fgId}
                type="color"
                value={fg ? rgbToHex(fg) : "#000000"}
                onChange={pickHandler(setForeground)}
                className="size-11 shrink-0 cursor-pointer rounded-sm border border-border-strong bg-surface-2 p-1"
              />
              <Input
                id={fgTextId}
                value={foreground}
                onChange={(event) => setForeground(event.target.value)}
                placeholder="#rrggbb"
                aria-label="Foreground hex value"
                autoComplete="off"
                spellCheck={false}
                className="font-mono"
              />
            </div>
          </div>

          <div>
            <label
              htmlFor={bgId}
              className="font-mono text-[0.625rem] leading-none font-medium tracking-[0.1em] text-text-muted uppercase"
            >
              Background color
            </label>
            <div className="mt-2 flex items-center gap-2">
              <input
                id={bgId}
                type="color"
                value={bg ? rgbToHex(bg) : "#ffffff"}
                onChange={pickHandler(setBackground)}
                className="size-11 shrink-0 cursor-pointer rounded-sm border border-border-strong bg-surface-2 p-1"
              />
              <Input
                id={bgTextId}
                value={background}
                onChange={(event) => setBackground(event.target.value)}
                placeholder="#rrggbb"
                aria-label="Background hex value"
                autoComplete="off"
                spellCheck={false}
                className="font-mono"
              />
            </div>
          </div>

          <Button
            type="button"
            variant="secondary"
            size="sm"
            onClick={() => {
              const nextFg = background;
              setForeground(nextFg);
              setBackground(foreground);
            }}
          >
            <ArrowRightLeft aria-hidden="true" className="size-3.5" />
            Swap colors
          </Button>

          {!valid ? (
            <p role="alert" className="text-sm text-danger">
              Enter valid hex colors (for example #f3f5ec) to compute the ratio.
            </p>
          ) : null}
        </div>

        <div className="min-w-0">
          <div
            className="rounded-sm border border-border px-4 py-4"
            style={valid ? { backgroundColor: rgbToHex(bg!), color: rgbToHex(fg!) } : undefined}
          >
            <p className="text-lg leading-snug font-semibold">Large preview text</p>
            <p className="mt-1 text-sm leading-relaxed">
              Normal preview text — small body copy is where weak contrast hurts most.
            </p>
          </div>

          <div className="mt-4 flex items-end justify-between gap-3">
            <p className="font-mono text-[0.625rem] leading-none tracking-[0.1em] text-text-muted uppercase">
              Contrast ratio
            </p>
            <p
              aria-live="polite"
              className="font-mono text-2xl leading-none font-semibold text-text"
            >
              {ratio !== null ? formatContrastRatio(ratio) : "—"}
            </p>
          </div>

          {levels ? (
            <ul className="mt-3 divide-y divide-border border-y border-border">
              {rows.map((row) => (
                <li
                  key={row.label}
                  className="flex items-center justify-between gap-3 py-2.5 text-sm"
                >
                  <span className="text-text-secondary">{row.label}</span>
                  <span className={cn("font-mono text-xs font-medium tracking-[0.06em] uppercase")}>
                    {verdict(row.pass)}
                  </span>
                </li>
              ))}
            </ul>
          ) : null}

          <p className="mt-3 text-xs leading-relaxed text-text-muted">
            Solid colors only. Translucent layers, gradients, and text over photographs need manual
            review.
          </p>
        </div>
      </div>
    </div>
  );
}
