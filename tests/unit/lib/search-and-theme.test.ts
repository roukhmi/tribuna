import { describe, expect, it } from "vitest";
import { normalizeForSearch } from "@/lib/search";
import { parseThemePreference, themeClassName } from "@/lib/theme";

describe("search normalization", () => {
  it("ignores case and French accents", () => {
    expect(normalizeForSearch("Réinitialiser le MOT de passe")).toBe("reinitialiser le mot de passe");
    expect(normalizeForSearch("Prélèvement")).toContain(normalizeForSearch("prelevement"));
  });

  it("ignores Spanish accents and the tilde", () => {
    expect(normalizeForSearch("¿Cómo funciona la Suscripción?")).toBe("¿como funciona la suscripcion?");
    expect(normalizeForSearch("Año")).toBe(normalizeForSearch("ano"));
  });

  it("collapses whitespace", () => {
    expect(normalizeForSearch("  bank   transfer ")).toBe("bank transfer");
  });
});

describe("theme preference", () => {
  it("accepts light and dark, and treats anything else as automatic", () => {
    expect(parseThemePreference("dark")).toBe("dark");
    expect(parseThemePreference("light")).toBe("light");
    expect(parseThemePreference("system")).toBe("system");
    expect(parseThemePreference("<script>")).toBe("system");
    expect(parseThemePreference(undefined)).toBe("system");
  });

  it("renders a class only for an explicit choice", () => {
    expect(themeClassName("dark")).toBe("dark");
    expect(themeClassName("light")).toBe("light");
    expect(themeClassName("system")).toBeUndefined();
  });
});
