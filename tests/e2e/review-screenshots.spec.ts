import { test } from "@playwright/test";
import { ADMIN_PATH, authStatePath } from "./helpers";

/**
 * Screenshots for human review (not assertions). Run with:
 *   REVIEW_SCREENSHOTS=1 npx playwright test review-screenshots
 * Output: test-results/review/*.png
 */
const VIEWPORTS = {
  mobile: { width: 390, height: 844 },
  desktop: { width: 1280, height: 800 },
} as const;

test.describe("review screenshots", () => {
  test.skip(!process.env.REVIEW_SCREENSHOTS, "set REVIEW_SCREENSHOTS=1 to capture");

  for (const locale of ["en", "fr", "ar"] as const) {
    for (const [device, viewport] of Object.entries(VIEWPORTS)) {
      test(`home — ${locale} — ${device}`, async ({ browser }) => {
        const context = await browser.newContext({ viewport, locale: locale === "en" ? "en-GB" : locale });
        const page = await context.newPage();
        await page.goto(locale === "en" ? "/" : `/${locale}`);
        await page.screenshot({ path: `test-results/review/home-${locale}-${device}.png`, fullPage: true });
        await context.close();
      });
    }
  }

  test("404 — arabic — mobile", async ({ browser }) => {
    const context = await browser.newContext({ viewport: VIEWPORTS.mobile });
    const page = await context.newPage();
    await page.goto("/ar/missing");
    await page.screenshot({ path: "test-results/review/404-ar-mobile.png", fullPage: true });
    await context.close();
  });

  test("secret admin path — customer sees the normal 404", async ({ browser }) => {
    const context = await browser.newContext({ viewport: VIEWPORTS.desktop, storageState: authStatePath("customer") });
    const page = await context.newPage();
    await page.goto(`/${ADMIN_PATH}`);
    await page.screenshot({ path: "test-results/review/admin-path-as-customer.png", fullPage: true });
    await context.close();
  });

  test("secret admin path — administrator sees the console", async ({ browser }) => {
    const context = await browser.newContext({ viewport: VIEWPORTS.desktop, storageState: authStatePath("admin") });
    const page = await context.newPage();
    await page.goto(`/${ADMIN_PATH}`);
    await page.screenshot({ path: "test-results/review/admin-path-as-admin.png", fullPage: true });
    await context.close();
  });
});
