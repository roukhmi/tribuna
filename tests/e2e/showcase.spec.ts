import { expect, test } from "@playwright/test";

test.describe("home hero: picture wall", () => {
  // Explicit: Windows "show animations" off would otherwise make the browser prefer reduced motion.
  test.use({ reducedMotion: "no-preference" });

  test("shows the headline, the real starting price and a wall of pictures", async ({ page }) => {
    await page.goto("/");
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Matches and films, one simple subscription.");
    await expect(page.getByText("From €9.99. No automatic renewal.")).toBeVisible();

    // Decorative: hidden from assistive technology, nothing in it can be clicked or focused.
    const wall = page.locator(".poster-wall");
    await expect(wall.locator("> div")).toHaveCount(36);
    expect(await wall.evaluate((node) => node.closest("[aria-hidden='true']") !== null)).toBe(true);
    await expect(wall.locator("a, button, [tabindex='0']")).toHaveCount(0);

    // It drifts, and a few tiles play muted loops.
    await expect.poll(() => wall.evaluate((node) => getComputedStyle(node).animationPlayState)).toBe("running");
    await expect
      .poll(() => wall.evaluate((node) => [...node.querySelectorAll("video")].filter((video) => !video.paused).length))
      .toBe(3);
  });

  test("the motion can be paused", async ({ page }) => {
    await page.goto("/");
    const wall = page.locator(".poster-wall");
    await page.getByRole("button", { name: "Pause the background animation" }).click();
    await expect(page.getByRole("button", { name: "Play the background animation" })).toBeVisible();
    await expect.poll(() => wall.evaluate((node) => getComputedStyle(node).animationPlayState)).toBe("paused");
    expect(await wall.evaluate((node) => [...node.querySelectorAll("video")].every((video) => video.paused))).toBe(
      true,
    );
  });

  test("the email field starts the sign-up, already filled in", async ({ page }) => {
    await page.goto("/fr");
    await page.getByLabel("Adresse e-mail").fill("nouveau@example.test");
    await page.getByRole("button", { name: "Démarrer" }).click();
    await expect(page).toHaveURL(/\/fr\/sign-up\?email=nouveau%40example\.test$/);
    await expect(page.getByLabel("Adresse e-mail")).toHaveValue("nouveau@example.test");
  });
});

test.describe("home hero with reduced motion", () => {
  test.use({ reducedMotion: "reduce" });

  test("stays still: no drift, no video, no pause button", async ({ page }) => {
    await page.goto("/");
    const wall = page.locator(".poster-wall");
    await expect(wall.locator("> div")).toHaveCount(36);
    expect(await wall.evaluate((node) => getComputedStyle(node).animationName)).toBe("none");
    await expect(wall.locator("video")).toHaveCount(0);
    await expect(page.getByRole("button", { name: "Pause the background animation" })).toHaveCount(0);
  });
});
