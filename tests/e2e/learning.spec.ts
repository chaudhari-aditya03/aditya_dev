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

test.describe("learning hub", () => {
  test("lists seeded resources with featured roadmap band and honest sample labels", async ({
    page,
  }) => {
    const errors = await collectPageErrors(page);
    await page.goto("/learning");

    await expect(page).toHaveTitle(/Learning Hub/);
    await expect(page.getByRole("heading", { level: 1 })).toContainText(
      "Notes for the long build.",
    );
    await expect(page.getByText("Featured roadmap")).toBeVisible();
    await expect(page.getByText("Showing 1–9 of 9 resources")).toBeVisible();
    await expect(page.getByText("Sample", { exact: true }).first()).toBeVisible();
    await expect(page.locator('a[href="#"]')).toHaveCount(0);
    await expectNoOverflow(page);
    expect(errors).toEqual([]);
  });

  test("filters by category chip, kind, difficulty, and debounced search; empty state clears", async ({
    page,
  }) => {
    const errors = await collectPageErrors(page);
    await page.goto("/learning");

    await page
      .getByRole("group", { name: "Filter learning resources by category" })
      .getByRole("link", { name: "Java Development" })
      .click();
    await expect(page).toHaveURL(/category=java/);
    await expect(page.getByText("Showing 1–1 of 1 resource")).toBeVisible();
    await expect(page.getByRole("link", { name: /Java Backend Foundations/ })).toBeVisible();
    await page.getByRole("link", { name: "Remove filter Category: Java Development" }).click();
    await expect(page).toHaveURL(/\/learning$/);

    await page.getByLabel("Kind").selectOption("roadmap");
    await expect(page).toHaveURL(/kind=roadmap/);
    await expect(page.getByText("Showing 1–2 of 2 resources")).toBeVisible();

    await page.getByLabel("Kind", { exact: true }).selectOption("all");
    await page.getByLabel("Difficulty", { exact: true }).selectOption("intermediate");
    await expect(page).toHaveURL(/difficulty=intermediate/);
    await page.getByRole("link", { name: "Clear all" }).click();
    await expect(page).toHaveURL(/\/learning$/);

    const search = page.getByLabel("Search learning resources");
    await search.fill("docker");
    await expect(page).toHaveURL(/q=docker/);
    await expect(page.getByRole("link", { name: /Docker Basics/ })).toBeVisible();

    await search.fill("zzzz-no-such-resource");
    await expect(page).toHaveURL(/q=zzzz-no-such-resource/);
    await expect(
      page.getByRole("heading", { name: "No resources match these filters" }),
    ).toBeVisible();
    await expect(page.getByText("0 resources")).toBeVisible();
    await page.getByRole("link", { name: "Clear filters" }).click();
    await expect(page).toHaveURL(/\/learning$/);
    await expect(search).toHaveValue("");

    expect(errors).toEqual([]);
  });

  test("mobile filter sheet applies kind and sort without overflow", async ({ page }) => {
    const errors = await collectPageErrors(page);
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/learning");
    await expectNoOverflow(page);

    await page.getByRole("button", { name: "Filters" }).click();
    const sheet = page.getByRole("dialog", { name: "Filter resources" });
    await expect(sheet).toBeVisible();
    await sheet.getByLabel("Kind").selectOption("roadmap");
    await sheet.getByRole("button", { name: "Apply filters" }).click();
    await expect(sheet).toBeHidden();
    await expect(page).toHaveURL(/kind=roadmap/);
    await expect(page.getByText("Showing 1–2 of 2 resources")).toBeVisible();
    await expectNoOverflow(page);
    expect(errors).toEqual([]);
  });

  test("unknown category falls back to the full hub", async ({ page }) => {
    await page.goto("/learning?category=not-a-real-category");
    await expect(page.getByText("Showing 1–9 of 9 resources")).toBeVisible();
  });
});

test.describe("learning detail", () => {
  test("renders roadmap, TOC anchors, steps, references, JSON-LD, and sample noindex", async ({
    page,
  }) => {
    const errors = await collectPageErrors(page);
    await page.goto("/learning/java-backend-foundations-roadmap");

    await expect(page.getByRole("heading", { level: 1 })).toContainText("Java Backend Foundations");
    await expect(page.locator('meta[name="robots"]').first()).toHaveAttribute("content", /noindex/);
    await expect(page.getByText("Sample study note", { exact: true })).toBeVisible();
    await expect(page.getByRole("heading", { name: "The route, step by step." })).toBeVisible();
    await expect(page.getByRole("heading", { name: "Go deeper." })).toBeVisible();
    await expect(page.getByRole("heading", { name: "Fact sheet" })).toBeVisible();

    // TOC anchor scrolls to the matching heading.
    const tocLink = page
      .getByRole("navigation", { name: "Table of contents" })
      .locator("a")
      .first();
    const href = await tocLink.getAttribute("href");
    expect(href).toMatch(/^#/);
    await tocLink.click();
    await expect(page).toHaveURL(new RegExp(`${href}$`));
    const target = page.locator(href ?? "");
    await expect(target).toBeVisible();

    // Valid LearningResource JSON-LD.
    const jsonLd = await page.locator('script[type="application/ld+json"]').first().textContent();
    const parsed = JSON.parse(jsonLd ?? "{}") as Record<string, unknown>;
    expect(parsed["@type"]).toBe("LearningResource");
    expect(parsed.url).toContain("/learning/java-backend-foundations-roadmap");

    await expect(page.getByRole("heading", { name: "Next on the reading list." })).toBeVisible();
    await expectNoOverflow(page);
    expect(errors).toEqual([]);
  });

  test("unknown resource slug renders the not-found page", async ({ page }) => {
    await page.goto("/learning/no-such-resource");
    await expect(page.getByRole("heading", { level: 1 })).toContainText(
      "This page isn't in the workspace.",
    );
  });

  test("detail is overflow-free on mobile", async ({ page }) => {
    await page.setViewportSize({ width: 360, height: 800 });
    await page.goto("/learning/java-backend-foundations-roadmap");
    await expectNoOverflow(page);
  });
});

test.describe("learning without JavaScript", () => {
  test.use({ javaScriptEnabled: false });

  test("hub filters and detail render server-side", async ({ page }) => {
    await page.goto("/learning?kind=roadmap");
    await expect(page.getByText("Showing 1–2 of 2 resources")).toBeVisible();

    await page.goto("/learning/java-backend-foundations-roadmap");
    await expect(page.getByRole("heading", { level: 1 })).toContainText("Java Backend Foundations");
    await expect(page.getByRole("heading", { name: "The route, step by step." })).toBeVisible();
  });
});
