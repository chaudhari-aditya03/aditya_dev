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

test.describe("about — the story behind the desk", () => {
  test("renders profile, story, journey, education, beliefs, philosophy, goals, and honest résumé state", async ({
    page,
  }) => {
    const errors = await collectPageErrors(page);
    await page.goto("/about");

    await expect(page).toHaveTitle(/About/);
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute("content", /noindex/);

    const h1 = page.getByRole("heading", { level: 1 });
    await expect(h1).toHaveCount(1);
    await expect(h1).toContainText("Building with intent");
    await expect(h1.locator("em")).toHaveText("learning in public");

    await expect(page.getByText("Junior Software Developer").first()).toBeVisible();
    await expect(page.getByRole("heading", { name: "The person behind the work." })).toBeVisible();
    await expect(page.getByRole("heading", { name: "Where I've worked & studied." })).toBeVisible();
    await expect(
      page.getByRole("heading", { name: "Foundations, formally studied." }),
    ).toBeVisible();
    await expect(
      page.getByRole("heading", { name: "What I believe about building software." }),
    ).toBeVisible();
    await expect(page.getByRole("heading", { name: "How I approach the craft." })).toBeVisible();
    await expect(page.getByRole("heading", { name: "What I'm working toward." })).toBeVisible();
    await expect(page.getByText("Résumé not uploaded yet")).toBeVisible();

    // Unconfigured channels stay absent; never dead anchors.
    await expect(page.locator('a[href="#"]')).toHaveCount(0);
    await expect(page.locator('a[href^="mailto:"]')).toHaveCount(0);
    await expect(page.locator('a[href*="github.com"]')).toHaveCount(0);
    await expect(page.locator('a[href*="linkedin.com"]')).toHaveCount(0);

    await expectNoOverflow(page);
    expect(errors).toEqual([]);
  });

  test("is usable at mobile width without overflow", async ({ page }) => {
    await page.setViewportSize({ width: 360, height: 780 });
    await page.goto("/about");
    await expectNoOverflow(page);
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  });
});

