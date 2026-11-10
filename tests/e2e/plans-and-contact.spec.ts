import { expect, test } from "@playwright/test";

test.describe("plans", () => {
  test("the selected duration shows the total and the monthly equivalent", async ({ page }) => {
    await page.goto("/plans");
    const durations = page.getByRole("navigation", { name: "Subscription duration" });
    await expect(durations.getByRole("link", { name: "1 month" })).toHaveAttribute("aria-current", "true");

    const essential = page.getByRole("article", { name: "Essential" });
    // (?!\d): the card's text runs straight into the next line, so there is no word boundary.
    await expect(essential).toContainText(/MAD\s99(?!\d)/);

    await durations.getByRole("link", { name: "12 months" }).click();
    await expect(page).toHaveURL(/duration=12/);
    await expect(durations.getByRole("link", { name: "12 months" })).toHaveAttribute("aria-current", "true");
    await expect(essential).toContainText(/MAD\s899(?!\d)/);
    await expect(essential).toContainText(/about MAD\s74\.92 per month/);
  });

  test("example plans are clearly labelled as examples", async ({ page }) => {
    await page.goto("/plans");
    await expect(page.getByRole("note").filter({ hasText: "examples for this preview" })).toBeVisible();
    for (const name of ["Essential", "Plus", "Premium"]) {
      await expect(page.getByRole("article", { name }).getByText("Example", { exact: true })).toBeVisible();
    }
  });

  test("the comparison lists devices and features for every plan", async ({ page }) => {
    await page.goto("/plans");
    const table = page.getByRole("table", { name: "Compare the plans" });
    await expect(table.getByRole("columnheader")).toHaveText(["Feature", "Essential", "Plus", "Premium"]);
    await expect(table.getByRole("row", { name: /Devices at the same time/ })).toContainText("124");
  });

  test("ordering a plan opens the contact form already filled in", async ({ page }) => {
    await page.goto("/plans?duration=12");
    await page.getByRole("article", { name: "Plus" }).getByRole("link", { name: "Order this plan" }).click();
    await expect(page).toHaveURL(/\/contact\?plan=plus&duration=12$/);
    await expect(page.getByLabel("Your message is about")).toHaveValue("ORDER");
    await expect(page.getByLabel("Your message", { exact: true })).toHaveValue(/order the Plus plan for 12 months/);
  });
});

test.describe("contact form", () => {
  test("explains invalid fields in the page language and focuses the first one", async ({ page }) => {
    await page.goto("/fr/contact");
    await page.getByRole("button", { name: "Envoyer le message" }).click();
    await expect(page.getByText("Veuillez indiquer votre nom.")).toBeVisible();
    await expect(page.getByText("Veuillez écrire un message d’au moins 10 caractères.")).toBeVisible();
    await expect(page.getByLabel("Nom complet")).toBeFocused();
  });

  test("returns a request reference and sends a confirmation email", async ({ page, request }) => {
    const email = `e2e-${Date.now()}@example.test`;
    await page.goto("/contact");
    await page.getByLabel("Full name").fill("Fatima Zahra");
    await page.getByLabel("Email address").fill(email);
    await page.getByLabel("Your message is about").selectOption("PAYMENT");
    await page.getByLabel("Your message", { exact: true }).fill("I sent a bank transfer this morning for my order.");
    await page.getByRole("button", { name: "Send message" }).click();

    await expect(page.getByRole("heading", { name: "Message sent" })).toBeFocused();
    const reference = (await page.getByRole("status").locator("strong").textContent())?.trim() ?? "";
    expect(reference).toMatch(/^TKT-[0-9A-Z]{4}-[0-9A-Z]{4}$/);

    // The confirmation reaches the customer's inbox (Mailpit catches it in tests).
    await expect
      .poll(
        async () => {
          const response = await request.get(
            `http://localhost:8025/api/v1/search?query=${encodeURIComponent(`to:${email}`)}`,
          );
          const body = (await response.json()) as { messages?: Array<{ Subject: string }> };
          return body.messages?.[0]?.Subject ?? "";
        },
        { timeout: 10_000 },
      )
      .toContain(reference);
  });
});
