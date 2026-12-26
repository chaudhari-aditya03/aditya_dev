import type { ReactNode } from "react";
import { headers } from "next/headers";
import { ADMIN_NONCE_HEADER } from "@/lib/security/headers";
import { AppToaster } from "@/components/layout/app-toaster";
import { ThemeProvider } from "@/components/layout/theme-provider";

/**
 * Admin segment root: owns the ThemeProvider so the theme-init inline script
 * can carry the per-request CSP nonce issued by the proxy (`x-nonce`).
 */
export default async function AdminLayout({ children }: { children: ReactNode }) {
  const nonce = (await headers()).get(ADMIN_NONCE_HEADER) ?? undefined;
  return (
    <ThemeProvider nonce={nonce}>
      {children}
      <AppToaster />
    </ThemeProvider>
  );
}
