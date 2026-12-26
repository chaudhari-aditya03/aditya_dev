import type { ReactNode } from "react";

/**
 * Route transition shell. A thin lime hairline signals navigation without
 * hiding or delaying page content (the LCP element is never animated in).
 */
export default function Template({ children }: { children: ReactNode }) {
  return (
    <>
      <div aria-hidden="true" className="route-progress" />
      {children}
    </>
  );
}
