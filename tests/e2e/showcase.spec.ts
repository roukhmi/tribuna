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

  test("the big category cards play under the pointer, or when tapped", async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 900 });
    await page.goto("/");
    const section = page.getByRole("region", { name: "Sport and cinema, in one place" });
    await expect(section.getByRole("heading", { level: 3 })).toHaveText(["Football", "Basketball", "Cinema"]);
    const isPlaying = (src: string) =>
      page.evaluate((selector) => !document.querySelector<HTMLVideoElement>(selector)?.paused, `video[src="${src}"]`);

    // The football card is the large one: twice as wide as the others.
    const width = async (name: string) => (await section.getByRole("button", { name }).boundingBox())?.width ?? 0;
    expect(await width("Play the video: Football")).toBeGreaterThan((await width("Play the video: Cinema")) * 1.8);

    await section.getByRole("button", { name: "Play the video: Cinema" }).hover();
    await expect.poll(() => isPlaying("/media/cinema-card.mp4")).toBe(true);

    // Tapping (or Enter / Space) toggles the video, for touch screens and keyboards.
    await page.mouse.move(0, 0);
    await section.getByRole("button", { name: "Play the video: Basketball" }).focus();
    await page.keyboard.press("Enter");
    await expect(section.getByRole("button", { name: "Pause the video: Basketball" })).toBeVisible();
    await expect.poll(() => isPlaying("/media/basketball-card.mp4")).toBe(true);
    await page.keyboard.press("Enter");
    await expect.poll(() => isPlaying("/media/basketball-card.mp4")).toBe(false);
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
