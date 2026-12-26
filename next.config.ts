import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Next.js 16 defaults: Cache Components + Partial Prefetching.
  // Public reads will use `use cache` / `cacheTag` inside `src/lib/cache` from M2 onward.
  cacheComponents: true,
  partialPrefetching: true,
  poweredByHeader: false,
  // Keep native/server packages out of the bundler so Mongo/Mongoose works predictably.
  serverExternalPackages: ["mongoose"],
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
