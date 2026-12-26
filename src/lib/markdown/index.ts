/**
 * Pure Markdown analysis and safety helpers.
 *
 * Rendering in the UI will use `react-markdown` + `remark-gfm` without raw HTML
 * (`rehype-raw` is never used). These helpers compute reading metadata, build
 * deterministic heading IDs for tables of contents, and sanitize URLs/text.
 */
import { isHttpsUrl, isInternalPath } from "@/lib/validation/rules";

export const WORDS_PER_MINUTE = 200;

export const MARKDOWN_RENDER_SECURITY = {
  allowRawHtml: false,
  allowedLinkProtocols: ["https:", "mailto:"] as const,
  disallowedElements: ["script", "iframe", "object", "embed", "form", "style"] as const,
  externalLinkRel: "noopener noreferrer",
  externalLinkTarget: "_blank",
} as const;

export interface TocEntry {
  id: string;
  text: string;
  level: number;
}

/** Remove fenced and inline code blocks before counting prose. */
function stripCode(markdown: string): string {
  return markdown
    .replace(/\r\n?/g, "\n")
    .replace(/^ {0,3}(```|~~~)[^\n]*\n[\s\S]*?^ {0,3}\1[ \t]*$/gm, " ")
    .replace(/(`+)[\s\S]*?\1/g, " ");
}

function stripInlineMarkdown(text: string): string {
  return text
    .replace(/<!--[\s\S]*?-->/g, " ")
    .replace(/!\[([^\]]*)\]\([^)]*\)/g, "$1")
    .replace(/\[([^\]]+)\]\([^)]*\)/g, "$1")
    .replace(/<[^>]+>/g, " ")
    .replace(/[*_~`]+/g, "")
    .replace(/\\([\\`*{}[\]()#+\-.!_>])/g, "$1");
}

/** Convert Markdown into plain text suitable for excerpts and word counts. */
export function markdownToPlainText(markdown: string): string {
  let text = stripCode(markdown);
  text = text.replace(/<!--[\s\S]*?-->/g, " ");
  text = text.replace(/!\[([^\]]*)\]\([^)]*\)/g, " ");
  text = text.replace(/\[([^\]]+)\]\([^)]*\)/g, "$1");
  text = text.replace(/^ {0,3}(#{1,6}|>+)\s*/gm, " ");
  text = text.replace(/^\s*[-*+]\s+/gm, " ");
  text = text.replace(/^\s*\d+\.\s+/gm, " ");
  text = text.replace(/^\s*([-*_]\s*){3,}$/gm, " ");
  text = text.replace(/<[^>]+>/g, " ");
  text = stripInlineMarkdown(text);
  text = text.replace(/\|/g, " ");
  return text.replace(/\s+/g, " ").trim();
}

const WORD_PATTERN = /[\p{L}\p{N}]+(?:['’-][\p{L}\p{N}]+)*/gu;

/** Count words in Markdown prose (code blocks excluded). */
export function countWords(markdown: string): number {
  const matches = markdownToPlainText(markdown).match(WORD_PATTERN);
  return matches?.length ?? 0;
}

/** Estimate reading time in minutes (minimum 1) from a word count. */
export function readingTimeMinutes(
  wordCount: number,
  wordsPerMinute: number = WORDS_PER_MINUTE,
): number {
  if (!Number.isFinite(wordsPerMinute) || wordsPerMinute <= 0) {
    throw new RangeError("wordsPerMinute must be a positive number");
  }
  const safeWords = Number.isFinite(wordCount) && wordCount > 0 ? wordCount : 0;
  return Math.max(1, Math.ceil(safeWords / wordsPerMinute));
}

/** Plain-text excerpt truncated on a word boundary. */
export function createExcerpt(markdown: string, maxLength = 160): string {
  if (maxLength < 2) throw new RangeError("maxLength must be at least 2");
  const text = markdownToPlainText(markdown);
  if (text.length <= maxLength) return text;

  const slice = text.slice(0, maxLength - 1);
  const lastSpace = slice.lastIndexOf(" ");
  const trimmed = lastSpace > Math.floor(maxLength * 0.5) ? slice.slice(0, lastSpace) : slice;
  return `${trimmed.replace(/[\s.,;:!?-]+$/, "")}…`;
}

/** Deterministic, ASCII-only heading slug. */
export function slugifyHeading(text: string): string {
  const base = stripInlineMarkdown(text)
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/&/g, " and ")
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, "")
    .trim()
    .replace(/[\s-]+/g, "-")
    .replace(/^-+|-+$/g, "");
  return base || "section";
}

/** Create a stateful slugger that deduplicates repeated heading IDs (`-1`, `-2`, …). */
export function createHeadingSlugger(): (text: string) => string {
  const seen = new Map<string, number>();
  return (text: string) => {
    const base = slugifyHeading(text);
    const count = seen.get(base) ?? 0;
    seen.set(base, count + 1);
    return count === 0 ? base : `${base}-${count}`;
  };
}

/** Extract ATX headings (levels 2–3 by default) outside fenced code blocks. */
export function extractToc(
  markdown: string,
  options: { minLevel?: number; maxLevel?: number } = {},
): TocEntry[] {
  const minLevel = options.minLevel ?? 2;
  const maxLevel = options.maxLevel ?? 3;
  const lines = markdown.replace(/\r\n?/g, "\n").split("\n");
  const slugger = createHeadingSlugger();
  const entries: TocEntry[] = [];

  let fence: string | null = null;
  for (const line of lines) {
    const fenceMatch = line.match(/^ {0,3}(`{3,}|~{3,})/);
    if (fenceMatch) {
      const marker = fenceMatch[1][0];
      if (fence === null) {
        fence = marker;
      } else if (fence === marker) {
        fence = null;
      }
      continue;
    }
    if (fence !== null) continue;

    const headingMatch = line.match(/^ {0,3}(#{1,6})[ \t]+(.+?)[ \t]*#*[ \t]*$/);
    if (!headingMatch) continue;

    const level = headingMatch[1].length;
    if (level < minLevel || level > maxLevel) continue;

    const text = stripInlineMarkdown(headingMatch[2]).replace(/\s+/g, " ").trim();
    if (!text) continue;

    entries.push({ id: slugger(text), text, level });
  }

  return entries;
}

/**
 * Allow only safe Markdown link targets: https URLs, mailto links, in-page
 * anchors, and internal absolute paths. Everything else (`javascript:`, `data:`,
 * protocol-relative URLs, raw `http:`) returns `null`.
 */
export function sanitizeMarkdownUrl(rawUrl: string): string | null {
  const url = rawUrl.trim();
  if (!url || /\s/.test(url)) return null;

  if (url.startsWith("#")) {
    return /^#[A-Za-z0-9_-]+$/.test(url) ? url : null;
  }
  if (url.startsWith("/")) {
    return isInternalPath(url) ? url : null;
  }
  if (/^mailto:/i.test(url)) {
    return /^mailto:[^\s@]+@[^\s@]+\.[^\s@]+$/i.test(url) ? url : null;
  }
  return isHttpsUrl(url) ? url : null;
}
