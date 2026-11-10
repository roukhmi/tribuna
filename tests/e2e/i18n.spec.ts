import { expect, test } from "@playwright/test";

const HEADLINES = {
  en: "Choose your plan. We take care of the rest.",
  fr: "Choisissez votre offre. Nous nous occupons du reste.",
  ar: "اختر باقتك، ونحن نتكفّل بالباقي.",
};

test.describe("three languages from day one", () => {
  test("serves English at / without a prefix", async ({ page }) => {
    await page.goto("/");
    await expect(page.locator("html")).toHaveAttribute("lang", "en");
    await expect(page.locator("html")).toHaveAttribute("dir", "ltr");
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(HEADLINES.en);
  });

  test("serves French at /fr and Arabic right-to-left at /ar", async ({ page }) => {
    await page.goto("/fr");
    await expect(page.locator("html")).toHaveAttribute("lang", "fr");
    await expect(page.locator("html")).toHaveAttribute("dir", "ltr");
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(HEADLINES.fr);

    await page.goto("/ar");
    await expect(page.locator("html")).toHaveAttribute("lang", "ar");
    await expect(page.locator("html")).toHaveAttribute("dir", "rtl");
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(HEADLINES.ar);
  });

  test("follows the browser language on a first visit", async ({ browser }) => {
    const context = await browser.newContext({ locale: "fr-FR" });
    const page = await context.newPage();
    await page.goto("/");
    await expect(page).toHaveURL(/\/fr$/);
    await context.close();
  });

  test("the language menu keeps the visitor on the same page", async ({ page }) => {
    await page.goto("/plans?duration=12");
    await page.getByRole("button", { name: "Choose language" }).click();
    await page.getByRole("menuitem", { name: "العربية" }).click();
    await expect(page).toHaveURL(/\/ar\/plans\?duration=12$/);
    await expect(page.locator("html")).toHaveAttribute("dir", "rtl");
  });

  test("unknown pages return a 404 in the visitor's language", async ({ page }) => {
    const response = await page.goto("/fr/page-inexistante");
    expect(response?.status()).toBe(404);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Page introuvable");
    await expect(page.getByRole("main").getByRole("link", { name: "Retour à l’accueil" })).toBeVisible();
  });
});
