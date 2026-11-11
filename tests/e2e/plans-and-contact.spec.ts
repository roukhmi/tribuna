import { expect, test } from "@playwright/test";

test.describe("plans", () => {
  test("shows the four durations side by side, 12 months selected by default", async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 900 });
    await page.goto("/plans");
    const cards = page.getByRole("main").getByRole("article");
    await expect(cards).toHaveCount(4);
    const tops = await cards.evaluateAll((nodes) => nodes.map((node) => Math.round(node.getBoundingClientRect().top)));
    // One horizontal row (the selected card is lifted by a few pixels).
    expect(Math.max(...tops) - Math.min(...tops)).toBeLessThan(12);

    await expect(page.getByRole("radio", { name: "12 months" })).toBeChecked();
    await expect(page.getByRole("article", { name: "12 months" })).toHaveAttribute("aria-current", "true");
    await expect(page.getByRole("article", { name: "12 months" })).toContainText("Best value");
  });

  test("shows the real prices, the monthly price and the honest saving", async ({ page }) => {
    await page.goto("/plans");
    const prices = { "1 month": "€9.99", "3 months": "€19.99", "6 months": "€34.99", "12 months": "€49.99" };
    for (const [name, price] of Object.entries(prices)) {
      await expect(page.getByRole("article", { name })).toContainText(price);
    }
    await expect(page.getByRole("article", { name: "1 month" })).toContainText("€9.99 per month");
    await expect(page.getByRole("article", { name: "12 months" })).toContainText("about €4.17 per month");
    await expect(page.getByRole("article", { name: "12 months" })).toContainText("58% less than paying monthly");
  });

  test("choosing a duration button lights up its card", async ({ page }) => {
    await page.goto("/plans");
    await page.getByText("3 months", { exact: true }).first().click();
    await expect(page.getByRole("radio", { name: "3 months" })).toBeChecked();
    await expect(page.getByRole("article", { name: "3 months" })).toHaveAttribute("aria-current", "true");
    await expect(page.getByRole("article", { name: "12 months" })).not.toHaveAttribute("aria-current", "true");
    await expect(page).toHaveURL(/duration=3$/);

    // Keyboard: arrow keys move through the durations.
    await page.getByRole("radio", { name: "3 months" }).focus();
    await page.keyboard.press("ArrowRight");
    await expect(page.getByRole("article", { name: "6 months" })).toHaveAttribute("aria-current", "true");
  });

  test("clicking a card selects it too", async ({ page }) => {
    await page.goto("/plans");
    await page.getByRole("article", { name: "1 month" }).getByRole("heading").click();
    await expect(page.getByRole("radio", { name: "1 month" })).toBeChecked();
    await expect(page.getByRole("article", { name: "1 month" })).toHaveAttribute("aria-current", "true");
  });

  test("the home page offers the same choice", async ({ page }) => {
    await page.goto("/");
    const plans = page.getByRole("region", { name: "Choose your duration" });
    await expect(plans.getByRole("article")).toHaveCount(4);
    await plans.getByText("6 months", { exact: true }).first().click();
    await expect(plans.getByRole("article", { name: "6 months" })).toHaveAttribute("aria-current", "true");
  });

  test("ordering asks visitors to sign in first, then brings them to checkout", async ({ page }) => {
    await page.goto("/plans");
    await page.getByRole("article", { name: "6 months" }).getByRole("link", { name: "Choose 6 months" }).click();
    await expect(page).toHaveURL(/\/sign-in\?next=%2Fcheckout%3Fduration%3D6$/);
    await expect(page.getByText("Sign in to continue.")).toBeVisible();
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

  test("a question about an order arrives with the order already filled in", async ({ page }) => {
    await page.goto("/contact?order=ord-7kq2-m9xa");
    await expect(page.getByLabel("Your message is about")).toHaveValue("ORDER");
    await expect(page.getByLabel(/Order reference/)).toHaveValue("ORD-7KQ2-M9XA");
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
    const reference = (await page.getByRole("status").locator("strong").first().textContent())?.trim() ?? "";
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
