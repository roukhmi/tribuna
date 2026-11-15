import { describe, expect, it } from "vitest";
import { normalizeForSearch } from "@/lib/search";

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
