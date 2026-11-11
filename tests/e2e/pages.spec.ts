import { expect, test } from "@playwright/test";
import { localized, PUBLIC_PAGES } from "./public-pages";

const LOCALES = [
  { prefix: "", lang: "en", dir: "ltr" },
  { prefix: "/fr", lang: "fr", dir: "ltr" },
  { prefix: "/es", lang: "es", dir: "ltr" },
] as const;

test.describe("public pages", () => {
  for (const locale of LOCALES) {
    for (const path of PUBLIC_PAGES) {
      const url = localized(locale.prefix, path);
      test(`${url} renders with one heading, metadata and language alternates`, async ({ page }) => {
        const response = await page.goto(url);
        expect(response?.status()).toBe(200);
        await expect(page.locator("html")).toHaveAttribute("lang", locale.lang);
        await expect(page.locator("html")).toHaveAttribute("dir", locale.dir);
        await expect(page.getByRole("heading", { level: 1 })).toHaveCount(1);
        await expect(page).toHaveTitle(/\S/);
        const description = await page.locator('meta[name="description"]').getAttribute("content");
        expect(description?.trim().length ?? 0).toBeGreaterThan(20);

        const canonical = await page.locator('link[rel="canonical"]').getAttribute("href");
        expect(new URL(canonical!).pathname).toBe(url);
        for (const hreflang of ["en", "fr", "es", "x-default"]) {
          await expect(page.locator(`link[rel="alternate"][hreflang="${hreflang}"]`)).toHaveCount(1);
        }
      });
    }
  }
});

test.describe("phones", () => {
  test.use({ viewport: { width: 320, height: 640 } });

  for (const prefix of ["", "/es"]) {
    for (const path of PUBLIC_PAGES) {
      const url = localized(prefix, path);
      test(`${url} never scrolls sideways at 320px`, async ({ page }) => {
        await page.goto(url);
        const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
        expect(overflow).toBeLessThanOrEqual(0);
      });
    }
  }
});
