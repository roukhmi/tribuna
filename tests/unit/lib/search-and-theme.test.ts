import { describe, expect, it } from "vitest";
import { normalizeForSearch } from "@/lib/search";
import { parseThemePreference, themeClassName } from "@/lib/theme";

describe("search normalization", () => {
  it("ignores case and French accents", () => {
    expect(normalizeForSearch("Réinitialiser le MOT de passe")).toBe("reinitialiser le mot de passe");
    expect(normalizeForSearch("Prélèvement")).toContain(normalizeForSearch("prelevement"));
  });

  it("folds Arabic diacritics and letter variants", () => {
    expect(normalizeForSearch("أسئلة")).toBe(normalizeForSearch("اسئلة"));
    expect(normalizeForSearch("مَرْحَبًا")).toBe("مرحبا");
    expect(normalizeForSearch("الباقة")).toBe(normalizeForSearch("الباقه"));
    expect(normalizeForSearch("على")).toBe(normalizeForSearch("علي"));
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
