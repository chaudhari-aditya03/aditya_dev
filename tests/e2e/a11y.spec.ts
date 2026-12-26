import { expect, test } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";

const ROUTES = [
  "/",
  "/about",
  "/projects",
  "/projects/ecomax-ecare-crm",
  "/lab",
  "/lab?tool=stack",
  "/lab?tool=playground",
  "/lab/experiments/easing-lab",
  "/lab/experiments/contrast-check",
  "/learning",
  "/learning/java-backend-foundations-roadmap",
  "/journal",
  "/journal/designing-clear-rest-api-contracts",
  "/contact",
  "/collaborate",
] as const;

test.describe("accessibility (axe) — public routes, dark theme", () => {
  for (const route of ROUTES) {
    test(`no critical/serious axe violations on ${route}`, async ({ page }) => {
      await page.goto(route);
      await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
      const results = await new AxeBuilder({ page })
        .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
        .analyze();
      const blocking = results.violations.filter(
        (violation) => violation.impact === "critical" || violation.impact === "serious",
      );
      const summary = blocking.map(
        (violation) =>
          `${violation.id} (${violation.impact}): ${violation.nodes[0]?.html?.slice(0, 160) ?? ""}`,
      );
      expect(summary, `axe blocking violations on ${route}`).toEqual([]);
    });
  }
});

test.describe("accessibility (axe) — light theme spot checks", () => {
  for (const route of ["/", "/contact", "/projects"] as const) {
    test(`no critical/serious axe violations on ${route} in light theme`, async ({ page }) => {
      await page.goto(route);
      await page.getByRole("button", { name: "Switch to light theme" }).click();
      await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
      const results = await new AxeBuilder({ page })
        .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
        .analyze();
      const blocking = results.violations.filter(
        (violation) => violation.impact === "critical" || violation.impact === "serious",
      );
      const summary = blocking.map(
        (violation) =>
          `${violation.id} (${violation.impact}): ${violation.nodes[0]?.html?.slice(0, 200) ?? ""}`,
      );
      expect(summary, `axe blocking violations on ${route} (light)`).toEqual([]);
    });
  }
});

test.describe("keyboard and reduced-motion spot checks", () => {
  test("skip link is the first focusable element and targets main", async ({ page }) => {
    await page.goto("/projects");
    await page.keyboard.press("Tab");
    const focused = page.getByRole("link", { name: /Skip to content/i });
    await expect(focused).toBeFocused();
    await focused.press("Enter");
    await expect(page.locator("#main-content")).toBeFocused();
  });

  test("reduced-motion preference disables the reveal animation", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto("/");
    // Hero heading is immediately visible (no reveal delay / hidden state).
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    const headingOpacity = await page
      .getByRole("heading", { level: 1 })
      .evaluate((element) => getComputedStyle(element).opacity);
    expect(headingOpacity).toBe("1");
  });

  test("command palette opens by keyboard and closes restoring focus", async ({ page }) => {
    await page.goto("/");
    const trigger = page.getByRole("button", { name: "Open command palette" }).first();
    await trigger.focus();
    const palette = page.getByRole("dialog", { name: "Command palette" });
    await expect(async () => {
      await page.keyboard.press("Control+K");
      await expect(palette).toBeVisible({ timeout: 1500 });
    }).toPass({ timeout: 10000 });
    await page.keyboard.press("Escape");
    await expect(palette).toBeHidden();
    await expect(page.getByRole("button", { name: "Open command palette" })).toBeFocused();
  });
});
