import { describe, expect, it } from "vitest";
import { formatMoney, monthlyEquivalent } from "@/lib/money";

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

  it("computes an honest monthly equivalent", () => {
    expect(monthlyEquivalent(4_999, 12)).toBe(417);
    expect(monthlyEquivalent(1_999, 3)).toBe(666);
    expect(() => monthlyEquivalent(1_000, 0)).toThrow(RangeError);
  });
});
