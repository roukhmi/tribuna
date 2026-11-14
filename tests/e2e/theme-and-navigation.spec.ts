import { expect, test } from "@playwright/test";

test.describe("display", () => {
  test("the site is always dark, whatever the system prefers, with no theme switch", async ({ browser }) => {
    for (const colorScheme of ["light", "dark"] as const) {
      const context = await browser.newContext({ colorScheme });
      const page = await context.newPage();
      const response = await page.goto("/");
      // Rendered dark by the server: no flash of light colours.
      expect(await response!.text()).toMatch(/<html[^>]*class="[^"]*\bdark\b/);
      // Perceived lightness, 0–100. The built CSS may express colours as lab(), oklch() or rgb().
      const lightness = await page.evaluate(() => {
        const color = getComputedStyle(document.body).backgroundColor;
        const [a = 0, b = 0, c = 0] = (color.match(/-?[\d.]+/g) ?? []).map(Number);
        if (color.startsWith("lab(")) return a;
        if (color.startsWith("oklch(") || color.startsWith("oklab(")) return color.includes("%") ? a : a * 100;
        return ((a + b + c) / 3 / 255) * 100;
      });
      expect(lightness, colorScheme).toBeLessThan(10);
      await expect(page.getByRole("button", { name: /^Display/ })).toHaveCount(0);
      await context.close();
    }
  });

  test("the header turns solid once the page scrolls", async ({ page }) => {
    await page.goto("/");
    const header = page.getByRole("banner");
    await expect(header).not.toHaveAttribute("data-solid");
    await page.mouse.wheel(0, 600);
    await expect(header).toHaveAttribute("data-solid", "");
    await page.goto("/faq");
    await expect(header).toHaveAttribute("data-solid", "");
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

  test("offers the language choice in large buttons", async ({ page }) => {
    await page.goto("/");
    await page.getByRole("button", { name: "Open menu" }).click();
    const menu = page.getByRole("dialog");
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
