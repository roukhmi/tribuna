/**
 * Pure pricing helpers for the plans pages and checkout (no database, unit-tested).
 * Plans arrive already localized (see queries.ts).
 */
export type PlanPriceView = { durationMonths: number; amount: number; currency: string };
export type PlanFeatureView = { key: string; label: string; value?: string; included: boolean };

export type PlanView = {
  id: string;
  slug: string;
  name: string;
  features: PlanFeatureView[];
  /** Shortest duration first. */
  prices: PlanPriceView[];
};

/** One duration as shown on a pricing card. Amounts are in minor units. */
export type DurationOption = {
  months: number;
  amount: number;
  currency: string;
  /** Total divided by the months, rounded to the nearest minor unit. */
  monthlyAmount: number;
  /**
   * Saving compared with buying the shortest duration repeatedly (e.g. 0.58 = 58%),
   * rounded down to a whole percent so it is never overstated; null when there is none.
   */
  savingRatio: number | null;
  /** The lowest price per month — computed from the prices, never set by hand. */
  isBestValue: boolean;
};

export function buildDurationOptions(prices: readonly PlanPriceView[]): DurationOption[] {
  const sorted = [...prices].sort((a, b) => a.durationMonths - b.durationMonths);
  const base = sorted[0];
  if (!base) return [];
  const baseMonthly = base.amount / base.durationMonths;

  const options = sorted.map((price) => {
    const monthly = price.amount / price.durationMonths;
    const ratio = Math.floor((1 - monthly / baseMonthly) * 100) / 100;
    return {
      months: price.durationMonths,
      amount: price.amount,
      currency: price.currency,
      monthlyAmount: Math.round(monthly),
      savingRatio: price === base || ratio <= 0 ? null : ratio,
      isBestValue: false,
    };
  });

  const cheapest = options.reduce((best, option) =>
    option.amount / option.months < best.amount / best.months ? option : best,
  );
  if (options.length > 1 && cheapest.savingRatio !== null) cheapest.isBestValue = true;
  return options;
}

/**
 * The requested duration when it is offered; otherwise the best value, otherwise
 * the shortest. Accepts raw query values ("12", ["12"], undefined).
 */
export function resolveDuration(options: readonly DurationOption[], requested: unknown): number | null {
  const raw = Array.isArray(requested) ? requested[0] : requested;
  const value = typeof raw === "string" ? Number.parseInt(raw, 10) : Number.NaN;
  if (options.some((option) => option.months === value)) return value;
  return (options.find((option) => option.isBestValue) ?? options[0])?.months ?? null;
}

export function priceFor(plan: PlanView, months: number): PlanPriceView | null {
  return plan.prices.find((price) => price.durationMonths === months) ?? null;
}
