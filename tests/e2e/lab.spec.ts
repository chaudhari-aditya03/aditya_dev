import { expect, test, type Page } from "@playwright/test";

async function collectPageErrors(page: Page): Promise<string[]> {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  page.on("console", (message) => {
    if (message.type() === "error") errors.push(message.text());
  });
  return errors;
}

async function expectNoOverflow(page: Page) {
  const overflow = await page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    clientWidth: document.documentElement.clientWidth,
  }));
  expect(overflow.scrollWidth).toBeLessThanOrEqual(overflow.clientWidth);
}

test.describe("lab — terminal tool", () => {
  test("deep link renders the full terminal and commands answer from snapshot data", async ({
    page,
  }) => {
    const errors = await collectPageErrors(page);
    await page.goto("/lab");

    await expect(page.getByRole("heading", { level: 1 })).toContainText(
      "A workbench for curious builds.",
    );
    await expect(page.getByRole("link", { name: "Terminal" })).toHaveAttribute(
      "aria-current",
      "page",
    );
    await expect(page.getByRole("log", { name: "Terminal output" })).toContainText("whoami");
    await expect(page.getByRole("log", { name: "Terminal output" })).toContainText("aditya");

    const input = page.getByLabel("Terminal command");
    await input.fill("skills");
    await input.press("Enter");
    await expect(page.getByRole("log", { name: "Terminal output" })).toContainText("frontend:");

    await input.fill("definitely-not-a-command");
    await input.press("Enter");
    await expect(page.getByRole("log", { name: "Terminal output" })).toContainText(
      "command not found",
    );

    await input.fill("clear");
    await input.press("Enter");
    await expect(page.getByRole("log", { name: "Terminal output" })).toContainText(
      "Output cleared",
    );

    await expectNoOverflow(page);
    expect(errors).toEqual([]);
  });
});

test.describe("lab — stack explorer", () => {
  test("ARIA tabs switch categories by click and arrow keys, with skill detail", async ({
    page,
  }) => {
    const errors = await collectPageErrors(page);
    await page.goto("/lab?tool=stack");

    const tablist = page.getByRole("tablist", { name: "Skill categories" });
    await expect(tablist).toBeVisible();
    await expect(page.getByRole("tab", { name: /Frontend/ })).toHaveAttribute(
      "aria-selected",
      "true",
    );

    await page.getByRole("tab", { name: /Backend/ }).click();
    await expect(page.getByRole("tab", { name: /Backend/ })).toHaveAttribute(
      "aria-selected",
      "true",
    );
    await expect(page.getByRole("tabpanel", { name: /Backend/ })).toBeVisible();

    // Arrow keys move between tabs (automatic activation).
    await page.getByRole("tab", { name: /Backend/ }).focus();
    await page.keyboard.press("ArrowRight");
    await expect(page.getByRole("tab", { name: /Database/ })).toHaveAttribute(
      "aria-selected",
      "true",
    );

    // Selecting a skill shows its detail.
    const firstSkill = page
      .getByRole("tabpanel", { name: /Database/ })
      .locator("button")
      .first();
    const skillName = (await firstSkill.textContent())?.replace("Core", "").trim();
    await firstSkill.click();
    await expect(page.getByRole("heading", { name: skillName ?? "" })).toBeVisible();

    await expectNoOverflow(page);
    expect(errors).toEqual([]);
  });

  test("stack is overflow-free on mobile", async ({ page }) => {
    await page.setViewportSize({ width: 360, height: 800 });
    await page.goto("/lab?tool=stack");
    await expectNoOverflow(page);
  });
});

