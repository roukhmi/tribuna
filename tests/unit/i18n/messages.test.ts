import { describe, expect, it } from "vitest";
import en from "../../../messages/en.json";
import es from "../../../messages/es.json";
import fr from "../../../messages/fr.json";
import { brand } from "@/config/brand";
import { getDirection, localeSettings, locales } from "@/i18n/config";
import { injectBrand } from "@/i18n/messages";

type Tree = { [key: string]: string | Tree };

function flatten(tree: Tree, prefix = ""): Record<string, string> {
  return Object.fromEntries(
    Object.entries(tree).flatMap(([key, value]) =>
      typeof value === "string" ? [[`${prefix}${key}`, value]] : Object.entries(flatten(value, `${prefix}${key}.`)),
    ),
  );
}

/** ICU argument names: {name}, {count, plural, …} → ["count", "name"]. */
const placeholders = (message: string) =>
  [...new Set([...message.matchAll(/\{\s*([A-Za-z_]\w*)\s*[,}]/g)].map((match) => match[1]))].sort();

const catalogs = { en: flatten(en), fr: flatten(fr), es: flatten(es) };

describe("translations", () => {
  it("defines exactly the same keys in English, French and Spanish", () => {
    const englishKeys = Object.keys(catalogs.en).sort();
    expect(Object.keys(catalogs.fr).sort()).toEqual(englishKeys);
    expect(Object.keys(catalogs.es).sort()).toEqual(englishKeys);
  });

  it("keeps the same placeholders as English in every translation", () => {
    for (const [key, english] of Object.entries(catalogs.en)) {
      expect(placeholders(catalogs.fr[key]!), `fr: ${key}`).toEqual(placeholders(english));
      expect(placeholders(catalogs.es[key]!), `es: ${key}`).toEqual(placeholders(english));
    }
  });

  it("keeps the same rich-text tags as English in every translation", () => {
    const tags = (message: string) => [...new Set([...message.matchAll(/<(\w+)>/g)].map((match) => match[1]))].sort();
    for (const [key, english] of Object.entries(catalogs.en)) {
      expect(tags(catalogs.fr[key]!), `fr: ${key}`).toEqual(tags(english));
      expect(tags(catalogs.es[key]!), `es: ${key}`).toEqual(tags(english));
    }
  });

  it("never gives a rich-text tag the same name as a value (next-intl cannot render it)", () => {
    for (const [key, message] of Object.entries(catalogs.en)) {
      const tags = [...message.matchAll(/<(\w+)>/g)].map((match) => match[1]);
      for (const tag of tags) expect(placeholders(message), key).not.toContain(tag);
    }
  });

  it("has no empty messages", () => {
    for (const catalog of Object.values(catalogs)) {
      for (const [key, value] of Object.entries(catalog)) expect(value.trim(), key).not.toBe("");
    }
  });

  it("opens Spanish questions and exclamations with ¿ and ¡", () => {
    for (const [key, value] of Object.entries(catalogs.es)) {
      if (value.includes("?")) expect(value, key).toContain("¿");
      if (value.includes("!")) expect(value, key).toContain("¡");
    }
  });

  it("puts a non-breaking space before French double punctuation", () => {
    for (const [key, value] of Object.entries(catalogs.fr)) expect(value, key).not.toMatch(/ [:;!?]/);
  });

  it("uses typographic apostrophes (straight quotes are special in ICU messages)", () => {
    for (const catalog of Object.values(catalogs)) {
      for (const [key, value] of Object.entries(catalog)) expect(value, key).not.toContain("'");
    }
  });

  it("never hard-codes the brand name — {brand} is injected from the brand config", () => {
    // Whole words only: "tribunaux" (courts) is an ordinary French word, not the brand.
    const brandWord = new RegExp(String.raw`\b${brand.name}\b`, "i");
    expect(`Try ${brand.name}!`).toMatch(brandWord);
    for (const catalog of Object.values(catalogs)) {
      for (const [key, value] of Object.entries(catalog)) {
        expect(value, key).not.toMatch(brandWord);
      }
    }
    expect(injectBrand({ a: "{brand} TV", b: { c: "Welcome to {brand}, {name}" } }, "Acme")).toEqual({
      a: "Acme TV",
      b: { c: "Welcome to Acme, {name}" },
    });
  });

  it("serves English, French and Spanish, left to right", () => {
    expect(locales).toEqual(["en", "fr", "es"]);
    expect(locales.map(getDirection)).toEqual(["ltr", "ltr", "ltr"]);
    expect(localeSettings.es.intlLocale).toBe("es-ES");
  });
});
