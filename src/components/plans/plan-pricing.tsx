import { Check } from "lucide-react";
import { getTranslations } from "next-intl/server";
import { buildDurationOptions, resolveDuration, type PlanView } from "@/features/plans/pricing";
import type { Locale } from "@/i18n/config";
import { formatMoney } from "@/lib/money";
import { PricingSelector, type PricingCardView } from "./pricing-selector";

type PlanPricingProps = {
  plan: PlanView;
  locale: Locale;
  /** Raw ?duration= value; falls back to the best value. */
  requestedDuration?: unknown;
  idPrefix: string;
  syncUrl?: boolean;
  /** Level of the card headings (the "included" heading uses the same level). */
  headingLevel?: "h2" | "h3";
};

/** The four duration cards and, below them, what every duration includes. */
export async function PlanPricing({
  plan,
  locale,
  requestedDuration,
  idPrefix,
  syncUrl,
  headingLevel = "h3",
}: PlanPricingProps) {
  const t = await getTranslations("Plans");
  const options = buildDurationOptions(plan.prices);
  const initialMonths = resolveDuration(options, requestedDuration);
  if (initialMonths === null) return null;

  const cards: PricingCardView[] = options.map((option) => {
    const duration = t("months", { count: option.months });
    const monthly = formatMoney(option.monthlyAmount, option.currency, locale);
    return {
      months: option.months,
      durationLabel: duration,
      price: formatMoney(option.amount, option.currency, locale),
      monthly: option.months === 1 ? t("perMonthExact", { amount: monthly }) : t("perMonth", { amount: monthly }),
      saving: option.savingRatio === null ? null : t("saving", { percent: option.savingRatio }),
      isBestValue: option.isBestValue,
      ctaLabel: t("choose", { duration }),
    };
  });
  const included = plan.features.filter((feature) => feature.included);
  const Heading = headingLevel;

  return (
    <>
      <PricingSelector
        options={cards}
        initialMonths={initialMonths}
        idPrefix={idPrefix}
        syncUrl={syncUrl}
        headingLevel={headingLevel}
      />
      {included.length > 0 ? (
        <div className="mt-6 rounded-3xl border bg-card/60 p-6 sm:p-8">
          <Heading className="text-base font-semibold">{t("includedTitle")}</Heading>
          <ul className="mt-4 grid gap-x-8 gap-y-3 sm:grid-cols-2 lg:grid-cols-3">
            {included.map((feature) => (
              <li key={feature.key} className="flex items-start gap-3 text-[0.9375rem]">
                <Check aria-hidden="true" className="mt-1 size-4 shrink-0 text-brand-text" />
                <span>
                  {feature.label}
                  {feature.value ? `: ${feature.value}` : null}
                </span>
              </li>
            ))}
          </ul>
        </div>
      ) : null}
    </>
  );
}
