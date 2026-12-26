import type { ReactNode } from "react";
import { AppToaster } from "@/components/layout/app-toaster";
import { CommandPaletteProvider } from "@/components/layout/command-palette";
import { ThemeProvider } from "@/components/layout/theme-provider";
import { SiteFooter } from "@/components/layout/site-footer";
import { SiteHeader } from "@/components/layout/site-header";

/**
 * Public portfolio shell: command palette provider, responsive navigation,
 * footer, and a content offset that clears the fixed header (and the mobile
 * bottom dock via footer padding).
 */
export default function PortfolioLayout({ children }: { children: ReactNode }) {
  return (
    <ThemeProvider>
      <CommandPaletteProvider>
        <div className="flex min-h-dvh flex-col pt-14 lg:pt-24">
          <SiteHeader />
          {children}
          <SiteFooter />
        </div>
      </CommandPaletteProvider>
      <AppToaster />
    </ThemeProvider>
  );
}
