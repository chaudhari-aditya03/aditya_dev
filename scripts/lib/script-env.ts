import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { parseEnv } from "node:util";

/**
 * Load local script environment with Next.js-like precedence:
 * existing process env > `.env.local` > `.env`.
 * Real environment variables (CI/Vercel/tests) are never overwritten.
 */
export function loadScriptEnv(cwd: string = process.cwd()): string | null {
  let loadedPath: string | null = null;

  for (const file of [".env.local", ".env"]) {
    const path = resolve(cwd, file);
    if (!existsSync(path)) continue;

    const parsed = parseEnv(readFileSync(path, "utf8"));
    for (const [key, value] of Object.entries(parsed)) {
      if (value !== undefined && process.env[key] === undefined) {
        process.env[key] = value;
      }
    }
    loadedPath = path;
  }

  return loadedPath;
}
