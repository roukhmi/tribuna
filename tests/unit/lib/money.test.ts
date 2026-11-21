import { describe, expect, it } from "vitest";
import { formatMoney, formatMoneyParts, monthlyEquivalent, parseMoneyInput } from "@/lib/money";

const NBSP = " ";
const NNBSP = " ";

describe("money formatting", () => {
  it("formats euros the way each language writes them", () => {
    expect(formatMoney(4_999, "EUR", "en")).toBe("€49.99");
    expect(formatMoney(4_999, "EUR", "fr")).toBe(`49,99${NBSP}€`);
    expect(formatMoney(4_999, "EUR", "es")).toBe(`49,99${NBSP}€`);
  });

  it("drops the decimals for whole amounts", () => {
    expect(formatMoney(5_000, "EUR", "en")).toBe("€50");
    expect(formatMoney(5_000, "EUR", "fr")).toBe(`50${NBSP}€`);
  });

  it("groups thousands with each language's separator", () => {
    expect(formatMoney(123_450, "EUR", "en")).toBe("€1,234.50");
    expect(formatMoney(123_450, "EUR", "fr")).toBe(`1${NNBSP}234,50${NBSP}€`);
  });

  it("splits a price for display without changing what it says", () => {
    expect(formatMoneyParts(4_999, "EUR", "en")).toEqual({ lead: "€", integer: "49", rest: ".99" });
    expect(formatMoneyParts(4_999, "EUR", "fr")).toEqual({ lead: "", integer: "49", rest: `,99${NBSP}€` });
    for (const locale of ["en", "fr", "es"] as const) {
      for (const amount of [999, 4_999, 5_000, 123_450]) {
        const { lead, integer, rest } = formatMoneyParts(amount, "EUR", locale);
        expect(lead + integer + rest).toBe(formatMoney(amount, "EUR", locale));
      }
    }
  });

  it("reads amounts typed by staff, in any usual notation", () => {
    expect(parseMoneyInput("49.99", "EUR")).toBe(4_999);
    expect(parseMoneyInput("49,99", "EUR")).toBe(4_999);
    expect(parseMoneyInput("49", "EUR")).toBe(4_900);
    expect(parseMoneyInput("49.9", "EUR")).toBe(4_990);
    expect(parseMoneyInput("1 234,50", "EUR")).toBe(123_450);
    for (const bad of ["", "abc", "49.999", "-5", "4,9,9"]) expect(parseMoneyInput(bad, "EUR"), bad).toBeNull();
  });

  it("computes an honest monthly equivalent", () => {
    expect(monthlyEquivalent(4_999, 12)).toBe(417);
    expect(monthlyEquivalent(1_999, 3)).toBe(666);
    expect(() => monthlyEquivalent(1_000, 0)).toThrow(RangeError);
  });
});