test.describe("lab — experiments gallery and demos", () => {
  test("gallery lists seeded experiments and links to details", async ({ page }) => {
    const errors = await collectPageErrors(page);
    await page.goto("/lab?tool=experiments");

    await expect(page.getByRole("link", { name: "Easing Lab" })).toBeVisible();
    await expect(page.getByRole("link", { name: "Contrast Check" })).toBeVisible();
    await expect(page.getByRole("link", { name: "Grid Composer" })).toBeVisible();
    await expect(page.getByText("Sample", { exact: true }).first()).toBeVisible();
    await expect(page.getByText("Placeholder mockup", { exact: true }).first()).toBeVisible();
    await expect(page.locator('a[href="#"]')).toHaveCount(0);
    expect(errors).toEqual([]);
  });

  test("Easing Lab demo edits points, formats CSS, and runs the preview", async ({ page }) => {
    const errors = await collectPageErrors(page);
    await page.goto("/lab/experiments/easing-lab");

    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Easing Lab");
    await expect(page.getByText("Sample experiment", { exact: true })).toBeVisible();
    await expect(page.locator('meta[name="robots"]').first()).toHaveAttribute("content", /noindex/);

    const css = page.getByText("cubic-bezier(0.16, 1, 0.3, 1)");
    await expect(css).toBeVisible();

    const x1 = page.getByLabel(/x1 \(0–1\)/);
    await x1.fill("0.5");
    await expect(page.getByText("cubic-bezier(0.5, 1, 0.3, 1)")).toBeVisible();

    // Presets apply known values.
    await page.getByRole("button", { name: "Linear" }).click();
    await expect(page.getByText("cubic-bezier(0, 0, 1, 1)")).toBeVisible();

    await page.getByRole("button", { name: "Run preview" }).click();
    await expect(page.getByRole("button", { name: "Overshoot" })).toBeVisible();

    await expectNoOverflow(page);
    expect(errors).toEqual([]);
  });

  test("Contrast Check demo computes WCAG levels for good and poor pairs", async ({ page }) => {
    await page.goto("/lab/experiments/contrast-check");
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Contrast Check");

    // Defaults (#f3f5ec on #090b0a) pass everything.
    await expect(page.getByText(/^\d+\.\d\d:1$/)).toBeVisible();
    await expect(page.getByText("AA — normal text (4.5:1)")).toBeVisible();
    const aaRow = page.locator("li", { hasText: "AA — normal text (4.5:1)" });
    await expect(aaRow).toContainText("Pass");

    // A muddy pair fails AA normal text.
    await page.getByLabel("Foreground hex value").fill("#777777");
    await page.getByLabel("Background hex value").fill("#888888");
    await expect(page.locator("li", { hasText: "AA — normal text (4.5:1)" })).toContainText("Fail");
    await expect(page.getByText("Large preview text")).toBeVisible();

    // Swap restores a passing pair (same ratio either way).
    await page.getByRole("button", { name: "Swap colors" }).click();
    await expect(page.getByLabel("Foreground hex value")).toHaveValue("#888888");
  });

  test("Grid Composer is an honest write-up without a fake demo", async ({ page }) => {
    await page.goto("/lab/experiments/grid-composer");
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Grid Composer");
    await expect(page.getByText("A prototype write-up.").first()).toBeVisible();
    await expect(page.getByText(/no live interactive demo yet/)).toBeVisible();
  });

  test("unknown experiment slug renders the not-found page", async ({ page }) => {
    await page.goto("/lab/experiments/no-such-experiment");
    await expect(page.getByRole("heading", { level: 1 })).toContainText(
      "This page isn't in the workspace.",
    );
  });
});

