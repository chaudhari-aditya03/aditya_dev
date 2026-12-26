"use client";

import * as TabsPrimitive from "@radix-ui/react-tabs";
import type { ComponentPropsWithRef } from "react";
import { cn } from "@/lib/utils";

const Tabs = TabsPrimitive.Root;

function TabsList({ className, ...props }: ComponentPropsWithRef<typeof TabsPrimitive.List>) {
  return (
    <TabsPrimitive.List
      className={cn(
        "inline-flex max-w-full items-center gap-1 overflow-x-auto rounded-sm border border-border bg-surface-1 p-1",
        className,
      )}
      {...props}
    />
  );
}

function TabsTrigger({ className, ...props }: ComponentPropsWithRef<typeof TabsPrimitive.Trigger>) {
  return (
    <TabsPrimitive.Trigger
      className={cn(
        "inline-flex min-h-9 shrink-0 items-center justify-center gap-2 rounded-xs px-3 py-2",
        "font-mono text-[0.6875rem] leading-none font-medium tracking-[0.1em] text-text-muted uppercase",
        "transition-[color,background-color] duration-[var(--dur-fast)] ease-[var(--ease-snap-cubic)]",
        "hover:bg-surface-2 hover:text-text",
        "data-[state=active]:bg-accent-soft data-[state=active]:text-accent-text",
        "data-[state=active]:shadow-[inset_0_-1px_0_var(--accent)]",
        "disabled:pointer-events-none disabled:opacity-50",
        className,
      )}
      {...props}
    />
  );
}

function TabsContent({ className, ...props }: ComponentPropsWithRef<typeof TabsPrimitive.Content>) {
  return <TabsPrimitive.Content className={cn("mt-4", className)} {...props} />;
}

export { Tabs, TabsContent, TabsList, TabsTrigger };
