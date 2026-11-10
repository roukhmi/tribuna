/**
 * Pure pricing helpers for the plans pages (no database, unit-tested).
 * Plans arrive already localized (see queries.ts).
 */
export type PlanPriceView = { durationMonths: number; amount: number; currency: string };
export type PlanFeatureView = { key: string; label: string; value?: string; included: boolean };

export type PlanView = {
  id: string;
  slug: string;
  name: string;
  tagline?: string;
  description?: string;
  maxDevices: number;
  isRecommended: boolean;
  isSample: boolean;
  features: PlanFeatureView[];
  prices: PlanPriceView[];
};

/** Every duration offered by at least one plan, shortest first. */
export function availableDurations(plans: readonly PlanView[]): number[] {
  return [...new Set(plans.flatMap((plan) => plan.prices.map((price) => price.durationMonths)))].sort((a, b) => a - b);
}

/** The requested duration if it is offered, otherwise the shortest one. */
export function resolveDuration(durations: readonly number[], requested: unknown): number | null {
  const value = typeof requested === "string" ? Number.parseInt(requested, 10) : Number.NaN;
  if (durations.includes(value)) return value;
  return durations[0] ?? null;
}

export function priceFor(plan: PlanView, months: number): PlanPriceView | null {
  return plan.prices.find((price) => price.durationMonths === months) ?? null;
}

export type ComparisonRow = {
  key: string;
  label: string;
  /** One cell per plan, in the plans' order. */
  cells: Array<{ planId: string; included: boolean; value?: string }>;
};

/**
 * Feature-by-plan matrix: every feature key used by any plan (in order of first
 * appearance); a plan that does not list a feature shows it as not included.
 */
export function buildComparison(plans: readonly PlanView[]): ComparisonRow[] {
  const rows = new Map<string, string>();
  for (const plan of plans)
    for (const feature of plan.features) if (!rows.has(feature.key)) rows.set(feature.key, feature.label);

  return [...rows].map(([key, label]) => ({
    key,
    label,
    cells: plans.map((plan) => {
      const feature = plan.features.find((item) => item.key === key);
      return { planId: plan.id, included: feature?.included ?? false, value: feature?.value };
    }),
  }));
}
