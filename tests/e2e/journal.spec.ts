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

test.describe("journal index", () => {
  test("lists seeded articles with featured band and honest labels", async ({ page }) => {
    const errors = await collectPageErrors(page);
    await page.goto("/journal");

    await expect(page).toHaveTitle(/Journal/);
    await expect(page.getByRole("heading", { level: 1 })).toContainText("building in public");
    await expect(page.getByText("Featured entry")).toBeVisible();
    await expect(page.getByText(/Showing 1–3 of 3 articles/)).toBeVisible();
    await expect(page.getByText("Sample", { exact: true }).first()).toBeVisible();
    await expect(page.getByText("Placeholder mockup", { exact: true }).first()).toBeVisible();
    await expect(page.locator('a[href="#"]')).toHaveCount(0);
    await expectNoOverflow(page);
    expect(errors).toEqual([]);
  });

  test("filters by category chip, tag select, and search; empty state clears", async ({ page }) => {
    const errors = await collectPageErrors(page);
    await page.goto("/journal");

    await page
      .getByRole("group", { name: "Filter articles by category" })
      .getByRole("link", { name: "Lessons Learned" })
      .click();
    await expect(page).toHaveURL(/category=lessons-learned/);
    await expect(page.getByText(/Showing 1–1 of 1 article/)).toBeVisible();
    await page.getByRole("link", { name: "Remove filter Category: Lessons Learned" }).click();
    await expect(page).toHaveURL(/\/journal$/);

    await page.getByLabel("Tag").selectOption("git");
    await expect(page).toHaveURL(/tag=git/);
    await expect(
      page.getByRole("link", { name: "A Practical Git Workflow for Small Teams", exact: true }),
    ).toBeVisible();
    await page.getByRole("link", { name: "Clear all" }).click();
    await expect(page).toHaveURL(/\/journal$/);

    const search = page.getByLabel("Search articles");
    await search.fill("lab notebook");
    await expect(page).toHaveURL(/q=lab/);
    await expect(
      page.getByRole("link", { name: "Learning in Public with a Lab Notebook", exact: true }),
    ).toBeVisible();

    await search.fill("zzzz-no-such-article");
    await expect(
      page.getByRole("heading", { name: "No articles match these filters" }),
    ).toBeVisible();
    await page.getByRole("link", { name: "Clear filters" }).click();
    await expect(page).toHaveURL(/\/journal$/);
    await expect(search).toHaveValue("");

    expect(errors).toEqual([]);
  });

  test("mobile filter sheet applies tag without overflow", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/journal");
    await page.getByRole("button", { name: "Filters" }).click();
    const sheet = page.getByRole("dialog", { name: "Filter articles" });
    await expect(sheet).toBeVisible();
    await sheet.getByLabel("Tag").selectOption("api");
    await sheet.getByRole("button", { name: "Apply filters" }).click();
    await expect(sheet).toBeHidden();
    await expect(page).toHaveURL(/tag=api/);
    await expectNoOverflow(page);
  });
});

test.describe("journal article detail", () => {
  test("renders editorial layout, TOC, share actions, author card, JSON-LD, and sample noindex", async ({
    page,
  }) => {
    const errors = await collectPageErrors(page);
    await page.context().grantPermissions(["clipboard-read", "clipboard-write"]);
    await page.goto("/journal/designing-clear-rest-api-contracts");

    await expect(page.getByRole("heading", { level: 1 })).toContainText(
      "Designing Clear REST API Contracts",
    );
    await expect(page.locator('meta[name="robots"]').first()).toHaveAttribute("content", /noindex/);
    await expect(page.getByText("Sample journal entry", { exact: true })).toBeVisible();
    await expect(page.getByText("Written by")).toBeVisible();
    await expect(page.getByText("Aditya Bapusaheb Chaudhari").first()).toBeVisible();
    await expect(page.getByText(/min read/).first()).toBeVisible();

    // TOC anchor navigation.
    const tocLink = page
      .getByRole("navigation", { name: "Table of contents" })
      .locator("a")
      .first();
    const href = await tocLink.getAttribute("href");
    expect(href).toMatch(/^#/);
    await tocLink.click();
    await expect(page).toHaveURL(new RegExp(`${href!.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}$`));
    await expect(page.locator(href ?? "")).toBeVisible();

    // Share: copy link reports success via aria-live region.
    await page.getByRole("button", { name: "Copy link" }).click();
    await expect(page.getByText("Link copied")).toBeVisible();

    // Valid Article JSON-LD.
    const jsonLd = await page.locator('script[type="application/ld+json"]').first().textContent();
    const parsed = JSON.parse(jsonLd ?? "{}") as Record<string, unknown>;
    expect(parsed["@type"]).toBe("Article");
    expect(parsed.headline).toContain("Designing Clear REST API Contracts");
    expect(parsed.url).toContain("/journal/designing-clear-rest-api-contracts");

    await expect(page.getByRole("heading", { name: "More from the journal." })).toBeVisible();
    await expectNoOverflow(page);
    expect(errors).toEqual([]);
  });

  test("unknown article slug renders the not-found page", async ({ page }) => {
    await page.goto("/journal/no-such-article");
    await expect(page.getByRole("heading", { level: 1 })).toContainText(
      "This page isn't in the workspace.",
    );
  });

  test("article is overflow-free on mobile and in light theme", async ({ page }) => {
    await page.setViewportSize({ width: 360, height: 800 });
    await page.goto("/journal/designing-clear-rest-api-contracts");
    await expectNoOverflow(page);
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.getByRole("button", { name: "Switch to light theme" }).click();
    await expectNoOverflow(page);
  });
});

test.describe("journal without JavaScript", () => {
  test.use({ javaScriptEnabled: false });

  test("index filters and article render server-side", async ({ page }) => {
    await page.goto("/journal?tag=git");
    await expect(page.getByText(/Showing 1–1 of 1 article/)).toBeVisible();

    await page.goto("/journal/designing-clear-rest-api-contracts");
    await expect(page.getByRole("heading", { level: 1 })).toContainText(
      "Designing Clear REST API Contracts",
    );
    await expect(page.getByText("Sample journal entry", { exact: true })).toBeVisible();
  });
});
