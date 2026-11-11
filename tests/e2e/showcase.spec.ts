import { expect, test } from "@playwright/test";

const hero = (page: import("@playwright/test").Page) => page.getByRole("group", { name: "Choose a preview" });

test.describe("animated preview", () => {
  // Explicit: Windows "show animations" off would otherwise make the browser prefer reduced motion.
  test.use({ reducedMotion: "no-preference" });

  test("plays scenes one after the other, and can be paused", async ({ page }) => {
    test.setTimeout(45_000);
    await page.goto("/");
    await expect(page.getByRole("img", { name: "Illustration of a football match under floodlights" })).toBeVisible();
    await expect(hero(page).getByRole("button", { name: "Football" })).toHaveAttribute("aria-pressed", "true");

    // Each scene lasts 7 seconds.
    await expect(hero(page).getByRole("button", { name: "Basketball" })).toHaveAttribute("aria-pressed", "true", {
      timeout: 12_000,
    });

    await page.getByRole("button", { name: "Pause the animation" }).click();
    await expect(page.getByRole("button", { name: "Play the animation" })).toBeVisible();
    await page.waitForTimeout(8_000);
    await expect(hero(page).getByRole("button", { name: "Basketball" })).toHaveAttribute("aria-pressed", "true");
  });

  test("lets visitors pick a scene", async ({ page }) => {
    await page.goto("/");
    await hero(page).getByRole("button", { name: "Tennis" }).click();
    await expect(page.getByRole("img", { name: "Illustration of a tennis rally" })).toBeVisible();
    await hero(page).getByRole("button", { name: "Cinema" }).click();
    await expect(page.getByRole("img", { name: "Illustration of a film scene at sunset" })).toBeVisible();
  });

  test("stays still for people who prefer reduced motion", async ({ browser }) => {
    const context = await browser.newContext({ reducedMotion: "reduce" });
    const page = await context.newPage();
    await page.goto("/");
    await expect(hero(page).getByRole("button", { name: "Football" })).toHaveAttribute("aria-pressed", "true");
    await expect(page.getByRole("button", { name: "Pause the animation" })).toHaveCount(0);
    await page.waitForTimeout(8_000);
    await expect(hero(page).getByRole("button", { name: "Football" })).toHaveAttribute("aria-pressed", "true");
    // Scenes can still be chosen by hand.
    await hero(page).getByRole("button", { name: "Basketball" }).click();
    await expect(page.getByRole("img", { name: "Illustration of a basketball game" })).toBeVisible();
    await context.close();
  });
});
