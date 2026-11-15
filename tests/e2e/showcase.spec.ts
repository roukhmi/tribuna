import { expect, test, type Page } from "@playwright/test";

const slides = (page: Page) => page.locator("[aria-roledescription='slide']");

test.describe("home hero: rotating feature", () => {
  // Explicit: Windows "show animations" off would otherwise make the browser prefer reduced motion.
  test.use({ reducedMotion: "no-preference" });

  test("shows the page title, real prices and one slide at a time", async ({ page }) => {
    await page.goto("/");
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Matches and films, one simple subscription.");
    await expect(slides(page)).toHaveCount(4);
    await expect(slides(page).first()).toHaveAttribute("aria-hidden", "false");
    await expect(slides(page).nth(1)).toHaveAttribute("aria-hidden", "true");
    // Lowest monthly equivalent from the database: €49.99 over 12 months.
    await expect(slides(page).first().getByText("From €4.17/month")).toBeVisible();
    await expect(page.getByText("per month · 12 months for €49.99")).toBeVisible();
    // The visible slide's clip plays.
    await expect
      .poll(() =>
        slides(page)
          .first()
          .locator("video")
          .evaluate((video: HTMLVideoElement) => !video.paused),
      )
      .toBe(true);
  });

  test("slides can be chosen and the slideshow paused", async ({ page }) => {
    await page.goto("/");
    await page.getByRole("button", { name: "Slide 2 of 4" }).click();
    await expect(slides(page).nth(1)).toHaveAttribute("aria-hidden", "false");
    await expect(slides(page).first()).toHaveAttribute("aria-hidden", "true");
    await expect(page.getByRole("button", { name: "Slide 2 of 4" })).toHaveAttribute("aria-current", "true");

    await page.getByRole("button", { name: "Pause the slideshow" }).click();
    await expect(page.getByRole("button", { name: "Play the slideshow" })).toHaveAttribute("aria-pressed", "true");
    await expect
      .poll(() =>
        slides(page)
          .nth(1)
          .locator("video")
          .evaluate((video: HTMLVideoElement) => video.paused),
      )
      .toBe(true);
  });

  test("the intro plays once per browser session", async ({ page }) => {
    await page.goto("/");
    const intro = page.locator(".intro");
    await expect(intro).toBeAttached();
    await expect(page.locator("html")).toHaveAttribute("data-intro-seen", "", { timeout: 5_000 });
    await expect(intro).toBeHidden();
    // Same session: hidden straight away, before the page is even interactive.
    await page.reload();
    expect(await page.evaluate(() => document.documentElement.hasAttribute("data-intro-seen"))).toBe(true);
    // It never blocks clicks.
    expect(await intro.evaluate((node) => getComputedStyle(node).pointerEvents)).toBe("none");
  });
});

test.describe("home hero with reduced motion", () => {
  test.use({ reducedMotion: "reduce" });

  test("stays still: no clips, no intro, still navigable", async ({ page }) => {
    await page.goto("/");
    await expect(page.locator(".intro")).toBeHidden();
    await expect(slides(page).locator("video")).toHaveCount(0);
    await page.waitForTimeout(1_000);
    await expect(slides(page).first()).toHaveAttribute("aria-hidden", "false");
    await page.getByRole("button", { name: "Slide 3 of 4" }).click();
    await expect(slides(page).nth(2)).toHaveAttribute("aria-hidden", "false");
  });
});

test.describe("home rows and closing call to action", () => {
  test("rows of pictures by category, scrollable with the arrows", async ({ page }) => {
    await page.goto("/");
    for (const title of ["Football", "Films", "Basketball"]) {
      await expect(page.getByRole("region", { name: `${title}: pictures` })).toBeVisible();
    }
    const football = page.getByRole("region", { name: "Football: pictures" });
    await expect(football.getByRole("listitem")).toHaveCount(8);
    await expect(football.getByText("Seen from above")).toBeVisible();
    // Illustrations, not links to programmes.
    await expect(football.getByRole("link")).toHaveCount(0);

    await football.hover();
    await page.getByRole("button", { name: "Next" }).first().click();
    await expect.poll(() => football.evaluate((node) => node.scrollLeft)).toBeGreaterThan(0);
  });

  test("the email field starts the sign-up, already filled in", async ({ page }) => {
    await page.goto("/fr");
    await page.getByLabel("Adresse e-mail").fill("nouveau@example.test");
    await page.getByRole("button", { name: "Démarrer" }).click();
    await expect(page).toHaveURL(/\/fr\/sign-up\?email=nouveau%40example\.test$/);
    await expect(page.getByLabel("Adresse e-mail")).toHaveValue("nouveau@example.test");
  });
});
