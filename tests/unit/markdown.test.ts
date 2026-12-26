import { describe, expect, it } from "vitest";
import {
  countWords,
  createHeadingSlugger,
  extractToc,
  markdownToPlainText,
  readingTimeMinutes,
  sanitizeMarkdownUrl,
  slugifyHeading,
} from "@/lib/markdown";

describe("markdown helpers", () => {
  it("strips markdown syntax and counts words for reading time", () => {
    const md = "# Title\n\nSome **bold** text with a [link](https://example.com) and `code`.\n";
    const plain = markdownToPlainText(md);
    expect(plain).toContain("Some bold text");
    expect(plain).not.toContain("**");
    expect(countWords(md)).toBeGreaterThanOrEqual(6);
    expect(readingTimeMinutes(200)).toBe(1);
    expect(readingTimeMinutes(201)).toBe(2);
    expect(readingTimeMinutes(0)).toBe(1);
  });

  it("slugifies headings and deduplicates repeats", () => {
    expect(slugifyHeading("Hello, World!")).toBe("hello-world");
    expect(slugifyHeading("C++ & TypeScript")).toBe("c-and-typescript");
    const slugger = createHeadingSlugger();
    expect(slugger("Notes")).toBe("notes");
    expect(slugger("Notes")).toBe("notes-1");
    expect(slugger("Notes")).toBe("notes-2");
  });

  it("extracts a TOC outside fenced code and honors level bounds", () => {
    const md = [
      "# Top",
      "",
      "## First section",
      "",
      "```md",
      "## Fenced heading",
      "```",
      "",
      "### Sub point",
      "",
      "#### Too deep",
      "",
      "## First section",
    ].join("\n");
    const toc = extractToc(md);
    expect(toc.map((entry) => entry.id)).toEqual(["first-section", "sub-point", "first-section-1"]);
    expect(toc.map((entry) => entry.level)).toEqual([2, 3, 2]);
  });

  it("allows only safe link targets", () => {
    expect(sanitizeMarkdownUrl("https://example.com/docs")).toBe("https://example.com/docs");
    expect(sanitizeMarkdownUrl("mailto:hi@example.com")).toBe("mailto:hi@example.com");
    expect(sanitizeMarkdownUrl("#section")).toBe("#section");
    expect(sanitizeMarkdownUrl("/about")).toBe("/about");
    expect(sanitizeMarkdownUrl("javascript:alert(1)")).toBeNull();
    expect(sanitizeMarkdownUrl("data:text/html;base64,PHNjcmlwdD4=")).toBeNull();
    expect(sanitizeMarkdownUrl("//evil.example.com")).toBeNull();
    expect(sanitizeMarkdownUrl("http://example.com")).toBeNull();
    expect(sanitizeMarkdownUrl("https://example.com/a b")).toBeNull();
    expect(sanitizeMarkdownUrl("")).toBeNull();
  });
});
