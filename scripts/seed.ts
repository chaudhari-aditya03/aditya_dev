import { loadScriptEnv } from "./lib/script-env";
import { assertSeedAllowed, parseSeedArgs, runSeed } from "./seed/run";

/**
 * Seed the database with demo/sample content: `npm run db:seed [-- --only=<group>]`.
 *
 * - Safe to rerun: existing documents are never overwritten (owner edits win).
 * - Restores missing seeded documents.
 * - Refuses `NODE_ENV=production` unless `ALLOW_PRODUCTION_SEED=true`.
 * - Seeds no admin users, sessions, requests, messages, or media assets.
 */
async function main() {
  loadScriptEnv();
  assertSeedAllowed();

  const { disconnectDB } = await import("../src/lib/db/mongodb");
  const { only } = parseSeedArgs(process.argv.slice(2));

  try {
    const summary = await runSeed({ only });
    console.log(
      `Seed complete · inserted=${summary.inserted} · skipped=${summary.skipped} · ${summary.durationMs} ms`,
    );
    console.log(`Groups: ${summary.groups.join(", ")}`);
    for (const [collection, counts] of Object.entries(summary.collections)) {
      console.log(`  ${collection}: inserted=${counts.inserted} skipped=${counts.skipped}`);
    }
    if (summary.latestProjectLinked) {
      console.log("Linked the seeded featured project as SiteSettings.liveStatus.latestProjectId.");
    }
    console.log(
      "Note: rerunning restores missing seed records and never overwrites existing edits. To remove a sample permanently, delete it and do not rerun the seed.",
    );
  } finally {
    await disconnectDB();
  }
}

main().catch((error: unknown) => {
  const message = error instanceof Error ? error.message : String(error);
  console.error(`Seed failed — ${message}`);
  process.exitCode = 1;
});
