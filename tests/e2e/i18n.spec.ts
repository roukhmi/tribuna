import { expect, test } from "@playwright/test";

const HEADLINES = {
  en: "Matches and films, one simple subscription.",
  fr: "Matchs et films, un seul abonnement.",
  es: "Partidos y películas, una suscripción sencilla.",
};

test.describe("English, French and Spanish", () => {
  test("serves English at / without a prefix", async ({ page }) => {
    await page.goto("/");
    await expect(page.locator("html")).toHaveAttribute("lang", "en");
    await expect(page.locator("html")).toHaveAttribute("dir", "ltr");
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(HEADLINES.en);
  });

  test("serves French at /fr and Spanish at /es", async ({ page }) => {
    await page.goto("/fr");
    await expect(page.locator("html")).toHaveAttribute("lang", "fr");
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(HEADLINES.fr);

    await page.goto("/es");
    await expect(page.locator("html")).toHaveAttribute("lang", "es");
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(HEADLINES.es);
  });

  test("no longer serves Arabic", async ({ page }) => {
    const response = await page.goto("/ar");
    expect(response?.status()).toBe(404);
  });

  test("follows the browser language on a first visit", async ({ browser }) => {
    const context = await browser.newContext({ locale: "es-ES" });
    const page = await context.newPage();
    await page.goto("/");
    await expect(page).toHaveURL(/\/es$/);
    await context.close();
  });

  test("the language menu keeps the visitor on the same page", async ({ page }) => {
    await page.goto("/plans?duration=6");
    await page.getByRole("button", { name: "Choose language" }).click();
    await page.getByRole("menuitem", { name: "Español" }).click();
    await expect(page).toHaveURL(/\/es\/plans\?duration=6$/);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Planes y precios");
  });

  test("prices are written the way each language writes them", async ({ page }) => {
    await page.goto("/plans?duration=12");
    await expect(page.getByRole("article", { name: "12 months" })).toContainText("€49.99");
    await page.goto("/fr/plans?duration=12");
    await expect(page.getByRole("article", { name: "12 mois" })).toContainText("49,99 €");
  });

  test("unknown pages return a 404 in the visitor's language", async ({ page }) => {
    const response = await page.goto("/fr/page-inexistante");
    expect(response?.status()).toBe(404);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Page introuvable");
    await expect(page.getByRole("main").getByRole("link", { name: "Retour à l’accueil" })).toBeVisible();
  });
});
