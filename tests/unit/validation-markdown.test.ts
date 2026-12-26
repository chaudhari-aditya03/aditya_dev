import { describe, expect, it } from "vitest";
import {
  assetUrlSchema,
  emailSchema,
  galleryImageSchema,
  httpsUrlSchema,
  iconKeySchema,
  imageRefSchema,
  linkUrlSchema,
  orderSchema,
  paginationSchema,
  seoSchema,
  slugSchema,
  tagSchema,
  tagsSchema,
} from "@/lib/validation/common";
import {
  isAssetUrl,
  isHttpsUrl,
  isInternalPath,
  isResumeUrl,
  isValidEmail,
  isValidObjectIdHex,
  isValidSlug,
  isValidTag,
} from "@/lib/validation/rules";
import {
  countWords,
  createExcerpt,
  createHeadingSlugger,
  extractToc,
  markdownToPlainText,
  readingTimeMinutes,
  sanitizeMarkdownUrl,
  slugifyHeading,
} from "@/lib/markdown";
import { generateReference, hasReferencePrefix, isValidReference } from "@/lib/reference";
import { buildPaginated, toIsoDate, toIsoDateOrNull } from "@/lib/serialization";
import { CACHE_TAGS, cacheTag } from "@/lib/cache";

describe("validation rules", () => {
  it("validates slugs, tags, emails, object ids and URLs strictly", () => {
    expect(isValidSlug("full-stack")).toBe(true);
    expect(isValidSlug("-leading")).toBe(false);
    expect(isValidSlug("Upper")).toBe(false);
    expect(isValidSlug("a")).toBe(false);
    expect(isValidSlug("two--hyphens")).toBe(false);
    expect(isValidTag("next-js")).toBe(true);
    expect(isValidTag("tag with space")).toBe(false);
    expect(isValidEmail("owner@example.com")).toBe(true);
    expect(isValidEmail("not-an-email")).toBe(false);
    expect(isValidObjectIdHex("0123456789abcdef01234567")).toBe(true);
    expect(isValidObjectIdHex("xyz")).toBe(false);

    expect(isHttpsUrl("https://example.com/path")).toBe(true);
    expect(isHttpsUrl("http://example.com")).toBe(false);
    expect(isHttpsUrl("https://user:pass@example.com")).toBe(false);
    expect(isHttpsUrl("https://example.com/a b")).toBe(false);
    expect(isInternalPath("/projects/demo")).toBe(true);
    expect(isInternalPath("//evil.example")).toBe(false);
    expect(isInternalPath("javascript:alert(1)")).toBe(false);
    expect(isAssetUrl("/images/og/placeholder-og.webp")).toBe(true);
    expect(isAssetUrl("javascript:alert(1)")).toBe(false);
    expect(isResumeUrl("/resume/aditya.pdf")).toBe(true);
    expect(isResumeUrl("/resume/aditya.docx")).toBe(false);
    expect(isResumeUrl("https://example.com/resume.pdf")).toBe(true);
  });
});

