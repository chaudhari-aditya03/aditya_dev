import { expect, test, type Page } from "@playwright/test";

let ipCounter = 10;

async function isolateIp(page: Page) {
  ipCounter += 1;
  await page.setExtraHTTPHeaders({ "x-real-ip": `203.0.113.${ipCounter}` });
}

/** Visible form error summary (excludes Next's hidden route announcer). */
function formAlert(page: Page) {
  return page.locator('div[role="alert"]:visible').first();
}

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

/** Forms carry a 3s minimum-fill time trap; wait it out before valid submits. */
async function satisfyTimeTrap(page: Page) {
  await page.waitForTimeout(3_200);
}

test.describe("contact page and form", () => {
  test("shows honest channel state (no dead links) when nothing is configured", async ({
    page,
  }) => {
    await isolateIp(page);
    await page.goto("/contact");
    await expect(page.getByRole("heading", { level: 1 })).toContainText("across the desk");
    await expect(page.locator('a[href="#"]')).toHaveCount(0);
    await expect(page.locator('a[href^="mailto:"]')).toHaveCount(0);
    await expect(page.getByText(/No direct email or social channels are configured/)).toBeVisible();
    await expect(page.getByLabel("Your name", { exact: true })).toBeVisible();
    await expectNoOverflow(page);
  });

  test("validation errors surface in an alert summary and inputs are preserved", async ({
    page,
  }) => {
    const errors = await collectPageErrors(page);
    await isolateIp(page);
    await page.goto("/contact");

    await page.getByRole("button", { name: "Send message" }).click();
    await expect(formAlert(page)).toContainText("Name:");

    await page.getByLabel("Your name", { exact: true }).fill("Ada Lovelace");
    await page.getByLabel("Email address", { exact: true }).fill("not-an-email");
    await page.getByLabel("Subject").fill("A perfectly good subject");
    await page
      .getByLabel("Message", { exact: true })
      .fill("This message is definitely long enough to pass.");
    await page.getByRole("button", { name: "Send message" }).click();

    await expect(formAlert(page)).toContainText("email");
    await expect(page.getByLabel("Email address", { exact: true })).toHaveValue("not-an-email");
    await expect(page.getByLabel("Your name", { exact: true })).toHaveValue("Ada Lovelace");
    expect(errors).toEqual([]);
  });

  test("a valid message returns a delivery reference and clears the form", async ({ page }) => {
    const errors = await collectPageErrors(page);
    await isolateIp(page);
    await page.goto("/contact");
    await satisfyTimeTrap(page);

    await page.getByLabel("Your name", { exact: true }).fill("Ada Lovelace");
    await page.getByLabel("Email address", { exact: true }).fill("ada@example.com");
    await page.getByLabel("Subject").fill("Hello from the E2E suite");
    await page
      .getByLabel("Message", { exact: true })
      .fill("This is a real enough message sent by the automated browser test for forms.");
    await page.getByLabel(/happy for Aditya to use this email/).check();
    await page.getByRole("button", { name: "Send message" }).click();

    await expect(page.getByText("Message received")).toBeVisible();
    await expect(page.getByText(/MSG-[A-Z0-9]{6}/)).toBeVisible();
    expect(errors).toEqual([]);
  });

  test("honeypot submissions are silently accepted by the API", async ({ request }) => {
    const response = await request.post("/api/contact", {
      headers: {
        origin: "http://localhost:3000",
        "x-real-ip": "203.0.113.200",
      },
      data: {
        name: "Spam Bot",
        email: "bot@example.com",
        subject: "Buy things",
        message: "This spam message is long enough to pass validation otherwise.",
        website: "https://spam.example",
        formStartedAt: String(Date.now() - 60_000),
      },
    });
    expect(response.status()).toBe(202);
    const payload = (await response.json()) as { ok: boolean; data: { reference: string | null } };
    expect(payload.ok).toBe(true);
    expect(payload.data.reference).toBeNull();
  });
});

test.describe("collaborate page and form", () => {
  test("lists sample opportunities and honours the progress filter", async ({ page }) => {
    await isolateIp(page);
    await page.goto("/collaborate");
    await expect(page.getByRole("heading", { level: 1 })).toContainText("something useful");
    await expect(page.getByText("Sample", { exact: true }).first()).toBeVisible();
    await expect(
      page.getByRole("heading", { name: "Student Project Collaboration" }),
    ).toBeVisible();

    await page.getByRole("link", { name: "Completed" }).click();
    await expect(page).toHaveURL(/progress=completed/);
    await expect(page.getByText(/No opportunities are in this state right now/)).toBeVisible();

    await page.getByRole("link", { name: "All opportunities" }).click();
    await expect(
      page.getByRole("heading", { name: "Student Project Collaboration" }),
    ).toBeVisible();
    await expectNoOverflow(page);
  });

  test("opportunity CTA preselects the collaboration type in the form", async ({ page }) => {
    await isolateIp(page);
    await page.goto("/collaborate?type=hackathon#collaboration-form");
    await expect(page.getByLabel("Collaboration type")).toHaveValue("hackathon");
    await expect(
      page.getByRole("heading", { name: /Tell me what you are building/ }),
    ).toBeVisible();
  });

  test("a valid request returns a reference; short descriptions are rejected inline", async ({
    page,
  }) => {
    const errors = await collectPageErrors(page);
    await isolateIp(page);
    await page.goto("/collaborate#collaboration-form");
    await satisfyTimeTrap(page);

    await page.getByLabel("Your name", { exact: true }).fill("Grace Hopper");
    await page.getByLabel("Email address", { exact: true }).fill("grace@example.com");
    await page.getByLabel("Your role").fill("Compiler pioneer");
    await page.getByLabel("Collaboration type").selectOption("open-source");
    await page.getByLabel("Project description").fill("Short.");
    await page.getByLabel(/happy for Aditya to use this email/).check();
    await page.getByRole("button", { name: "Send collaboration request" }).click();
    await expect(formAlert(page)).toContainText("Project description:");
    await expect(page.getByLabel("Project description")).toHaveValue("Short.");

    await page
      .getByLabel("Project description")
      .fill("An open-source documentation collaboration: shared notes, examples, and reviews.");
    await page.getByRole("button", { name: "Add a link" }).click();
    await page
      .getByLabel(/Remove link 1/)
      .locator("..")
      .locator("input")
      .fill("https://example.com/project");
    await page.getByRole("button", { name: "Send collaboration request" }).click();

    await expect(page.getByText("Request received")).toBeVisible();
    await expect(page.getByText(/REQ-[A-Z0-9]{6}/)).toBeVisible();
    await expectNoOverflow(page);
    expect(errors).toEqual([]);
  });

  test("mobile forms stay overflow-free", async ({ page }) => {
    await isolateIp(page);
    await page.setViewportSize({ width: 360, height: 800 });
    await page.goto("/collaborate#collaboration-form");
    await expectNoOverflow(page);
    await page.goto("/contact");
    await expectNoOverflow(page);
  });
});
