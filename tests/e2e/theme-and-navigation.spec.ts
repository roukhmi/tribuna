import { expect, test } from "@playwright/test";

test.describe("display (light / dark / automatic)", () => {
  test("a choice applies instantly and is remembered without a flash", async ({ page, context }) => {
    await page.goto("/");
    await page.getByRole("button", { name: /^Display:/ }).click();
    await page.getByRole("menuitemradio", { name: "Dark" }).click();
    await expect(page.locator("html")).toHaveClass(/\bdark\b/);
    expect((await context.cookies()).find((cookie) => cookie.name === "theme")?.value).toBe("dark");

    // The server renders the class from the cookie: correct colours on first paint.
    const response = await page.request.get("/");
    expect(await response.text()).toMatch(/<html[^>]*class="[^"]*\bdark\b/);
    await page.reload();
    await expect(page.locator("html")).toHaveClass(/\bdark\b/);
  });

  test("automatic mode follows the operating system", async ({ browser }) => {
    for (const colorScheme of ["light", "dark"] as const) {
      const context = await browser.newContext({ colorScheme });
      const page = await context.newPage();
      await page.goto("/");
      // Perceived lightness, 0–100. The built CSS may express colours as lab(), oklch() or rgb().
      const lightness = await page.evaluate(() => {
        const color = getComputedStyle(document.body).backgroundColor;
        const [a = 0, b = 0, c = 0] = (color.match(/-?[\d.]+/g) ?? []).map(Number);
        if (color.startsWith("lab(")) return a;
        if (color.startsWith("oklch(") || color.startsWith("oklab(")) return color.includes("%") ? a : a * 100;
        return ((a + b + c) / 3 / 255) * 100;
      });
      if (colorScheme === "dark") expect(lightness).toBeLessThan(20);
      else expect(lightness).toBeGreaterThan(90);
      await context.close();
    }
  });
});

test.describe("mobile menu", () => {
  test.use({ viewport: { width: 390, height: 844 } });

  test("opens, navigates and closes", async ({ page }) => {
    await page.goto("/");
    await page.getByRole("button", { name: "Open menu" }).click();
    const menu = page.getByRole("dialog");
    await expect(menu).toBeVisible();
    await menu.getByRole("link", { name: "FAQ" }).click();
    await expect(page).toHaveURL(/\/faq$/);
    await expect(menu).toBeHidden();
  });

  test("offers the language and display choices in large buttons", async ({ page }) => {
    await page.goto("/");
    await page.getByRole("button", { name: "Open menu" }).click();
    const menu = page.getByRole("dialog");
    await menu.getByRole("button", { name: "Dark" }).click();
    await expect(page.locator("html")).toHaveClass(/\bdark\b/);
    await expect(menu.getByRole("button", { name: "Dark" })).toHaveAttribute("aria-pressed", "true");
    await menu.getByRole("link", { name: "Français" }).click();
    await expect(page).toHaveURL(/\/fr$/);
  });

  test("is translated, and keeps the account link one tap away", async ({ page }) => {
    await page.goto("/es");
    await expect(page.getByRole("banner").getByRole("link", { name: "Iniciar sesión" })).toBeVisible();
    await page.getByRole("button", { name: "Abrir el menú" }).click();
    await expect(page.getByRole("dialog").getByRole("link", { name: "Planes", exact: true })).toBeVisible();
  });
});