describe("Zod primitives", () => {
  it("normalizes and validates slugs, tags, and emails", () => {
    expect(slugSchema.parse("  Full-Stack  ")).toBe("full-stack");
    expect(() => slugSchema.parse("bad slug")).toThrow();
    expect(tagSchema.parse("  Next-JS ")).toBe("next-js");
    expect(tagsSchema.parse(["React", "react", "node"])).toEqual(["react", "node"]);
    expect(() => tagsSchema.parse(Array.from({ length: 13 }, (_, i) => `tag-${i}`))).toThrow();
    expect(emailSchema.parse(" Owner@Example.COM ")).toBe("owner@example.com");
    expect(() => emailSchema.parse("nope")).toThrow();
  });

  it("accepts only https links, https or internal asset URLs, and known icons", () => {
    expect(httpsUrlSchema.parse("https://github.com/example")).toBe("https://github.com/example");
    expect(() => httpsUrlSchema.parse("http://github.com/example")).toThrow();
    expect(assetUrlSchema.parse("/api/media/0123456789abcdef01234567")).toMatch(/^\/api\/media\//);
    expect(assetUrlSchema.parse("https://cdn.example.com/a.webp")).toBe(
      "https://cdn.example.com/a.webp",
    );
    expect(() => assetUrlSchema.parse("data:image/png;base64,abc")).toThrow();
    expect(linkUrlSchema.parse("/projects/demo")).toBe("/projects/demo");
    expect(linkUrlSchema.parse("https://example.com")).toBe("https://example.com");
    expect(() => linkUrlSchema.parse("//evil.example")).toThrow();
    expect(iconKeySchema.parse("layers")).toBe("layers");
    expect(() => iconKeySchema.parse("not-an-icon")).toThrow();
    expect(orderSchema.parse(0)).toBe(0);
    expect(() => orderSchema.parse(-1)).toThrow();
    expect(() => orderSchema.parse(10_000)).toThrow();
  });

  it("strictly validates SEO, image refs, and pagination", () => {
    expect(seoSchema.parse({})).toEqual({ noIndex: false });
    expect(seoSchema.parse({ title: "Title", noIndex: true })).toEqual({
      title: "Title",
      noIndex: true,
    });
    expect(() => seoSchema.parse({ title: "x", unknown: true })).toThrow();
    expect(() => seoSchema.parse({ ogImageUrl: "javascript:alert(1)" })).toThrow();
    expect(() => seoSchema.parse({ title: "x".repeat(71) })).toThrow();

    const image = {
      url: "/images/projects/demo.webp",
      alt: "Blueprint placeholder",
      isPlaceholder: true,
      width: 1200,
      height: 750,
    };
    expect(imageRefSchema.parse(image)).toEqual(image);
    expect(imageRefSchema.parse({ url: "/a.webp", alt: "Alt" })).toEqual({
      url: "/a.webp",
      alt: "Alt",
      isPlaceholder: false,
    });
    expect(() => imageRefSchema.parse({ ...image, extra: 1 })).toThrow();
    expect(() => imageRefSchema.parse({ ...image, alt: "" })).toThrow();
    expect(() => imageRefSchema.parse({ ...image, width: 0 })).toThrow();
    expect(galleryImageSchema.parse({ ...image, caption: "Caption" })).toMatchObject({
      caption: "Caption",
    });
    expect(() => galleryImageSchema.parse({ ...image, caption: 5 })).toThrow();

    expect(paginationSchema.parse({})).toEqual({ page: 1, limit: 12 });
    expect(paginationSchema.parse({ page: "3", limit: "48" })).toEqual({ page: 3, limit: 48 });
    expect(() => paginationSchema.parse({ page: "0" })).toThrow();
    expect(() => paginationSchema.parse({ limit: "49" })).toThrow();
  });
});

describe("markdown helpers", () => {
  it("counts words, estimates reading time, and builds plain text", () => {
    expect(countWords("Hello, **world**! This is a test.")).toBe(6);
    expect(countWords("```js\nconst hidden = true;\n```\n\nVisible words here.")).toBe(3);
    expect(readingTimeMinutes(0)).toBe(1);
    expect(readingTimeMinutes(200)).toBe(1);
    expect(readingTimeMinutes(201)).toBe(2);
    expect(() => readingTimeMinutes(10, 0)).toThrow();

    const plain = markdownToPlainText(
      "# Heading\n\nA [link](https://example.com) and `code` with ![img](/x.png).\n\n> Quote",
    );
    expect(plain).not.toContain("#");
    expect(plain).toContain("link");
    expect(plain).not.toContain("https://example.com");
    expect(plain).toContain("Heading");
  });

  it("creates excerpts and heading slugs without duplicate IDs", () => {
    expect(createExcerpt("Short text.", 40)).toBe("Short text.");
    const excerpt = createExcerpt("word ".repeat(80), 40);
    expect(excerpt.endsWith("…")).toBe(true);
    expect(excerpt.length).toBeLessThanOrEqual(40);
    expect(slugifyHeading("Hello, World! & Friends")).toBe("hello-world-and-friends");
    expect(slugifyHeading("!!!")).toBe("section");
    const slug = createHeadingSlugger();
    expect(slug("Overview")).toBe("overview");
    expect(slug("Overview")).toBe("overview-1");
    expect(slug("Overview")).toBe("overview-2");
  });

  it("extracts a TOC from level 2–3 headings outside code fences", () => {
    const markdown = [
      "# Title",
      "## Getting Started",
      "### **Details**",
      "## Getting Started",
      "```md",
      "## Not a heading",
      "```",
      "#### Too deep",
    ].join("\n\n");
    expect(extractToc(markdown)).toEqual([
      { id: "getting-started", text: "Getting Started", level: 2 },
      { id: "details", text: "Details", level: 3 },
      { id: "getting-started-1", text: "Getting Started", level: 2 },
    ]);
    expect(extractToc("#### Only deep", { minLevel: 2, maxLevel: 3 })).toEqual([]);
  });

  it("sanitizes markdown link URLs to https, mailto, anchors, and internal paths", () => {
    expect(sanitizeMarkdownUrl("https://example.com/a")).toBe("https://example.com/a");
    expect(sanitizeMarkdownUrl("mailto:owner@example.com")).toBe("mailto:owner@example.com");
    expect(sanitizeMarkdownUrl("#section")).toBe("#section");
    expect(sanitizeMarkdownUrl("/journal/post")).toBe("/journal/post");
    expect(sanitizeMarkdownUrl("javascript:alert(1)")).toBeNull();
    expect(sanitizeMarkdownUrl("data:text/html,hi")).toBeNull();
    expect(sanitizeMarkdownUrl("http://example.com")).toBeNull();
    expect(sanitizeMarkdownUrl("//evil.example")).toBeNull();
    expect(sanitizeMarkdownUrl("https://example.com/a b")).toBeNull();
    expect(sanitizeMarkdownUrl("")).toBeNull();
  });
});

describe("reference, serialization, and cache helpers", () => {
  it("generates MSG/REQ references derived from ObjectId suffixes", () => {
    const ref = generateReference("REQ", "65f1a2b3c4d5e6f7a8b9c0d1");
    expect(ref).toBe("REQ-B9C0D1");
    expect(isValidReference(ref)).toBe(true);
    expect(hasReferencePrefix(ref, "REQ")).toBe(true);
    expect(hasReferencePrefix(ref, "MSG")).toBe(false);
    expect(generateReference("MSG", "65f1a2b3c4d5e6f7a8b9c0d1")).toBe("MSG-B9C0D1");
    expect(isValidReference("MSG-123")).toBe(false);
    expect(isValidReference("bad")).toBe(false);
  });

  it("serializes dates and paginates totals", () => {
    expect(toIsoDate(new Date("2026-01-01T00:00:00.000Z"))).toBe("2026-01-01T00:00:00.000Z");
    expect(toIsoDateOrNull(null)).toBeNull();
    expect(toIsoDateOrNull(undefined)).toBeNull();
    expect(buildPaginated([1, 2], 5, 1, 2)).toEqual({
      items: [1, 2],
      total: 5,
      page: 1,
      pageSize: 2,
      totalPages: 3,
    });
    expect(buildPaginated([], 0, 1, 12).totalPages).toBe(0);
  });

  it("exposes stable cache tag vocabulary", () => {
    expect(CACHE_TAGS.projects).toBe("projects");
    expect(cacheTag.project("demo")).toBe("project:demo");
    expect(cacheTag.article("post")).toBe("article:post");
    expect(cacheTag.resource("guide")).toBe("resource:guide");
    expect(cacheTag.experiment("demo")).toBe("experiment:demo");
  });
});