test.describe("projects — the explorer", () => {
  test("lists every seeded project with honest sample and placeholder labels", async ({ page }) => {
    const errors = await collectPageErrors(page);
    await page.goto("/projects");

    await expect(page).toHaveTitle(/Projects/);
    await expect(page.getByRole("heading", { level: 1 })).toContainText(
      "Every case study, on the bench.",
    );
    await expect(page.getByText("Showing 1–6 of 6 case studies")).toBeVisible();

    const cards = page.locator("article");
    await expect(cards).toHaveCount(6);
    await expect(page.getByText("Sample", { exact: true })).toHaveCount(6);
    await expect(page.getByText("Placeholder mockup", { exact: true }).first()).toBeVisible();
    for (const title of [
      "Ecomax E-Care CRM",
      "Maison Luxora",
      "MediPulse",
      "SentinelX",
      "DevAtlas (experimental)",
      "LimeGrid UI",
    ]) {
      await expect(page.getByRole("link", { name: title })).toBeVisible();
    }

    await expect(page.locator('a[href="#"]')).toHaveCount(0);
    await expectNoOverflow(page);
    expect(errors).toEqual([]);
  });

  test("filters by category chip, tech + stage selects, search debounce, and clears filters", async ({
    page,
  }) => {
    const errors = await collectPageErrors(page);
    await page.goto("/projects");

    // Category chip is a real link (GET-friendly URL state).
    await page
      .getByRole("group", { name: "Filter projects by category" })
      .getByRole("link", { name: "Backend" })
      .click();
    await expect(page).toHaveURL(/\/projects\?category=backend$/);
    await expect(page.getByText("Showing 1–1 of 1 case study")).toBeVisible();
    await expect(page.getByRole("link", { name: "SentinelX", exact: true })).toBeVisible();
    await expect(page.getByRole("link", { name: "Ecomax E-Care CRM" })).toHaveCount(0);
    await expect(page.getByRole("link", { name: "Remove filter Category: Backend" })).toBeVisible();

    // Clear the category chip.
    await page.getByRole("link", { name: "Remove filter Category: Backend" }).click();
    await expect(page).toHaveURL(/\/projects$/);
    await expect(page.getByText("Showing 1–6 of 6 case studies")).toBeVisible();

    // Technology select navigates immediately.
    await page.getByLabel("Technology").selectOption("React");
    await expect(page).toHaveURL(/\/projects\?tech=React$/);
    const techCount = await page.locator("article").count();
    expect(techCount).toBeGreaterThanOrEqual(1);
    await expect(page.getByRole("link", { name: "Remove filter Tech: React" })).toBeVisible();

    // Add a stage filter on top.
    await page.getByLabel("Stage").selectOption("concept");
    await expect(page).toHaveURL(/tech=React/);
    await expect(page).toHaveURL(/stage=concept/);
    await expect(page.getByRole("link", { name: "Remove filter Stage: Concept" })).toBeVisible();

    // Remove both controls via Clear all.
    await page.getByRole("link", { name: "Clear all" }).click();
    await expect(page).toHaveURL(/\/projects$/);
    await expect(page.getByText("Showing 1–6 of 6 case studies")).toBeVisible();

    // Debounced search updates the URL and results.
    const search = page.getByLabel("Search projects");
    await search.fill("SentinelX");
    await expect(page).toHaveURL(/\/projects\?q=SentinelX$/);
    await expect(page.getByText("Showing 1–1 of 1 case study")).toBeVisible();
    await expect(page.getByRole("link", { name: "SentinelX", exact: true })).toBeVisible();
    await expect(
      page.getByRole("link", { name: "Remove filter Search: “SentinelX”" }),
    ).toBeVisible();

    // No-match empty state with a working clear action.
    await search.fill("zzzz-no-such-project");
    await expect(page).toHaveURL(/q=zzzz-no-such-project/);
    await expect(
      page.getByRole("heading", { name: "No case studies match these filters" }),
    ).toBeVisible();
    await expect(page.getByText("0 case studies")).toBeVisible();
    await page.getByRole("link", { name: "Clear filters" }).click();
    await expect(page).toHaveURL(/\/projects$/);
    await expect(page.getByText("Showing 1–6 of 6 case studies")).toBeVisible();
    await expect(search).toHaveValue("");

    expect(errors).toEqual([]);
  });

  test("sort changes order and unknown filter values fall back to defaults", async ({ page }) => {
    await page.goto("/projects");
    await page.getByLabel("Sort projects").selectOption("az");
    await expect(page).toHaveURL(/\/projects\?sort=az$/);
    const titles = await page.locator("article h3").allTextContents();
    const normalized = titles.map((title) => title.trim());
    expect(normalized).toEqual([...normalized].sort());
    expect(normalized[0]).toBe("DevAtlas (experimental)");

    await page.goto("/projects?category=not-a-real-category&tech=cobol&view=masonry");
    await expect(page.getByText("Showing 1–6 of 6 case studies")).toBeVisible();
    await expect(page).toHaveURL(/\/projects\?category=not-a-real-category/);
  });

  test("grid/list view toggle updates the URL, persists in localStorage, and restores", async ({
    page,
  }) => {
    await page.goto("/projects");
    const gridButton = page.getByRole("button", { name: "Grid view" });
    const listButton = page.getByRole("button", { name: "List view" });
    await expect(gridButton).toHaveAttribute("aria-pressed", "true");

    await listButton.click();
    await expect(page).toHaveURL(/\/projects\?view=list$/);
    await expect(listButton).toHaveAttribute("aria-pressed", "true");
    expect(await page.evaluate(() => localStorage.getItem("adityadev-projects-view"))).toBe("list");

    // Reload preserves list view from the URL.
    await page.reload();
    await expect(listButton).toHaveAttribute("aria-pressed", "true");

    // A fresh entry URL without a view param restores the saved list preference.
    await page.goto("/projects");
    await expect(page).toHaveURL(/\/projects\?view=list$/);
    await expect(listButton).toHaveAttribute("aria-pressed", "true");

    // Switching back to grid removes the param and saves the preference.
    await gridButton.click();
    await expect(page).toHaveURL(/\/projects$/);
    expect(await page.evaluate(() => localStorage.getItem("adityadev-projects-view"))).toBe("grid");
    await page.goto("/projects");
    await expect(page.getByRole("button", { name: "Grid view" })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
    await expect(page).toHaveURL(/\/projects$/);
  });

  test("mobile filter sheet applies filters and stays overflow-free", async ({ page }) => {
    const errors = await collectPageErrors(page);
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/projects");
    await expectNoOverflow(page);

    await page.getByRole("button", { name: "Filters" }).click();
    const sheet = page.getByRole("dialog", { name: "Filter projects" });
    await expect(sheet).toBeVisible();
    await expect(sheet).toHaveClass(/dialog-content/);
    await sheet.getByLabel("Category").selectOption("backend");
    await sheet.getByLabel("Sort").selectOption("az");
    await sheet.getByRole("button", { name: "Apply filters" }).click();

    await expect(sheet).toBeHidden();
    await expect(page).toHaveURL(/category=backend/);
    await expect(page).toHaveURL(/sort=az/);
    await expect(page.getByText("Showing 1–1 of 1 case study")).toBeVisible();
    await expect(page.getByRole("link", { name: "SentinelX", exact: true })).toBeVisible();
    await expectNoOverflow(page);

    // Sheet clear-all resets the query.
    await page.getByRole("button", { name: "Filters" }).click();
    await page
      .getByRole("dialog", { name: "Filter projects" })
      .getByRole("button", { name: "Clear all filters" })
      .click();
    await expect(page).toHaveURL(/\/projects$/);
    await expect(page.getByText("Showing 1–6 of 6 case studies")).toBeVisible();
    await expectNoOverflow(page);
    expect(errors).toEqual([]);
  });

  test("responsive matrix keeps both views overflow-free in light and dark themes", async ({
    page,
  }) => {
    await page.goto("/projects?view=list");
    for (const width of [360, 390, 768, 1024, 1440, 1920]) {
      await page.setViewportSize({ width, height: 900 });
      await expectNoOverflow(page);
    }
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.getByRole("button", { name: "Switch to light theme" }).click();
    await page.goto("/projects");
    for (const width of [360, 768, 1440, 1920]) {
      await page.setViewportSize({ width, height: 900 });
      await expectNoOverflow(page);
    }
  });
});

test.describe("project detail — the case study", () => {
  test("renders all populated sections, notices, JSON-LD, metadata, and honest missing links", async ({
    page,
    request,
  }) => {
    const errors = await collectPageErrors(page);
    const response = await page.goto("/projects/ecomax-ecare-crm");
    expect(response?.status()).toBe(200);
    await expect(page).toHaveTitle("Ecomax E-Care CRM — Sample Case Study · ADITYA.DEV");

    const robots = await page.locator('meta[name="robots"]').getAttribute("content");
    expect(robots).toContain("noindex");
    const ogImage = await page.locator('meta[property="og:image"]').getAttribute("content");
    expect(ogImage).toContain("/api/og/project/ecomax-ecare-crm");
    const canonical = await page.locator('link[rel="canonical"]').getAttribute("href");
    expect(canonical).toContain("/projects/ecomax-ecare-crm");

    const h1 = page.getByRole("heading", { level: 1 });
    await expect(h1).toHaveCount(1);
    await expect(h1).toHaveText("Ecomax E-Care CRM");

    await expect(page.getByRole("navigation", { name: "Breadcrumb" })).toContainText(
      "Ecomax E-Care CRM",
    );
    await expect(page.getByText("Sample case study", { exact: true }).first()).toBeVisible();
    await expect(page.getByText("Sanitized for public view")).toBeVisible();
    await expect(page.getByText(/Sanitized sample case study/)).toBeVisible();
    await expect(page.getByText("In progress").first()).toBeVisible();
    await expect(page.getByRole("heading", { name: "What this build is about." })).toBeVisible();
    await expect(
      page.getByRole("heading", { name: "The problem and the approach." }),
    ).toBeVisible();
    await expect(page.getByRole("heading", { name: "How it's put together." })).toBeVisible();
    await expect(
      page.getByRole("heading", { name: "What the product actually does." }),
    ).toBeVisible();
    await expect(page.getByRole("heading", { name: "Where it got interesting." })).toBeVisible();
    await expect(page.getByRole("heading", { name: "A closer look." })).toBeVisible();
    await expect(page.getByRole("heading", { name: "Fact sheet" })).toBeVisible();
    await expect(page.getByRole("heading", { name: "Technologies" })).toBeVisible();

    // Unconfigured links are omitted, never dead anchors.
    await expect(page.locator('a[href="#"]')).toHaveCount(0);
    await expect(page.locator('a[href*="github.com"]')).toHaveCount(0);
    await expect(page.locator('a[href^="mailto:"]')).toHaveCount(0);
    await expect(
      page.getByText("No public links are configured for this case study yet."),
    ).toBeVisible();
    await expect(page.getByText("Private work — no public repository link").first()).toBeVisible();

    // Related and next-project navigation.
    await expect(page.getByRole("heading", { name: "More from the same bench." })).toBeVisible();
    await expect(page.getByText("Next case study")).toBeVisible();

    // Valid JSON-LD.
    const jsonLd = await page.locator('script[type="application/ld+json"]').first().textContent();
    expect(jsonLd).toBeTruthy();
    const parsed = JSON.parse(jsonLd ?? "{}") as Record<string, unknown>;
    expect(parsed["@type"]).toBe("CreativeWork");
    expect(parsed.name).toBe("Ecomax E-Care CRM");
    expect(parsed.url).toContain("/projects/ecomax-ecare-crm");
    expect(parsed.sameAs).toBeUndefined();

    // Generated OG route returns a PNG.
    const og = await request.get("/api/og/project/ecomax-ecare-crm");
    expect(og.status()).toBe(200);
    expect(og.headers()["content-type"]).toContain("image/png");
    expect((await og.body()).byteLength).toBeGreaterThan(1000);

    await expectNoOverflow(page);
    expect(errors).toEqual([]);
  });

  test("gallery lightbox opens from keyboard, labels placeholder art, and restores focus on Escape", async ({
    page,
  }) => {
    await page.goto("/projects/ecomax-ecare-crm");
    const trigger = page.getByRole("button", { name: /Open image 1 of 1/ });
    await trigger.focus();
    await page.keyboard.press("Enter");

    const lightbox = page.getByRole("dialog", { name: /image gallery lightbox/ });
    await expect(lightbox).toBeVisible();
    await expect(lightbox.getByText("Placeholder mockup", { exact: true })).toBeVisible();
    await expect(lightbox.locator("img")).toHaveAttribute("alt", /Placeholder mockup/);
    await expect(lightbox).toContainText("sample gallery slot pending real screenshots");

    await page.keyboard.press("Escape");
    await expect(lightbox).toBeHidden();
    await expect(trigger).toBeFocused();
  });

  test("unknown project slug renders the not-found page with noindex", async ({ page }) => {
    // With Cache Components, request-time notFound() runs after the shell has
    // streamed, so the first response may be 200 with a noindex meta and the
    // client-side not-found boundary; prerendered misses return a literal 404.
    const response = await page.goto("/projects/no-such-case-study");
    expect([200, 404]).toContain(response?.status());
    await expect(page.getByRole("heading", { level: 1 })).toContainText(
      "This page isn't in the workspace.",
    );
    await expect(page.locator('meta[name="robots"]').first()).toHaveAttribute("content", /noindex/);
    await expect(page.getByText("404 · Route not found")).toBeVisible();
  });

  test("project detail has no horizontal overflow on mobile and in light theme", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 360, height: 800 });
    await page.goto("/projects/ecomax-ecare-crm");
    await expectNoOverflow(page);
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.getByRole("button", { name: "Switch to light theme" }).click();
    for (const width of [390, 768, 1440]) {
      await page.setViewportSize({ width, height: 900 });
      await expectNoOverflow(page);
    }
  });
});

