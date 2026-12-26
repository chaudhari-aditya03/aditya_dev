import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { ShieldCheck } from "lucide-react";
import { getCurrentAdmin } from "@/features/auth/require-admin";
import { LoginForm } from "@/components/admin/login-form";
import { Logo } from "@/components/ui/logo";

export const metadata: Metadata = {
  title: "Sign in — Admin",
  robots: { index: false, follow: false },
};

export const instant = false;

/** Admin sign-in (split editorial layout). Already-authenticated admins bounce home. */
export default async function AdminLoginPage() {
  const admin = await getCurrentAdmin();
  if (admin) redirect("/admin");

  return (
    <main
      id="main-content"
      tabIndex={-1}
      className="flex min-h-dvh flex-col lg:grid lg:grid-cols-2"
    >
      <section className="flex flex-1 items-center justify-center px-5 py-12 md:px-10">
        <div className="w-full max-w-md">
          <Logo href="/" />
          <p className="mt-10 flex items-center gap-3 font-mono text-[0.6875rem] leading-none font-medium tracking-[0.16em] text-text-muted uppercase">
            <span aria-hidden="true" className="h-px w-6 shrink-0 bg-accent" />
            Admin access
          </p>
          <h1 className="type-display-sans-1 mt-4 text-balance text-text">
            Back to the{" "}
            <em className="font-display font-normal text-accent-text italic">workbench</em>.
          </h1>
          <p className="mt-4 max-w-[44ch] text-sm leading-relaxed text-text-secondary">
            Content, submissions, and site settings. This area is private — public pages never
            expose these controls.
          </p>
          <div className="mt-8">
            <LoginForm />
          </div>
        </div>
      </section>

      <section
        aria-hidden="true"
        className="relative hidden overflow-hidden border-l border-border bg-surface-1 lg:flex lg:items-center lg:justify-center"
      >
        <div className="site-backdrop" />
        <div className="relative px-10">
          <ShieldCheck className="size-10 text-accent-text" strokeWidth={1.25} />
          <p className="type-display-sans-1 mt-8 max-w-[16ch] text-balance text-text">
            Quietly <em className="font-display font-normal text-accent-text italic">audited</em>,
            firmly gated.
          </p>
          <ul className="mt-8 space-y-2.5 font-mono text-[0.6875rem] leading-relaxed tracking-[0.08em] text-text-muted uppercase">
            <li>Argon2id password hashing</li>
            <li>HttpOnly session cookie · revoked on sign-out</li>
            <li>Rate limits + lockout on failed attempts</li>
            <li>Every mutation writes an audit entry</li>
          </ul>
        </div>
      </section>
    </main>
  );
}
