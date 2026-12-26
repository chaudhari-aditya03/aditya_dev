"use client";

import { Check, Copy } from "lucide-react";
import { useState } from "react";
import { cn } from "@/lib/utils";

export interface CodeBlockProps {
  code: string;
  language?: string | null;
  className?: string;
}

/**
 * Read-only code surface with a keyboard-accessible copy action. Text is
 * always rendered as text (never HTML) and long lines scroll inside the block.
 */
export function CodeBlock({ code, language, className }: CodeBlockProps) {
  const [copied, setCopied] = useState(false);

  async function copy() {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  }

  return (
    <div
      className={cn(
        "not-prose group relative my-6 overflow-hidden rounded-md border border-terminal-border bg-terminal text-terminal-text",
        className,
      )}
    >
      <div className="flex items-center justify-between gap-3 border-b border-terminal-border px-4 py-2">
        <span className="font-mono text-[0.625rem] leading-none tracking-[0.1em] text-terminal-muted uppercase">
          {language || "code"}
        </span>
        <button
          type="button"
          onClick={copy}
          aria-label={copied ? "Code copied" : "Copy code"}
          className="inline-flex min-h-8 items-center gap-1.5 rounded-xs border border-terminal-border px-2.5 font-mono text-[0.625rem] leading-none tracking-[0.08em] text-terminal-muted uppercase transition-colors hover:border-accent-line hover:text-terminal-text"
        >
          {copied ? (
            <Check aria-hidden="true" className="size-3.5 text-accent" />
          ) : (
            <Copy aria-hidden="true" className="size-3.5" />
          )}
          {copied ? "Copied" : "Copy"}
        </button>
      </div>
      <pre className="overflow-x-auto p-4 font-mono text-[0.8125rem] leading-relaxed">
        <code>{code}</code>
      </pre>
    </div>
  );
}
