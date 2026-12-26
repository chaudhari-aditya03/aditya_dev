"use client";

import { useState } from "react";
import { Check, Link2, Share2 } from "lucide-react";
import { Button } from "@/components/ui/button";

export interface ShareActionsProps {
  title: string;
  /** Site-relative path, e.g. `/journal/my-post`. */
  path: string;
}

/**
 * Article share actions: native share sheet where available, copy-link, and
 * X / LinkedIn intents. URLs are built from the live page URL at click time.
 */
export function ShareActions({ title, path }: ShareActionsProps) {
  const [copied, setCopied] = useState(false);
  // Absolute URL for intent links; resolved client-side (server renders the
  // relative path, suppressed on the anchor below to avoid hydration noise).
  const [absoluteUrl] = useState(() =>
    typeof window !== "undefined" ? window.location.href : path,
  );

  function pageUrl(): string {
    if (typeof window !== "undefined") return window.location.href;
    return path;
  }

  async function copyLink() {
    try {
      await navigator.clipboard.writeText(pageUrl());
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  }

  async function nativeShare() {
    const url = pageUrl();
    if (typeof navigator !== "undefined" && "share" in navigator) {
      try {
        await navigator.share({ title, url });
        return;
      } catch (error) {
        if (error instanceof DOMException && error.name === "AbortError") return;
      }
    }
    void copyLink();
  }

  const encodedTitle = encodeURIComponent(title);
  const xHref = `https://twitter.com/intent/tweet?text=${encodedTitle}`;
  const linkedInHref = "https://www.linkedin.com/sharing/share-offsite/";

  return (
    <div className="flex flex-wrap items-center gap-2">
      <span className="font-mono text-[0.625rem] leading-none font-medium tracking-[0.1em] text-text-muted uppercase">
        Share
      </span>
      <Button type="button" variant="secondary" size="sm" onClick={nativeShare}>
        <Share2 aria-hidden="true" className="size-3.5" />
        Share…
      </Button>
      <Button type="button" variant="secondary" size="sm" onClick={copyLink}>
        {copied ? (
          <Check aria-hidden="true" className="size-3.5" />
        ) : (
          <Link2 aria-hidden="true" className="size-3.5" />
        )}
        {copied ? "Copied" : "Copy link"}
      </Button>
      <a
        suppressHydrationWarning
        href={`${xHref}&url=${encodeURIComponent(absoluteUrl)}`}
        target="_blank"
        rel="noopener noreferrer"
        className="inline-flex min-h-9 items-center rounded-sm border border-border-strong px-3.5 font-mono text-[0.6875rem] leading-none font-medium tracking-[0.08em] text-text-secondary uppercase transition-colors hover:border-accent-line hover:text-accent-text"
        aria-label="Share on X (opens in a new tab)"
      >
        Share on X
      </a>
      <a
        suppressHydrationWarning
        href={`${linkedInHref}?url=${encodeURIComponent(absoluteUrl)}`}
        target="_blank"
        rel="noopener noreferrer"
        className="inline-flex min-h-9 items-center rounded-sm border border-border-strong px-3.5 font-mono text-[0.6875rem] leading-none font-medium tracking-[0.08em] text-text-secondary uppercase transition-colors hover:border-accent-line hover:text-accent-text"
        aria-label="Share on LinkedIn (opens in a new tab)"
      >
        LinkedIn
      </a>
      <span
        aria-live="polite"
        className="font-mono text-[0.625rem] tracking-[0.08em] text-text-muted uppercase"
      >
        {copied ? "Link copied" : ""}
      </span>
    </div>
  );
}
