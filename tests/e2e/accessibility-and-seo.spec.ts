import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import { authStatePath } from "./helpers";
import { localized, PUBLIC_PAGES } from "./public-pages";

/**
 * Automated WCAG 2.1 AA checks (axe) on every public page, in light and dark mode,
 * in English and in Spanish. Animations are reduced so colours are measured at rest.
 */
test.describe("accessibility", () => {
  // A full axe scan of a long page can take a while on a busy machine.
  test.setTimeout(60_000);

  for (const colorScheme of ["light", "dark"] as const) {
    for (const prefix of ["", "/es"]) {
      for (const path of PUBLIC_PAGES) {
        const url = localized(prefix, path);
        test(`${url} has no WCAG A/AA violations (${colorScheme})`, async ({ browser }) => {
          const context = await browser.newContext({ colorScheme, reducedMotion: "reduce" });
          const page = await context.newPage();
          await page.goto(url);
          const results = await new AxeBuilder({ page })
            .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
            .analyze();
          expect(
            results.violations.map(
              (violation) => `${violation.id} (${violation.nodes.length}): ${violation.nodes[0]?.target}`,
            ),
          ).toEqual([]);
          await context.close();
        });
      }
    }
  }
});

async function axeViolations(page: import("@playwright/test").Page) {
  const results = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"]).analyze();
  return results.violations.map(
    (violation) => `${violation.id} (${violation.nodes.length}): ${violation.nodes[0]?.target}`,
  );
}

test.describe("accessibility of sign-in and the customer area", () => {
  test.setTimeout(90_000);

  for (const colorScheme of ["light", "dark"] as const) {
    test(`sign-in pages have no WCAG A/AA violations (${colorScheme})`, async ({ browser }) => {
      const context = await browser.newContext({ colorScheme, reducedMotion: "reduce" });
      const page = await context.newPage();
      for (const path of ["/sign-in", "/es/sign-up", "/forgot-password", "/reset-password"]) {
        await page.goto(path);
        expect(await axeViolations(page), path).toEqual([]);
      }
      await context.close();
    });

    test(`account, checkout and order pages have no WCAG A/AA violations (${colorScheme})`, async ({ browser }) => {
      const context = await browser.newContext({
        colorScheme,
        reducedMotion: "reduce",
        storageState: authStatePath("customer"),
      });
      const page = await context.newPage();
      for (const path of ["/account", "/account/orders", "/fr/checkout?duration=12"]) {
        await page.goto(path);
        expect(await axeViolations(page), path).toEqual([]);
      }
      // An order awaiting payment: the richest page (bank details, forms, tracker). Cancelled afterwards.
      await page.getByRole("button", { name: "Passer ma commande" }).click();
      await page.waitForURL(/\/account\/orders\/ORD-/);
      expect(await axeViolations(page), "order page").toEqual([]);
      await page.getByText("Annuler cette commande").click();
      await page.getByRole("button", { name: "Oui, annuler la commande" }).click();
      await page.waitForURL(/cancelled=1/);
      expect(await axeViolations(page), "cancelled order page").toEqual([]);
      await context.close();
    });
  }
});

test.describe("search engines", () => {
  test("the sitemap lists every public page in all three languages", async ({ request }) => {
    const xml = await (await request.get("/sitemap.xml")).text();
    const urls = [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((match) => new URL(match[1]!).pathname);
    expect(urls).toHaveLength(PUBLIC_PAGES.length * 3);
    for (const prefix of ["", "/fr", "/es"]) {
      for (const path of PUBLIC_PAGES) expect(urls).toContain(localized(prefix, path));
    }
  });

  test("pages share an Open Graph image that exists", async ({ page, request }) => {
    await page.goto("/plans");
    const image = await page.locator('meta[property="og:image"]').first().getAttribute("content");
    expect(image).toBeTruthy();
    const response = await request.get(image!);
    expect(response.status()).toBe(200);
    expect(response.headers()["content-type"]).toBe("image/png");
  });

  test("the homepage describes the organisation with structured data", async ({ page }) => {
    await page.goto("/");
    const json = await page.locator('script[type="application/ld+json"]').textContent();
    expect(JSON.parse(json!)["@graph"].map((node: { "@type": string }) => node["@type"])).toEqual([
      "Organization",
      "WebSite",
    ]);
  });
});
