"use client";

import { ThemeProvider as NextThemesProvider } from "next-themes";
import type { ComponentProps } from "react";
import { THEME_DARK, THEME_LIGHT, THEME_STORAGE_KEY } from "@/lib/constants";

/**
 * Theme wiring: dark is the default expression; a manual toggle persists in
 * localStorage. System preference is intentionally not followed.
 */
export function ThemeProvider({ children, ...props }: ComponentProps<typeof NextThemesProvider>) {
  return (
    <NextThemesProvider
      attribute="class"
      defaultTheme={THEME_DARK}
      enableSystem={false}
      themes={[THEME_DARK, THEME_LIGHT]}
      storageKey={THEME_STORAGE_KEY}
      disableTransitionOnChange
      {...props}
    >
      {children}
    </NextThemesProvider>
  );
}
