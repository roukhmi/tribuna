import { expect, test, type Page } from "@playwright/test";

const playlist = (page: Page) => page.getByRole("group", { name: "Choose a video" });

test.describe("video hero", () => {
  // Explicit: Windows "show animations" off would otherwise make the browser prefer reduced motion.
  test.use({ reducedMotion: "no-preference" });

  test("plays real videos one after the other, and can be paused", async ({ page }) => {
    test.setTimeout(45_000);
    await page.goto("/");
    await expect(page.getByRole("img", { name: "Video: a football kicked on a pitch at night" })).toBeVisible();
    await expect(playlist(page).getByRole("button", { name: "Football" })).toHaveAttribute("aria-pressed", "true");

    // The football video really plays (muted, inline).
    await expect
      .poll(() =>
        page.evaluate(() => {
          const video = document.querySelector<HTMLVideoElement>('video[src="/media/football.mp4"]');
          return video ? video.currentTime > 0 && !video.paused : false;
        }),
      )
      .toBe(true);

    // Each video stays 8 seconds.
    await expect(playlist(page).getByRole("button", { name: "Basketball" })).toHaveAttribute("aria-pressed", "true", {
      timeout: 13_000,
    });

    await page.getByRole("button", { name: "Pause the video", exact: true }).click();
    await expect(page.getByRole("button", { name: "Play the video", exact: true })).toBeVisible();
    expect(
      await page.evaluate(() => document.querySelector<HTMLVideoElement>('video[src="/media/basketball.mp4"]')?.paused),
    ).toBe(true);
    await page.waitForTimeout(9_000);
    await expect(playlist(page).getByRole("button", { name: "Basketball" })).toHaveAttribute("aria-pressed", "true");
  });

  test("lets visitors pick a video", async ({ page }) => {
    await page.goto("/");
    await playlist(page).getByRole("button", { name: "Cinema" }).click();
    await expect(page.getByRole("img", { name: "Video: an audience watching a film in a cinema" })).toBeVisible();
    await playlist(page).getByRole("button", { name: "Basketball" }).click();
    await expect(page.getByRole("img", { name: "Video: a basketball player dunking" })).toBeVisible();
  });

  test("only downloads the video on screen", async ({ page }) => {
    const requested: string[] = [];
    page.on("request", (request) => {
      if (request.url().endsWith(".mp4")) requested.push(new URL(request.url()).pathname);
    });
    await page.goto("/");
    await page.waitForTimeout(2_000);
    expect([...new Set(requested)]).toEqual(["/media/football.mp4"]);
  });

  test("streaming-style rows: tiles grow and play under the pointer", async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 900 });
    await page.goto("/");
    const section = page.getByRole("region", { name: "Sport and cinema, in one place" });
    await expect(section.getByRole("heading", { level: 3 })).toHaveText([
      "Football",
      "Basketball",
      "Cinema and series nights",
    ]);
    const football = section.getByRole("region", { name: "Football" });
    await expect(football.getByRole("listitem")).toHaveCount(5);

    const isPlaying = (src: string) =>
      page.evaluate((selector) => !document.querySelector<HTMLVideoElement>(selector)?.paused, `video[src="${src}"]`);
    await football.getByRole("button", { name: "Play the video: Night kick-off" }).hover();
    await expect.poll(() => isPlaying("/media/tiles/football-night-kick.mp4")).toBe(true);
    // The hovered tile is enlarged (Tailwind 4 uses the CSS `scale` property, not `transform`).
    const tile = football.getByRole("listitem").first();
    await expect
      .poll(() => tile.evaluate((node) => Number.parseFloat(getComputedStyle(node).scale) || 1))
      .toBeGreaterThan(1.03);
  });

  test("rows scroll with arrows, and tiles toggle with the keyboard or a tap", async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 900 });
    await page.goto("/");
    const football = page.getByRole("region", { name: "Football" });
    const track = football.getByRole("list");

    await expect(page.getByRole("button", { name: "Previous: Football" })).toBeDisabled();
    await page.getByRole("button", { name: "Next: Football" }).click();
    await expect.poll(() => track.evaluate((node) => node.scrollLeft)).toBeGreaterThan(100);
    await expect(page.getByRole("button", { name: "Previous: Football" })).toBeEnabled();

    const corner = football.getByRole("button", { name: "Play the video: Corner kick" });
    await corner.focus();
    await page.keyboard.press("Enter");
    await expect(football.getByRole("button", { name: "Pause the video: Corner kick" })).toBeVisible();
    await page.keyboard.press("Enter");
    await expect(football.getByRole("button", { name: "Play the video: Corner kick" })).toBeVisible();
  });
});

test.describe("video hero with reduced motion", () => {
  test.use({ reducedMotion: "reduce" });

  test("shows still pictures and never advances on its own", async ({ page }) => {
    await page.goto("/fr");
    const choose = page.getByRole("group", { name: "Choisir une vidéo" });
    await expect(choose.getByRole("button", { name: "Football" })).toHaveAttribute("aria-pressed", "true");
    await expect(page.getByRole("button", { name: "Mettre la vidéo en pause" })).toHaveCount(0);
    await page.waitForTimeout(9_000);
    await expect(choose.getByRole("button", { name: "Football" })).toHaveAttribute("aria-pressed", "true");
    expect(await page.evaluate(() => [...document.querySelectorAll("video")].every((video) => video.paused))).toBe(
      true,
    );
    // Videos can still be chosen by hand (their picture is shown).
    await choose.getByRole("button", { name: "Basket" }).click();
    await expect(page.getByRole("img", { name: /un joueur de basket qui marque un dunk/ })).toBeVisible();
  });
});
