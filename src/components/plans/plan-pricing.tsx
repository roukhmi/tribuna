import { getTranslations } from "next-intl/server";
import { buildDurationOptions, resolveDuration, type PlanView } from "@/features/plans/pricing";
import type { Locale } from "@/i18n/config";
import { formatMoney, formatMoneyParts } from "@/lib/money";
import { PricingSelector, type PricingCardView } from "./pricing-selector";

type PlanPricingProps = {
  plan: PlanView;
  locale: Locale;
  /** Raw ?duration= value; falls back to the best value. */
  requestedDuration?: unknown;
  idPrefix: string;
  syncUrl?: boolean;
  /** Level of the card headings. */
  headingLevel?: "h2" | "h3";
  /** Center the duration buttons (home page). */
  centered?: boolean;
};

/** The duration buttons and the four cards, each listing what every duration includes. */
export async function PlanPricing({
  plan,
  locale,
  requestedDuration,
  idPrefix,
  syncUrl,
  headingLevel = "h3",
  centered = false,
}: PlanPricingProps) {
  const t = await getTranslations("Plans");
  const options = buildDurationOptions(plan.prices);
  const initialMonths = resolveDuration(options, requestedDuration);
  if (initialMonths === null) return null;

  const included = plan.features
    .filter((feature) => feature.included)
    .map((feature) => (feature.value ? `${feature.label}: ${feature.value}` : feature.label));

  const cards: PricingCardView[] = options.map((option) => {
    const duration = t("months", { count: option.months });
    const monthly = formatMoney(option.monthlyAmount, option.currency, locale);
    return {
      months: option.months,
      durationLabel: duration,
      price: formatMoney(option.amount, option.currency, locale),
      priceParts: formatMoneyParts(option.amount, option.currency, locale),
      monthly: option.months === 1 ? t("perMonthExact", { amount: monthly }) : t("perMonth", { amount: monthly }),
      saving: option.savingRatio === null ? null : t("saving", { percent: option.savingRatio }),
      savingShort: option.savingRatio === null ? null : t("savingShort", { percent: option.savingRatio }),
      isBestValue: option.isBestValue,
      ctaLabel: t("choose", { duration }),
    };
  });

  return (
    <PricingSelector
      options={cards}
      included={included}
      initialMonths={initialMonths}
      idPrefix={idPrefix}
      syncUrl={syncUrl}
      headingLevel={headingLevel}
      centered={centered}
    />
  );
}
