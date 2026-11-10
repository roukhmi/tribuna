import { describe, expect, it } from "vitest";
import {
  availableDurations,
  buildComparison,
  priceFor,
  resolveDuration,
  type PlanView,
} from "@/features/plans/pricing";

function plan(id: string, overrides: Partial<PlanView> = {}): PlanView {
  return {
    id,
    slug: id,
    name: id.toUpperCase(),
    maxDevices: 1,
    isRecommended: false,
    isSample: false,
    features: [],
    prices: [],
    ...overrides,
  };
}

const basic = plan("basic", {
  prices: [
    { durationMonths: 1, amount: 9_900, currency: "MAD" },
    { durationMonths: 12, amount: 89_900, currency: "MAD" },
  ],
  features: [
    { key: "quality", label: "Quality", value: "HD", included: true },
    { key: "setup", label: "Setup help", included: false },
  ],
});
const family = plan("family", {
  prices: [
    { durationMonths: 3, amount: 55_900, currency: "MAD" },
    { durationMonths: 12, amount: 189_900, currency: "MAD" },
  ],
  features: [
    { key: "setup", label: "Setup help", included: true },
    { key: "support", label: "Support", value: "Priority", included: true },
  ],
});

describe("plan pricing helpers", () => {
  it("lists every offered duration once, shortest first", () => {
    expect(availableDurations([family, basic])).toEqual([1, 3, 12]);
    expect(availableDurations([])).toEqual([]);
  });

  it("keeps a valid requested duration and falls back to the shortest one", () => {
    expect(resolveDuration([1, 3, 12], "12")).toBe(12);
    expect(resolveDuration([1, 3, 12], "7")).toBe(1);
    expect(resolveDuration([1, 3, 12], "abc")).toBe(1);
    expect(resolveDuration([1, 3, 12], undefined)).toBe(1);
    expect(resolveDuration([], "12")).toBeNull();
  });

  it("finds the price of a plan for a duration, or nothing", () => {
    expect(priceFor(basic, 12)?.amount).toBe(89_900);
    expect(priceFor(basic, 3)).toBeNull();
  });

  it("builds a comparison of every feature, marking missing ones as not included", () => {
    expect(buildComparison([basic, family])).toEqual([
      {
        key: "quality",
        label: "Quality",
        cells: [
          { planId: "basic", included: true, value: "HD" },
          { planId: "family", included: false, value: undefined },
        ],
      },
      {
        key: "setup",
        label: "Setup help",
        cells: [
          { planId: "basic", included: false, value: undefined },
          { planId: "family", included: true, value: undefined },
        ],
      },
      {
        key: "support",
        label: "Support",
        cells: [
          { planId: "basic", included: false, value: undefined },
          { planId: "family", included: true, value: "Priority" },
        ],
      },
    ]);
  });
});