test.describe("lab — playground sandbox", () => {
  test("frame route serves deny-all CSP with no-store", async ({ request }) => {
    const response = await request.get("/lab/frame");
    expect(response.status()).toBe(200);
    const csp = response.headers()["content-security-policy"] ?? "";
    expect(csp).toContain("connect-src 'none'");
    expect(csp).toContain("default-src 'none'");
    expect(response.headers()["cache-control"]).toContain("no-store");
    const body = await response.text();
    expect(body).toContain("playground:run");
  });

  test("sample code runs and logs; errors, blocked fetch, and parent access surface in console", async ({
    page,
  }) => {
    await page.goto("/lab?tool=playground");

    const iframe = page.locator('iframe[title="Playground preview (sandboxed)"]');
    await expect(iframe).toBeVisible();
    await expect(iframe).toHaveAttribute("sandbox", "allow-scripts");

    await page.getByRole("button", { name: "Run", exact: true }).click();
    const consoleLog = page.getByRole("log", { name: "Playground console output" });
    await expect(consoleLog).toContainText("Playground ready:");
    await expect(consoleLog).toContainText("Hello from the playground");

    // JavaScript errors surface without breaking the parent page.
    await page.getByRole("tab", { name: "JavaScript" }).click();
    await page.getByLabel("JavaScript editor").fill("throw new Error('boom-from-frame');");
    await page.getByRole("button", { name: "Run", exact: true }).click();
    await expect(consoleLog).toContainText("boom-from-frame");
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();

    // Network is blocked by the frame CSP.
    await page
      .getByLabel("JavaScript editor")
      .fill(
        "fetch('https://example.com').then(() => console.log('FETCH_OK')).catch((e) => console.log('fetch blocked: ' + e.name));",
      );
    await page.getByRole("button", { name: "Run", exact: true }).click();
    await expect(consoleLog).toContainText("fetch blocked");
    await expect(consoleLog).not.toContainText("FETCH_OK");

    // Parent DOM access is blocked by the opaque origin.
    await page
      .getByLabel("JavaScript editor")
      .fill(
        "try { console.log('parent title: ' + parent.document.title); } catch (e) { console.log('parent blocked: ' + e.name); }",
      );
    await page.getByRole("button", { name: "Run", exact: true }).click();
    await expect(consoleLog).toContainText("parent blocked");

    // Top navigation attempt is blocked cross-origin.
    await page
      .getByLabel("JavaScript editor")
      .fill(
        "try { window.top.location.href = 'https://example.com'; console.log('top nav allowed'); } catch (e) { console.log('top nav blocked: ' + e.name); }",
      );
    await page.getByRole("button", { name: "Run", exact: true }).click();
    await expect(consoleLog).toContainText(/top nav blocked|top nav allowed/);
    expect(page.url()).toContain("/lab?tool=playground");

    // Cookies are unreachable inside the opaque-origin frame (access throws).
    await page
      .getByLabel("JavaScript editor")
      .fill(
        "try { console.log('cookies=[' + document.cookie + ']'); } catch (e) { console.log('cookie access blocked: ' + e.name); }",
      );
    await page.getByRole("button", { name: "Run", exact: true }).click();
    await expect(consoleLog).toContainText("cookie access blocked");

    await expectNoOverflow(page);
  });

  test("playground editor tabs and reset work on mobile width", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/lab?tool=playground");
    await page.getByRole("tab", { name: "CSS" }).click();
    await expect(page.getByLabel("CSS editor")).toBeVisible();
    await expect(page.getByLabel("HTML editor")).toBeHidden();
    await page.getByRole("button", { name: "Reset" }).click();
    await expect(page.getByLabel("CSS editor")).toContainText(".card");
    await expectNoOverflow(page);
  });
});

test.describe("lab without JavaScript", () => {
  test.use({ javaScriptEnabled: false });

  test("terminal session, stack panels, and experiments gallery are server-rendered", async ({
    page,
  }) => {
    await page.goto("/lab");
    await expect(page.getByRole("log", { name: "Terminal output" })).toContainText("whoami");

    await page.goto("/lab?tool=stack");
    await expect(page.getByRole("heading", { level: 1 })).toContainText("curious builds");
    await expect(page.getByText("TypeScript").first()).toBeVisible();

    await page.goto("/lab?tool=experiments");
    await expect(page.getByRole("link", { name: "Easing Lab" })).toBeVisible();
  });
});
