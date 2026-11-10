import { describe, expect, it } from "vitest";
import ar from "../../../messages/ar.json";
import en from "../../../messages/en.json";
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

const catalogs = { en: flatten(en), fr: flatten(fr), ar: flatten(ar) };

describe("translations", () => {
  it("defines exactly the same keys in English, French and Arabic", () => {
    const englishKeys = Object.keys(catalogs.en).sort();
    expect(Object.keys(catalogs.fr).sort()).toEqual(englishKeys);
    expect(Object.keys(catalogs.ar).sort()).toEqual(englishKeys);
  });

  it("keeps the same placeholders as English in every translation", () => {
    for (const [key, english] of Object.entries(catalogs.en)) {
      expect(placeholders(catalogs.fr[key]!), `fr: ${key}`).toEqual(placeholders(english));
      expect(placeholders(catalogs.ar[key]!), `ar: ${key}`).toEqual(placeholders(english));
    }
  });

  it("keeps the same rich-text tags as English in every translation", () => {
    const tags = (message: string) => [...new Set([...message.matchAll(/<(\w+)>/g)].map((match) => match[1]))].sort();
    for (const [key, english] of Object.entries(catalogs.en)) {
      expect(tags(catalogs.fr[key]!), `fr: ${key}`).toEqual(tags(english));
      expect(tags(catalogs.ar[key]!), `ar: ${key}`).toEqual(tags(english));
    }
  });

  it("has no empty messages", () => {
    for (const catalog of Object.values(catalogs)) {
      for (const [key, value] of Object.entries(catalog)) expect(value.trim(), key).not.toBe("");
    }
  });

  it("writes Arabic messages in Arabic script", () => {
    for (const [key, value] of Object.entries(catalogs.ar)) expect(value, key).toMatch(/[؀-ۿ]/);
  });

  it("uses typographic apostrophes (straight quotes are special in ICU messages)", () => {
    for (const catalog of Object.values(catalogs)) {
      for (const [key, value] of Object.entries(catalog)) expect(value, key).not.toContain("'");
    }
  });

  it("never hard-codes the brand name — {brand} is injected from the brand config", () => {
    for (const catalog of Object.values(catalogs)) {
      for (const [key, value] of Object.entries(catalog)) {
        expect(value.toLowerCase(), key).not.toContain(brand.name.toLowerCase());
      }
    }
    expect(injectBrand({ a: "{brand} TV", b: { c: "Welcome to {brand}, {name}" } }, "Acme")).toEqual({
      a: "Acme TV",
      b: { c: "Welcome to Acme, {name}" },
    });
  });

  it("renders Arabic right-to-left and the other languages left-to-right", () => {
    expect(locales).toEqual(["en", "fr", "ar"]);
    expect(locales.map(getDirection)).toEqual(["ltr", "ltr", "rtl"]);
    expect(localeSettings.ar.intlLocale).toBe("ar-MA");
  });
});
