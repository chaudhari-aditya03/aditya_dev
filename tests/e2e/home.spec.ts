import { expect, test, type Page } from "@playwright/test";

const HERO_HEADLINE = "Building digital experiences that make ideas useful.";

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

test.describe("home — the desk", () => {
  test("renders the complete, data-driven homepage without console errors", async ({ page }) => {
    const errors = await collectPageErrors(page);
    await page.goto("/");

    await expect(page).toHaveTitle(/Aditya Bapusaheb Chaudhari.*ADITYA\.DEV/);
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute("content", /noindex/);

    const heading = page.getByRole("heading", { level: 1 });
    await expect(heading).toHaveCount(1);
    await expect(heading).toHaveText(HERO_HEADLINE);
    await expect(heading.locator("em")).toHaveText("ideas useful.");
    await expect(heading.locator("em")).toHaveClass(/font-display/);

    await expect(page.getByText("Available for collaboration").first()).toBeVisible();
    await expect(page.getByText("Aditya Bapusaheb Chaudhari").first()).toBeVisible();
    await expect(page.getByText("Junior Software Developer").first()).toBeVisible();
    await expect(page.getByRole("link", { name: "Akarvi Labs Pvt. Ltd." }).first()).toHaveAttribute(
      "href",
      "https://akarvi.com",
    );

    // Fixed section order from DESIGN_SYSTEM §4.
    const sectionIds = await page
      .locator("main section[id]")
      .evaluateAll((nodes) => nodes.map((node) => node.id));
    expect(sectionIds).toEqual([
      "work",
      "journey",
      "stack",
      "signal",
      "activity",
      "resources",
      "collaborate",
    ]);

    // No standalone stats strip, no fabricated NOW BUILDING card with sample data.
    await expect(page.getByRole("complementary", { name: "Now building" })).toHaveCount(0);
    await expect(page.getByText("Stats", { exact: true })).toHaveCount(0);

    // Unconfigured owner channels stay absent; no dead placeholder anchors.
    await expect(page.locator('a[href="#"]')).toHaveCount(0);
    await expect(page.locator('a[href^="mailto:"]')).toHaveCount(0);
    await expect(page.locator('a[href*="github.com"]')).toHaveCount(0);
    await expect(page.locator('a[href*="linkedin.com"]')).toHaveCount(0);

    // Sample/placeholder content is visibly labelled.
    await expect(page.getByText("Sample", { exact: true }).first()).toBeVisible();
    await expect(page.getByText("Placeholder mockup", { exact: true }).first()).toBeVisible();

    expect(errors).toEqual([]);
  });

  test("every internal navigation destination resolves", async ({ page, request }) => {
    await page.goto("/");
    const hrefs = await page
      .locator('a[href^="/"]')
      .evaluateAll((nodes) =>
        Array.from(new Set(nodes.map((node) => node.getAttribute("href") ?? ""))).filter((href) =>
          href.startsWith("/"),
        ),
      );
    expect(hrefs.length).toBeGreaterThan(5);
    for (const href of hrefs) {
      const path = href.split("#")[0] || "/";
      const response = await request.get(path);
      expect(response.status(), `${href} should resolve`).toBeLessThan(400);
    }
  });

  test("theme defaults to dark, switches to light, and persists", async ({ page }) => {
    await page.goto("/");
    const html = page.locator("html");

    await expect(html).toHaveClass(/\bdark\b/);
    await page.getByRole("button", { name: "Switch to light theme" }).click();
    await expect(html).toHaveClass(/\blight\b/);
    await expect(page.getByRole("button", { name: "Switch to dark theme" })).toBeVisible();
    await expectNoOverflow(page);

    await page.reload();
    await expect(html).toHaveClass(/\blight\b/);
  });

  test("work showcase filter chips show honest counts", async ({ page }) => {
    await page.goto("/");
    const work = page.locator("#work");
    await expect(work.getByText("Showing all 6")).toBeVisible();

    await work.getByRole("button", { name: "Backend" }).click();
    await expect(work.getByRole("button", { name: "Backend" })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
    await expect(work.getByText("1 of 6 · Backend")).toBeVisible();
    await expect(work.getByRole("link", { name: "SentinelX" })).toBeVisible();
    await expect(work.getByRole("link", { name: "Ecomax E-Care CRM" })).toHaveCount(0);

    await work.getByRole("button", { name: "All" }).click();
    await expect(work.getByText("Showing all 6")).toBeVisible();
  });

  test("command palette opens with keyboard, searches published content, navigates, and restores focus", async ({
    page,
  }) => {
    const errors = await collectPageErrors(page);
    await page.goto("/");

    const trigger = page.getByRole("button", { name: "Open command palette" }).first();
    await trigger.focus();
    await page.keyboard.press("Control+K");

    const dialog = page.getByRole("dialog", { name: "Command palette" });
    await expect(dialog).toBeVisible();
    const input = page.getByRole("combobox", { name: "Search the workspace" });
    await expect(input).toBeFocused();

    await input.fill("ecomax");
    const result = page.getByRole("option", { name: /Ecomax E-Care CRM/ });
    await expect(result).toBeVisible();
    await expect(result).toContainText("Sample");

    await input.fill("no-such-public-content-zz");
    await expect(page.getByRole("option")).toHaveCount(0);
    await expect(page.getByText(/No matches for/)).toBeVisible();

    await input.fill("ecomax");
    await page.getByRole("option", { name: /Ecomax E-Care CRM/ }).click();
    await expect(page).toHaveURL(/\/projects\/ecomax-ecare-crm$/);

    await page.goto("/");
    await page.getByRole("button", { name: "Open command palette" }).first().click();
    await expect(dialog).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(dialog).toBeHidden();
    await expect(page.getByRole("button", { name: "Open command palette" }).first()).toBeFocused();

    expect(errors).toEqual([]);
  });

  test("terminal runs commands, recalls history, runs chips, and clears", async ({ page }) => {
    await page.goto("/");
    const terminal = page.getByRole("region", { name: "Interactive terminal" });
    const output = terminal.getByRole("log", { name: "Terminal output" });
    const input = terminal.getByLabel("Terminal command");

    await expect(output).toContainText("aditya — junior software developer @ Akarvi Labs");
    await expect(output).toContainText("ecomax-ecare-crm → /projects/ecomax-ecare-crm");

    await input.fill("whoami");
    await input.press("Enter");
    await expect(output).toContainText("$whoami");

    await input.fill("contact");
    await input.press("Enter");
    await expect(output).toContainText("No public contact channels are live yet");

    await input.press("ArrowUp");
    await expect(input).toHaveValue("contact");
    await input.press("ArrowUp");
    await expect(input).toHaveValue("whoami");
    await input.press("ArrowDown");
    await expect(input).toHaveValue("contact");

    await terminal.getByRole("button", { name: "Run skills" }).click();
    await expect(output).toContainText("frontend:");

    await terminal.getByRole("button", { name: "Clear terminal output" }).click();
    await expect(output).toContainText("Output cleared.");
    await expect(output.locator("p", { hasText: "$whoami" })).toHaveCount(0);
  });

  test("mobile shell uses the top bar, dock, and menu sheet without overflow", async ({ page }) => {
    const errors = await collectPageErrors(page);
    await page.setViewportSize({ width: 360, height: 780 });
    await page.goto("/");

    await expectNoOverflow(page);
    const dock = page.getByRole("navigation", { name: "Primary mobile navigation" });
    await expect(dock).toBeVisible();
    await expect(dock.getByRole("link", { name: "Home" })).toHaveAttribute("aria-current", "page");

    const menuButton = page.getByRole("button", { name: "Open menu" });
    await menuButton.click();
    const sheet = page.getByRole("dialog", { name: "Workspace menu" });
    await expect(sheet).toBeVisible();
    await expect(sheet.getByRole("link", { name: /Contact/ })).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(sheet).toBeHidden();

    await page.getByRole("button", { name: "Switch to light theme" }).click();
    await expect(page.locator("html")).toHaveClass(/\blight\b/);
    await expectNoOverflow(page);
    expect(errors).toEqual([]);
  });

  test("no horizontal overflow across the responsive matrix in both themes", async ({ page }) => {
    await page.goto("/");
    for (const width of [360, 375, 390, 430, 768, 1024, 1280, 1440, 1920]) {
      await page.setViewportSize({ width, height: 900 });
      await expectNoOverflow(page);
    }

    await page.setViewportSize({ width: 1440, height: 900 });
    await page.getByRole("button", { name: "Switch to light theme" }).click();
    for (const width of [360, 768, 1440, 1920]) {
      await page.setViewportSize({ width, height: 900 });
      await expectNoOverflow(page);
    }
  });
});

test.describe("home without JavaScript", () => {
  test.use({ javaScriptEnabled: false });

  test("renders hero, identity, terminal session, and projects in static HTML", async ({
    page,
  }) => {
    await page.goto("/");

    const heading = page.getByRole("heading", { level: 1 });
    await expect(heading).toBeVisible();
    await expect(heading).toHaveText(HERO_HEADLINE);
    await expect(page.getByText("Available for collaboration").first()).toBeVisible();
    await expect(page.getByText("Junior Software Developer").first()).toBeVisible();
    await expect(page.getByRole("log", { name: "Terminal output" })).toContainText(
      "aditya — junior software developer",
    );
    await expect(page.getByRole("link", { name: "Ecomax E-Care CRM" })).toBeVisible();
    await expect(page.getByRole("heading", { name: /Learning in public/ })).toBeVisible();
    await expect(page.getByText("Lately, in public.")).toBeVisible();
  });
});
