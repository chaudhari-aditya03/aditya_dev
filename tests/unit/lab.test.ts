import { describe, expect, it } from "vitest";
import {
  clampBezierPoints,
  contrastRatio,
  cubicBezierPoint,
  formatContrastRatio,
  formatCubicBezier,
  parseHexColor,
  relativeLuminance,
  rgbToHex,
  wcagLevels,
} from "@/components/lab/demo-helpers";

describe("lab demo helpers", () => {
  it("parses hex colors in all accepted forms and rejects junk", () => {
    expect(parseHexColor("#f3f5ec")).toEqual({ r: 243, g: 245, b: 236 });
    expect(parseHexColor("f3f5ec")).toEqual({ r: 243, g: 245, b: 236 });
    expect(parseHexColor("#FFF")).toEqual({ r: 255, g: 255, b: 255 });
    expect(parseHexColor("#fff ")).toEqual({ r: 255, g: 255, b: 255 });
    expect(parseHexColor("")).toBeNull();
    expect(parseHexColor("#12")).toBeNull();
    expect(parseHexColor("#gggggg")).toBeNull();
    expect(parseHexColor("rgb(1,2,3)")).toBeNull();
    expect(rgbToHex({ r: 255, g: 0, b: 16 })).toBe("#ff0010");
    expect(rgbToHex(parseHexColor("#0a0B0c")!)).toBe("#0a0b0c");
  });

  it("computes luminance and WCAG contrast ratios", () => {
    expect(relativeLuminance({ r: 0, g: 0, b: 0 })).toBe(0);
    expect(relativeLuminance({ r: 255, g: 255, b: 255 })).toBeCloseTo(1, 5);

    const black = { r: 0, g: 0, b: 0 };
    const white = { r: 255, g: 255, b: 255 };
    expect(contrastRatio(black, white)).toBeCloseTo(21, 5);
    expect(contrastRatio(white, black)).toBeCloseTo(21, 5);
    expect(contrastRatio(black, black)).toBeCloseTo(1, 5);

    // #767676 on white is the classic 4.54:1 boundary gray.
    const boundary = contrastRatio(parseHexColor("#767676")!, white);
    expect(boundary).toBeGreaterThan(4.5);
    expect(boundary).toBeLessThan(4.6);
    expect(formatContrastRatio(boundary)).toBe("4.54:1");
    expect(formatContrastRatio(21)).toBe("21.00:1");
  });

  it("reports AA/AAA levels at the WCAG thresholds", () => {
    expect(wcagLevels(7)).toEqual({
      aaNormal: true,
      aaLarge: true,
      aaaNormal: true,
      aaaLarge: true,
    });
    expect(wcagLevels(4.5)).toEqual({
      aaNormal: true,
      aaLarge: true,
      aaaNormal: false,
      aaaLarge: true,
    });
    expect(wcagLevels(3)).toEqual({
      aaNormal: false,
      aaLarge: true,
      aaaNormal: false,
      aaaLarge: false,
    });
    expect(wcagLevels(2.9).aaLarge).toBe(false);
  });

  it("clamps cubic-bezier points and formats CSS values", () => {
    expect(clampBezierPoints([1.4, 2.5, -0.2, -3])).toEqual([1, 2, 0, -2]);
    expect(clampBezierPoints([0.16, 1, 0.3, 1])).toEqual([0.16, 1, 0.3, 1]);
    expect(clampBezierPoints([NaN, 0, 0.5, 1])).toEqual([0, 0, 0.5, 1]);

    expect(formatCubicBezier([0.16, 1, 0.3, 1])).toBe("cubic-bezier(0.16, 1, 0.3, 1)");
    expect(formatCubicBezier([0, 0, 1, 1])).toBe("cubic-bezier(0, 0, 1, 1)");
  });

  it("samples the cubic-bezier curve at its endpoints and midpoint", () => {
    const linear: [number, number, number, number] = [0, 0, 1, 1];
    expect(cubicBezierPoint(linear, 0)).toEqual({ x: 0, y: 0 });
    expect(cubicBezierPoint(linear, 1)).toEqual({ x: 1, y: 1 });
    const mid = cubicBezierPoint(linear, 0.5);
    expect(mid.x).toBeCloseTo(0.5, 5);
    expect(mid.y).toBeCloseTo(0.5, 5);
  });
});
