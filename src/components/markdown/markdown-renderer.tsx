import type { ComponentPropsWithoutRef, ReactNode } from "react";
import Link from "next/link";
import ReactMarkdown, { type Components } from "react-markdown";
import remarkGfm from "remark-gfm";
import {
  createHeadingSlugger,
  MARKDOWN_RENDER_SECURITY,
  sanitizeMarkdownUrl,
} from "@/lib/markdown";
import { isInternalPath } from "@/lib/url";
import { cn } from "@/lib/utils";
import { CodeBlock } from "./code-block";

function textFromChildren(children: ReactNode): string {
  if (typeof children === "string" || typeof children === "number") return String(children);
  if (Array.isArray(children)) return children.map(textFromChildren).join("");
  if (children && typeof children === "object" && "props" in children) {
    return textFromChildren((children as { props?: { children?: ReactNode } }).props?.children);
  }
  return "";
}

export interface MarkdownRendererProps {
  content: string;
  className?: string;
  /** Optional ID prefix so multiple renderers on one page keep unique headings. */
  idPrefix?: string;
}

/**
 * Safe Markdown renderer. Raw HTML is never enabled (no rehype-raw), dangerous
 * elements are dropped, and link URLs pass through `sanitizeMarkdownUrl`.
 * Heading IDs match `extractToc()` slugs, so tables of contents line up.
 */
export function MarkdownRenderer({ content, className, idPrefix = "" }: MarkdownRendererProps) {
  const slugger = createHeadingSlugger();
  const headingId = (children: ReactNode) => {
    const id = slugger(textFromChildren(children));
    return idPrefix ? `${idPrefix}${id}` : id;
  };

  const components: Components = {
    h1: ({ children }) => (
      <h2 id={headingId(children)} className="type-display-sans-2">
        {children}
      </h2>
    ),
    h2: ({ children }) => <h2 id={headingId(children)}>{children}</h2>,
    h3: ({ children }) => <h3 id={headingId(children)}>{children}</h3>,
    h4: ({ children }) => <h4 id={headingId(children)}>{children}</h4>,
    a: ({ href, children }) => {
      const safe = typeof href === "string" ? sanitizeMarkdownUrl(href) : null;
      if (!safe) return <span>{children}</span>;
      if (isInternalPath(safe)) {
        return <Link href={safe}>{children}</Link>;
      }
      if (safe.startsWith("#")) {
        return <a href={safe}>{children}</a>;
      }
      return (
        <a
          href={safe}
          {...(safe.startsWith("mailto:")
            ? {}
            : { target: "_blank", rel: MARKDOWN_RENDER_SECURITY.externalLinkRel })}
        >
          {children}
        </a>
      );
    },
    img: ({ src, alt }) => {
      const safe = typeof src === "string" ? sanitizeMarkdownUrl(src) : null;
      if (!safe) return null;
      return (
        // Markdown-embedded media is content, not a layout-critical image.
        // eslint-disable-next-line @next/next/no-img-element
        <img src={safe} alt={typeof alt === "string" ? alt : ""} loading="lazy" />
      );
    },
    pre: ({ children }) => <>{children}</>,
    code: ({ className: codeClassName, children, ...props }) => {
      const raw = textFromChildren(children);
      const language = /language-([\w-]+)/.exec(codeClassName ?? "")?.[1] ?? null;
      const isBlock = Boolean(language) || raw.includes("\n");
      if (isBlock) {
        return <CodeBlock code={raw.replace(/\n$/, "")} language={language} />;
      }
      return (
        <code className={codeClassName} {...props}>
          {children}
        </code>
      );
    },
    table: ({ children }) => (
      <div className="my-6 w-full overflow-x-auto rounded-sm border border-border">
        <table className="my-0 min-w-full">{children}</table>
      </div>
    ),
    script: () => null,
    iframe: () => null,
    object: () => null,
    embed: () => null,
    form: () => null,
    style: () => null,
  };

  return (
    <div className={cn("prose-workspace max-w-none", className)}>
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        skipHtml
        disallowedElements={[...MARKDOWN_RENDER_SECURITY.disallowedElements]}
        unwrapDisallowed
        components={components}
      >
        {content}
      </ReactMarkdown>
    </div>
  );
}

export type MarkdownBlockProps = ComponentPropsWithoutRef<"div"> & { content: string };
