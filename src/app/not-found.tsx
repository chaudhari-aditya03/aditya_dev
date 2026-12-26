import Link from "next/link";
import { ArrowLeft, Compass } from "lucide-react";
import { AccentText } from "@/components/shared/accent-text";
import { buttonStyles } from "@/components/ui/button";
import { Logo } from "@/components/ui/logo";
import { StatusPill } from "@/components/ui/badge";

export default function NotFound() {
  return (
    <main id="main-content" tabIndex={-1} className="container-page flex min-h-dvh flex-col py-6">
      <header>
        <Logo />
      </header>

      <div className="flex flex-1 flex-col justify-center py-16">
        <div className="max-w-4xl">
          <div className="flex flex-wrap items-center gap-3">
            <StatusPill status="closed">404 · Route not found</StatusPill>
            <span className="font-mono text-[0.6875rem] tracking-[0.14em] text-text-muted uppercase">
              command not recognised
            </span>
          </div>

          <h1 className="type-display-sans-1 mt-6 text-balance text-text">
            <AccentText text="This page isn't *in the workspace*." />
          </h1>

          <p className="mt-6 max-w-[48ch] text-body-lg text-text-secondary">
            The address doesn&apos;t exist — or it may have moved. Head back to the desk and keep
            exploring from there.
          </p>

          <div className="mt-8 flex flex-wrap gap-3">
            <Link href="/" className={buttonStyles({ size: "lg" })}>
              <ArrowLeft aria-hidden="true" className="size-4" />
              Back to the workspace
            </Link>
            <Link href="/projects" className={buttonStyles({ variant: "secondary", size: "lg" })}>
              <Compass aria-hidden="true" className="size-4" />
              Explore the work
            </Link>
          </div>
        </div>
      </div>

      <footer className="hairline-top flex flex-col gap-2 pt-6 text-xs text-text-muted sm:flex-row sm:items-center sm:justify-between">
        <span className="font-mono tracking-[0.08em] uppercase">status / 404</span>
        <span>ADITYA.DEV · the developer workspace</span>
      </footer>
    </main>
  );
}
