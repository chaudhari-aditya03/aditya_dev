import { describe, expect, it } from "vitest";
import { cn, splitAccentText } from "@/lib/utils";

describe("cn", () => {
  it("merges conflicting Tailwind utilities, keeping the last one", () => {
    expect(cn("px-2 py-1", "px-4")).toBe("py-1 px-4");
  });

  it("understands custom display text sizes as font-size utilities", () => {
    expect(cn("text-body", "text-display-2")).toBe("text-display-2");
  });

  it("keeps custom text size and text colour utilities together", () => {
    // `text-body` is a font size and `text-accent-text` is a colour, so neither
    // may remove the other. Both must survive the merge.
    const classes = cn("text-body", "text-accent-text");
    expect(classes).toContain("text-body");
    expect(classes).toContain("text-accent-text");
  });

  it("understands custom radius, shadow, and easing tokens", () => {
    expect(cn("rounded-sm rounded-lg")).toBe("rounded-lg");
    expect(cn("shadow-panel shadow-float")).toBe("shadow-float");
    expect(cn("ease-out ease-snap")).toBe("ease-snap");
  });

  it("resolves conditional class groups", () => {
    const isActive = false;
    expect(cn("border border-border", isActive && "border-accent", "rounded-sm")).toBe(
      "border border-border rounded-sm",
    );
  });
});

describe("splitAccentText", () => {
  it("returns a single plain segment when there is no accent markup", () => {
    expect(splitAccentText("Plain heading")).toEqual([{ text: "Plain heading", accent: false }]);
  });

  it("splits a single asterisk-wrapped phrase into plain and accent segments", () => {
    expect(splitAccentText("Build in *public*.")).toEqual([
      { text: "Build in ", accent: false },
      { text: "public", accent: true },
      { text: ".", accent: false },
    ]);
  });

  it("supports multiple accent segments", () => {
    expect(splitAccentText("*One* and *two*")).toEqual([
      { text: "One", accent: true },
      { text: " and ", accent: false },
      { text: "two", accent: true },
    ]);
  });

  it("leaves stray asterisks and double-asterisk spans as plain text", () => {
    expect(splitAccentText("2 * 3 = 6")).toEqual([{ text: "2 * 3 = 6", accent: false }]);
    expect(splitAccentText("**strong**")).toEqual([{ text: "**strong**", accent: false }]);
    expect(splitAccentText("**bold** then *accent*")).toEqual([
      { text: "**bold**", accent: false },
      { text: " then ", accent: false },
      { text: "accent", accent: true },
    ]);
    expect(splitAccentText("***triple***")).toEqual([
      { text: "*", accent: false },
      { text: "**triple**", accent: false },
      { text: "*", accent: false },
    ]);
  });

  it("does not interpret HTML or Markdown beyond the asterisk rule", () => {
    expect(splitAccentText("<script>alert(1)</script>")).toEqual([
      { text: "<script>alert(1)</script>", accent: false },
    ]);
    expect(splitAccentText("[link](url) and `code`")).toEqual([
      { text: "[link](url) and `code`", accent: false },
    ]);
  });

  it("drops empty parts", () => {
    expect(splitAccentText("")).toEqual([]);
  });
});
