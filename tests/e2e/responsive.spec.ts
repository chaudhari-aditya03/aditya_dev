import { expect, test, type Page } from "@playwright/test";

const WIDTHS = [360, 390, 768, 1024, 1440, 1920] as const;

const ROUTES = [
  "/",
  "/about",
  "/projects",
  "/projects/ecomax-ecare-crm",
  "/lab?tool=stack",
  "/lab?tool=playground",
  "/learning",
  "/learning/java-backend-foundations-roadmap",
  "/journal",
  "/journal/designing-clear-rest-api-contracts",
  "/contact",
  "/collaborate",
] as const;

async function expectNoOverflow(page: Page) {
  const overflow = await page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    clientWidth: document.documentElement.clientWidth,
  }));
  expect(overflow.scrollWidth).toBeLessThanOrEqual(overflow.clientWidth);
}

test.describe("responsive matrix — no horizontal overflow at any width", () => {
  for (const route of ROUTES) {
    test(`${route} is overflow-free across widths`, async ({ page }) => {
      await page.goto(route);
      await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
      for (const width of WIDTHS) {
        await page.setViewportSize({ width, height: 900 });
        await expectNoOverflow(page);
        await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
      }
    });
  }

  test("key routes also stay overflow-free in light theme", async ({ page }) => {
    await page.goto("/");
    await page.getByRole("button", { name: "Switch to light theme" }).click();
    for (const route of ["/", "/projects", "/contact"] as const) {
      await page.goto(route);
      for (const width of [360, 768, 1440]) {
        await page.setViewportSize({ width, height: 900 });
        await expectNoOverflow(page);
      }
    }
  });
});

test.describe("security headers on key responses", () => {
  test("public pages carry baseline headers + public CSP", async ({ request }) => {
    const response = await request.get("/");
    expect(response.status()).toBe(200);
    const headers = response.headers();
    expect(headers["x-content-type-options"]).toBe("nosniff");
    expect(headers["x-frame-options"]).toBe("DENY");
    expect(headers["referrer-policy"]).toContain("strict-origin");
    expect(headers["content-security-policy"]).toContain("default-src 'self'");
    expect(headers["content-security-policy"]).toContain("frame-ancestors 'none'");
  });

  test("playground frame keeps its deny-all CSP and no-store", async ({ request }) => {
    const response = await request.get("/lab/frame");
    expect(response.headers()["content-security-policy"]).toContain("default-src 'none'");
    expect(response.headers()["content-security-policy"]).toContain("connect-src 'none'");
    expect(response.headers()["cache-control"]).toContain("no-store");
  });

  test("admin login is no-store with nonce CSP; dashboard redirects when unauthenticated", async ({
    request,
  }) => {
    const login = await request.get("/admin/login");
    expect(login.headers()["cache-control"]).toContain("no-store");
    expect(login.headers()["content-security-policy"]).toContain("nonce-");
    expect(login.headers()["content-security-policy"]).toContain("strict-dynamic");

    const dashboard = await request.get("/admin", { maxRedirects: 0 });
    expect([301, 302, 303, 307, 308]).toContain(dashboard.status());
    expect(dashboard.headers()["location"]).toContain("/admin/login");
  });

  test("robots and sitemap follow ALLOW_INDEXING=false staging rules", async ({ request }) => {
    const robots = await request.get("/robots.txt");
    expect(await robots.text()).toContain("Disallow: /");
    const sitemap = await request.get("/sitemap.xml");
    const body = await sitemap.text();
    // Empty urlset while indexing is disabled; no sample/admin URLs leak in.
    expect(body).not.toContain("/admin");
    expect(body).not.toContain("ecomax-ecare-crm");
  });
});
