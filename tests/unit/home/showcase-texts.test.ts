import { existsSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { DEVICE_SCREENS, HERO_SLIDES, SHOWCASE_ROWS, WALL_POSTERS } from "@/config/media";
import en from "../../../messages/en.json";
import es from "../../../messages/es.json";
import fr from "../../../messages/fr.json";

const catalogs = { en, fr, es } as const;

function lookup(messages: unknown, path: string): unknown {
  return path.split(".").reduce<unknown>((node, key) => (node as Record<string, unknown> | undefined)?.[key], messages);
}

describe.each(Object.entries(catalogs))("home texts in %s", (_locale, messages) => {
  it("has a tag, a title with one highlighted part and a text for every hero slide", () => {
    for (const slide of HERO_SLIDES) {
      const base = `Home.hero.slides.${slide.key}`;
      expect(lookup(messages, `${base}.tag`), base).toEqual(expect.any(String));
      expect(lookup(messages, `${base}.title`), base).toMatch(/<em>.+<\/em>/);
      expect(lookup(messages, `${base}.text`), base).toEqual(expect.any(String));
    }
  });

  it("has a title for every row and a caption for every picture", () => {
    for (const row of SHOWCASE_ROWS) {
      expect(lookup(messages, `Home.rows.${row.key}.title`), row.key).toEqual(expect.any(String));
      for (const card of row.cards) {
        const path = `Home.rows.${row.key}.cards.${card.key}`;
        expect(lookup(messages, path), path).toEqual(expect.any(String));
      }
    }
    for (const screen of DEVICE_SCREENS.tv) {
      expect(lookup(messages, `Home.rows.${screen.row}.title`), screen.row).toEqual(expect.any(String));
    }
  });
});

describe("home media", () => {
  it("gives every picture in the rows its own clip", () => {
    for (const row of SHOWCASE_ROWS) {
      for (const card of row.cards) expect(card.media, card.key).toHaveProperty("video");
    }
  });

  it("uses only the site's own licensed files", () => {
    const files = [
      ...HERO_SLIDES.flatMap((slide) => Object.values(slide.media)),
      ...SHOWCASE_ROWS.flatMap((row) => row.cards.flatMap((card) => Object.values(card.media))),
    ];
    for (const file of files) {
      expect(file).toMatch(/^\/media\/(hero|tiles|wall)\/[a-z0-9-]+\.(jpg|mp4)$/);
      expect(existsSync(`public${file}`), file).toBe(true);
    }
    for (const poster of WALL_POSTERS) expect(existsSync(`public${poster}`), poster).toBe(true);
  });
});
