"use client";

import { useEffect } from "react";
import Link from "next/link";
import { House, RotateCcw } from "lucide-react";
import { AccentText } from "@/components/shared/accent-text";
import { Button, buttonStyles } from "@/components/ui/button";
import { Logo } from "@/components/ui/logo";

export default function ErrorBoundary({ error, retry }: { error: unknown; retry: () => void }) {
  useEffect(() => {
    // Server-side details stay server-side; this log is for local diagnostics only.
    console.error("Route error boundary caught an error:", error);
  }, [error]);

  const digest = error instanceof Error && "digest" in error ? String(error.digest) : null;

  return (
    <main id="main-content" tabIndex={-1} className="container-page flex min-h-dvh flex-col py-6">
      <header>
        <Logo />
      </header>

      <div className="flex flex-1 flex-col justify-center py-16">
        <div className="max-w-3xl">
          <p className="flex items-center gap-3 font-mono text-[0.6875rem] font-medium tracking-[0.16em] text-text-muted uppercase">
            <span aria-hidden="true" className="h-px w-6 bg-warning" />
            status / unexpected error
          </p>

          <h1 className="type-display-sans-1 mt-5 text-balance text-text">
            <AccentText text="Something went *off-script*." />
          </h1>

          <p className="mt-6 max-w-[50ch] text-body-lg text-text-secondary">
            This section couldn&apos;t load. Your place is safe — try again, or head back to the
            workspace. No partial data was saved.
          </p>

          <div className="mt-8 flex flex-wrap gap-3">
            <Button
              size="lg"
              onClick={() => retry()}
              leftIcon={<RotateCcw aria-hidden="true" className="size-4" />}
            >
              Try again
            </Button>
            <Link href="/" className={buttonStyles({ variant: "secondary", size: "lg" })}>
              <House aria-hidden="true" className="size-4" />
              Back to the workspace
            </Link>
          </div>

          {digest ? (
            <p className="mt-6 font-mono text-xs text-text-muted">Reference: {digest}</p>
          ) : null}
        </div>
      </div>
    </main>
  );
}