test.describe("projects without JavaScript", () => {
  test.use({ javaScriptEnabled: false });

  test("server-rendered explorer, GET form, and case study work without JS", async ({ page }) => {
    await page.goto("/projects?category=backend");
    await expect(page.getByRole("heading", { level: 1 })).toContainText(
      "Every case study, on the bench.",
    );
    await expect(page.getByText("Showing 1–1 of 1 case study")).toBeVisible();
    await expect(page.getByRole("link", { name: "SentinelX", exact: true })).toBeVisible();
    await expect(page.getByRole("link", { name: "Ecomax E-Care CRM" })).toHaveCount(0);

    // Reset the category first: without JS the search submits the whole GET
    // form, including the currently-selected category.
    await page.goto("/projects");
    const search = page.getByLabel("Search projects");
    await search.fill("ecomax");
    await search.press("Enter");
    await expect(page).toHaveURL(/q=ecomax/);
    await expect(page.getByRole("link", { name: "Ecomax E-Care CRM" })).toBeVisible();

    await page.goto("/projects/ecomax-ecare-crm");
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Ecomax E-Care CRM");
    await expect(page.getByText("Sample case study", { exact: true }).first()).toBeVisible();
    await expect(page.getByRole("heading", { name: "What this build is about." })).toBeVisible();
    await expect(page.getByRole("button", { name: /Open image 1 of 1/ })).toBeVisible();
  });
});
