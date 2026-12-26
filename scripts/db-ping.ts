import { loadScriptEnv } from "./lib/script-env";

/**
 * Verify local MongoDB connectivity.
 *
 * Loads `.env.local` (then `.env`) before importing server modules, so this
 * works without the Next.js runtime.
 */
async function main() {
  loadScriptEnv();

  const { disconnectDB, pingDatabase } = await import("../src/lib/db/mongodb");
  const startedAt = performance.now();

  try {
    const result = await pingDatabase();
    const elapsed = Math.round(performance.now() - startedAt);
    console.log(
      `MongoDB ping OK · database="${result.database}" · ${elapsed} ms (ping ${result.latencyMs} ms)`,
    );
  } finally {
    await disconnectDB();
  }
}

main().catch((error: unknown) => {
  const message = error instanceof Error ? error.message : String(error);
  console.error(`MongoDB ping failed — ${message}`);
  process.exitCode = 1;
});
