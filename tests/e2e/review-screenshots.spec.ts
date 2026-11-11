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
  { name: "home-en-desktop-dark", path: "/", device: "desktop", scheme: "dark" },
  { name: "home-en-desktop-light", path: "/", device: "desktop", scheme: "light" },
  { name: "home-fr-mobile-dark", path: "/fr", device: "mobile", scheme: "dark" },
  { name: "home-es-mobile-light", path: "/es", device: "mobile", scheme: "light" },
  { name: "plans-en-desktop-dark", path: "/plans", device: "desktop", scheme: "dark" },
  { name: "plans-en-desktop-light-3-months", path: "/plans?duration=3", device: "desktop", scheme: "light" },
  { name: "plans-es-mobile-dark", path: "/es/plans", device: "mobile", scheme: "dark" },
  { name: "about-fr-desktop-dark", path: "/fr/about", device: "desktop", scheme: "dark" },
  { name: "faq-es-desktop-light", path: "/es/faq", device: "desktop", scheme: "light" },
  { name: "contact-en-mobile-light", path: "/contact", device: "mobile", scheme: "light" },
  { name: "sign-in-en-desktop-dark", path: "/sign-in", device: "desktop", scheme: "dark" },
  { name: "sign-up-fr-mobile-light", path: "/fr/sign-up", device: "mobile", scheme: "light" },
  { name: "menu-es-mobile-dark", path: "/es", device: "mobile", scheme: "dark", action: openMenu("Abrir el menú") },
  { name: "404-fr-mobile-light", path: "/fr/missing", device: "mobile", scheme: "light" },
];

/** Pages of the demo customer (orders in every status). */
const DEMO_SHOTS: Array<Omit<Shot, "action">> = [
  { name: "account-en-desktop-dark", path: "/account", device: "desktop", scheme: "dark" },
  { name: "orders-en-desktop-dark", path: "/account/orders", device: "desktop", scheme: "dark" },
  { name: "orders-fr-mobile-light", path: "/fr/account/orders", device: "mobile", scheme: "light" },
  { name: "checkout-es-desktop-light", path: "/es/checkout?duration=12", device: "desktop", scheme: "light" },
];

const ORDER_STATUSES = ["Awaiting payment", "Payment under review", "Activation in progress", "Active", "Cancelled"];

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

  for (const shot of DEMO_SHOTS) {
    test(shot.name, async ({ browser }) => {
      const context = await browser.newContext({
        viewport: VIEWPORTS[shot.device],
        colorScheme: shot.scheme,
        reducedMotion: "reduce",
        storageState: authStatePath("demo"),
      });
      const page = await context.newPage();
      await page.goto(shot.path);
      await page.screenshot({ path: `test-results/review/${shot.name}.png`, fullPage: true });
      await context.close();
    });
  }

  for (const [index, status] of ORDER_STATUSES.entries()) {
    test(`order page: ${status}`, async ({ browser }) => {
      const device = index % 2 ? "mobile" : "desktop";
      const context = await browser.newContext({
        viewport: VIEWPORTS[device],
        colorScheme: index % 2 ? "light" : "dark",
        reducedMotion: "reduce",
        storageState: authStatePath("demo"),
      });
      const page = await context.newPage();
      await page.goto("/account/orders");
      await page.getByRole("link").filter({ hasText: status }).first().click();
      await page.waitForURL(/\/account\/orders\/ORD-/);
      const slug = status.toLowerCase().replaceAll(" ", "-");
      await page.screenshot({ path: `test-results/review/order-${slug}-${device}.png`, fullPage: true });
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
