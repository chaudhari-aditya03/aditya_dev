"use client";

import { RotateCcw } from "lucide-react";
import "./globals.css";

/**
 * Last-resort boundary for failures in the root layout itself.
 * It replaces the root document, so it declares html/body and imports global styles.
 */
export default function GlobalError({ error, retry }: { error: unknown; retry: () => void }) {
  return (
    <html lang="en">
      <body className="bg-bg font-sans text-text antialiased">
        <title>Something went wrong · ADITYA.DEV</title>
        <div aria-hidden="true" className="site-backdrop" />
        <main
          id="main-content"
          tabIndex={-1}
          className="container-page flex min-h-dvh flex-col justify-center py-16"
        >
          <div className="max-w-3xl">
            <p className="flex items-center gap-3 font-mono text-[0.6875rem] font-medium tracking-[0.16em] text-text-muted uppercase">
              <span aria-hidden="true" className="h-px w-6 bg-danger" />
              status / application error
            </p>
            <h1 className="mt-5 font-display text-display-2 font-normal text-balance text-text">
              The workspace hit an <em className="text-accent-text italic">unexpected</em> snag.
            </h1>
            <p className="mt-5 max-w-[50ch] text-body-lg text-text-secondary">
              The page shell failed to load. Reloading usually resolves this; if it keeps happening,
              the database or hosting environment may need attention.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <button
                type="button"
                onClick={() => retry()}
                className="inline-flex h-12 items-center gap-2 rounded-sm bg-accent px-5 text-sm font-semibold text-accent-ink transition-colors duration-[var(--dur-fast)] hover:bg-accent-hover"
              >
                <RotateCcw aria-hidden="true" className="size-4" />
                Reload the page
              </button>
              {/* global-error replaces the root layout; a plain document link is the resilient choice here. */}
              {/* eslint-disable-next-line @next/next/no-html-link-for-pages */}
              <a
                href="/"
                className="inline-flex h-12 items-center rounded-sm border border-border-strong px-5 text-sm font-semibold text-text transition-colors duration-[var(--dur-fast)] hover:bg-surface-2"
              >
                Go to the workspace
              </a>
            </div>
            {error instanceof Error && "digest" in error ? (
              <p className="mt-6 font-mono text-xs text-text-muted">
                Reference: {String(error.digest)}
              </p>
            ) : null}
          </div>
        </main>
      </body>
    </html>
  );
}
