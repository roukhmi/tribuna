import { test, type Page } from "@playwright/test";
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

type Shot = {
  name: string;
  path: string;
  device: keyof typeof VIEWPORTS;
  scheme: "light" | "dark";
  action?: (page: Page) => Promise<void>;
};

const openMenu = (label: string) => async (page: Page) => {
  await page.getByRole("button", { name: label }).click();
  await page.getByRole("dialog").waitFor();
  await page.waitForTimeout(400);
};

const SHOTS: Shot[] = [
  { name: "home-en-desktop-light", path: "/", device: "desktop", scheme: "light" },
  { name: "home-en-desktop-dark", path: "/", device: "desktop", scheme: "dark" },
  { name: "home-fr-mobile-light", path: "/fr", device: "mobile", scheme: "light" },
  { name: "home-ar-mobile-dark", path: "/ar", device: "mobile", scheme: "dark" },
  { name: "home-ar-desktop-light", path: "/ar", device: "desktop", scheme: "light" },
  { name: "plans-en-desktop-light", path: "/plans?duration=12", device: "desktop", scheme: "light" },
  { name: "plans-en-desktop-dark", path: "/plans", device: "desktop", scheme: "dark" },
  { name: "plans-ar-mobile-light", path: "/ar/plans", device: "mobile", scheme: "light" },
  { name: "plans-fr-mobile-dark", path: "/fr/plans?duration=3", device: "mobile", scheme: "dark" },
  { name: "about-en-desktop-light", path: "/about", device: "desktop", scheme: "light" },
  { name: "about-ar-mobile-light", path: "/ar/about", device: "mobile", scheme: "light" },
  { name: "faq-fr-desktop-light", path: "/fr/faq", device: "desktop", scheme: "light" },
  { name: "faq-ar-mobile-dark", path: "/ar/faq", device: "mobile", scheme: "dark" },
  { name: "contact-en-desktop-light", path: "/contact?plan=plus&duration=12", device: "desktop", scheme: "light" },
  { name: "contact-fr-mobile-light", path: "/fr/contact", device: "mobile", scheme: "light" },
  { name: "legal-terms-fr-desktop-light", path: "/fr/legal/terms", device: "desktop", scheme: "light" },
  { name: "menu-ar-mobile-light", path: "/ar", device: "mobile", scheme: "light", action: openMenu("فتح القائمة") },
  { name: "menu-en-mobile-dark", path: "/", device: "mobile", scheme: "dark", action: openMenu("Open menu") },
  { name: "404-ar-mobile-light", path: "/ar/missing", device: "mobile", scheme: "light" },
];

test.describe("review screenshots", () => {
  test.skip(!process.env.REVIEW_SCREENSHOTS, "set REVIEW_SCREENSHOTS=1 to capture");

  for (const shot of SHOTS) {
    test(shot.name, async ({ browser }) => {
      const context = await browser.newContext({
        viewport: VIEWPORTS[shot.device],
        colorScheme: shot.scheme,
        reducedMotion: "reduce",
        locale: "en-GB",
      });
      const page = await context.newPage();
      await page.goto(shot.path);
      await shot.action?.(page);
      await page.screenshot({ path: `test-results/review/${shot.name}.png`, fullPage: !shot.action });
      await context.close();
    });
  }

  for (const role of ["customer", "admin"] as const) {
    test(`secret admin path as ${role}`, async ({ browser }) => {
      const context = await browser.newContext({ viewport: VIEWPORTS.desktop, storageState: authStatePath(role) });
      const page = await context.newPage();
      await page.goto(`/${ADMIN_PATH}`);
      await page.screenshot({ path: `test-results/review/admin-path-as-${role}.png`, fullPage: true });
      await context.close();
    });
  }
});
