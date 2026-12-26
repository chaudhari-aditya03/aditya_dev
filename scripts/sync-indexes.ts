import { loadScriptEnv } from "./lib/script-env";

/**
 * Create/update every model index declared in `src/models` (non-destructive).
 * Run before production launch or after index changes: `npm run db:indexes`.
 */
async function main() {
  loadScriptEnv();

  const { disconnectDB, syncAllIndexes } = await import("../src/lib/db/mongodb");
  const startedAt = performance.now();

  try {
    const summary = await syncAllIndexes();
    const elapsed = Math.round(performance.now() - startedAt);
    console.log(
      `Indexes synced · models=${summary.models} · indexes=${summary.indexes} · ${elapsed} ms`,
    );
    for (const [model, count] of Object.entries(summary.perModel)) {
      console.log(`  ${model}: ${count} index definitions`);
    }
  } finally {
    await disconnectDB();
  }
}

main().catch((error: unknown) => {
  const message = error instanceof Error ? error.message : String(error);
  console.error(`Index sync failed — ${message}`);
  process.exitCode = 1;
});
