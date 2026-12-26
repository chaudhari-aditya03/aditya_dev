import type { MetadataRoute } from "next";
import { absoluteUrl, isIndexingAllowed } from "@/lib/seo";

/**
 * Robots rules: everything disallowed while `ALLOW_INDEXING=false`; otherwise
 * allow the public site, disallow admin/api/playground-frame, point at sitemap.
 */
export default function robots(): MetadataRoute.Robots {
  if (!isIndexingAllowed()) {
    return { rules: [{ userAgent: "*", disallow: "/" }] };
  }
  return {
    rules: [
      {
        userAgent: "*",
        allow: "/",
        disallow: ["/admin", "/admin/", "/api/", "/lab/frame"],
      },
    ],
    sitemap: absoluteUrl("/sitemap.xml"),
  };
}
