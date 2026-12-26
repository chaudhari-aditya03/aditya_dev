"use client";

import { useTheme } from "next-themes";
import { Toaster } from "sonner";

/** Toast viewport styled to match the workspace (see `[data-sonner-*]` rules in globals.css). */
export function AppToaster() {
  const { resolvedTheme } = useTheme();

  return (
    <Toaster
      theme={resolvedTheme === "light" ? "light" : "dark"}
      position="bottom-right"
      closeButton
      duration={4500}
      toastOptions={{
        classNames: {
          toast: "font-sans",
          title: "font-sans",
          description: "font-sans",
        },
      }}
    />
  );
}
