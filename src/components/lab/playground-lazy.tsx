"use client";

import dynamic from "next/dynamic";
import { Skeleton } from "@/components/ui/skeleton";

// The editor chunk (and its frame runtime wiring) loads only when the
// Playground tool is actually opened via ?tool=playground.
const Playground = dynamic(() => import("@/components/lab/playground").then((m) => m.Playground), {
  ssr: false,
  loading: () => (
    <div
      role="status"
      aria-label="Loading playground"
      className="rounded-md border border-border bg-surface-1 p-4"
    >
      <span className="sr-only">Loading playground…</span>
      <div aria-hidden="true" className="space-y-3">
        <Skeleton className="h-10 w-full" />
        <Skeleton className="h-64 w-full lg:h-80" />
        <Skeleton className="h-24 w-full" />
      </div>
    </div>
  ),
});

/** Lazily-loaded Playground (separate chunk, fetched only on demand). */
export function PlaygroundLazy() {
  return <Playground />;
}
