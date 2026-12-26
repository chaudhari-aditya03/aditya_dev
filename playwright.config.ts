import { defineConfig, devices } from "@playwright/test";

// Default to localhost (the canonical NEXT_PUBLIC_SITE_URL origin) so
// same-origin checks on mutation endpoints pass against the local server.
const baseURL = process.env.PLAYWRIGHT_BASE_URL ?? "http://localhost:3000";

/**
 * E2E scaffold. The suite runs against the production build (`webServer`
 * builds and starts the app unless a server is already listening locally).
 *
 * Browser binaries are installed separately: `npx playwright install chromium`.
 * When they are not installed, point the run at a local Chrome instead:
 * `PLAYWRIGHT_CHANNEL=chrome npm run test:e2e`.
 */
const channel = process.env.PLAYWRIGHT_CHANNEL;

export default defineConfig({
  testDir: "./tests/e2e",
  fullyParallel: true,
  forbidOnly: Boolean(process.env.CI),
  retries: process.env.CI ? 2 : 0,
  reporter: process.env.CI ? "github" : "list",
  use: {
    baseURL,
    trace: "on-first-retry",
  },
  projects: [
    {
      name: "chromium",
      use: {
        ...devices["Desktop Chrome"],
        ...(channel ? { channel } : {}),
      },
    },
  ],
  webServer: {
    command: "npm run build && npm run start",
    url: baseURL,
    reuseExistingServer: !process.env.CI,
    timeout: 180_000,
  },
});
