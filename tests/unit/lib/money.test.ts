import { describe, expect, it } from "vitest";
import { formatMoney, monthlyEquivalent } from "@/lib/money";

const NBSP = " ";
const ARABIC_INDIC_DIGITS = /[٠-٩]/;

describe("money formatting", () => {
  it("drops the decimals for whole amounts, in each language's own format", () => {
    expect(formatMoney(9_900, "MAD", "en")).toBe(`MAD${NBSP}99`);
    expect(formatMoney(9_900, "MAD", "fr")).toBe(`99${NBSP}MAD`);
    expect(formatMoney(9_900, "MAD", "ar")).toContain(`99${NBSP}د.م.`);
  });

  it("keeps the centimes when there are some", () => {
    expect(formatMoney(9_950, "MAD", "fr")).toBe(`99,50${NBSP}MAD`);
    expect(formatMoney(9_950, "MAD", "en")).toBe(`MAD${NBSP}99.50`);
  });

  it("uses Western digits in Arabic, as customers in Morocco expect", () => {
    const formatted = formatMoney(189_900, "MAD", "ar");
    expect(formatted).toMatch(/1[\s.,  ]?899/);
    expect(formatted).not.toMatch(ARABIC_INDIC_DIGITS);
  });

  it("computes an honest monthly equivalent", () => {
    expect(monthlyEquivalent(89_900, 12)).toBe(7_492);
    expect(monthlyEquivalent(27_900, 3)).toBe(9_300);
    expect(() => monthlyEquivalent(1_000, 0)).toThrow(RangeError);
  });
});
