import { describe, expect, it } from "vitest";
import { buildDurationOptions, priceFor, resolveDuration, type PlanView } from "@/features/plans/pricing";

// The business's real prices, in cents (prisma/catalog.ts).
const PRICES = [
  { durationMonths: 12, amount: 4_999, currency: "EUR" },
  { durationMonths: 1, amount: 999, currency: "EUR" },
  { durationMonths: 6, amount: 3_499, currency: "EUR" },
  { durationMonths: 3, amount: 1_999, currency: "EUR" },
];

describe("duration options", () => {
  it("lists every duration shortest first, with the honest monthly price", () => {
    const options = buildDurationOptions(PRICES);
    expect(options.map((option) => option.months)).toEqual([1, 3, 6, 12]);
    expect(options.map((option) => option.monthlyAmount)).toEqual([999, 666, 583, 417]);
  });

  it("computes the saving against paying month by month, rounded down", () => {
    const options = buildDurationOptions(PRICES);
    // 12 × 9.99 = 119.88 → 49.99 is 58.3% less: shown as 58%, never 59%.
    expect(options.map((option) => option.savingRatio)).toEqual([null, 0.33, 0.41, 0.58]);
  });

  it("marks only the lowest price per month as the best value", () => {
    const best = buildDurationOptions(PRICES).filter((option) => option.isBestValue);
    expect(best.map((option) => option.months)).toEqual([12]);
  });

  it("claims no saving and no best value when longer durations are not cheaper", () => {
    const flat = buildDurationOptions([
      { durationMonths: 1, amount: 1_000, currency: "EUR" },
      { durationMonths: 3, amount: 3_000, currency: "EUR" },
    ]);
    expect(flat.map((option) => option.savingRatio)).toEqual([null, null]);
    expect(flat.some((option) => option.isBestValue)).toBe(false);
  });

  it("handles a catalogue without prices", () => {
    expect(buildDurationOptions([])).toEqual([]);
  });
});

describe("duration from the address bar", () => {
  const options = buildDurationOptions(PRICES);

  it("keeps a duration that is offered", () => {
    expect(resolveDuration(options, "3")).toBe(3);
    expect(resolveDuration(options, ["6"])).toBe(6);
  });

  it("falls back to the best value for anything else", () => {
    expect(resolveDuration(options, "24")).toBe(12);
    expect(resolveDuration(options, "abc")).toBe(12);
    expect(resolveDuration(options, undefined)).toBe(12);
  });

  it("falls back to the shortest duration when none is the best value", () => {
    const single = buildDurationOptions([{ durationMonths: 1, amount: 999, currency: "EUR" }]);
    expect(resolveDuration(single, undefined)).toBe(1);
    expect(resolveDuration([], "12")).toBeNull();
  });
});

describe("priceFor", () => {
  const plan: PlanView = { id: "p", slug: "subscription", name: "Subscription", features: [], prices: PRICES };

  it("finds the price of a duration", () => {
    expect(priceFor(plan, 6)).toEqual({ durationMonths: 6, amount: 3_499, currency: "EUR" });
    expect(priceFor(plan, 2)).toBeNull();
  });
});
