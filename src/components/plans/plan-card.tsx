import { Check, Minus, MonitorSmartphone } from "lucide-react";
import { useTranslations } from "next-intl";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { monthlyEquivalent, formatMoney } from "@/lib/money";
import { priceFor, type PlanView } from "@/features/plans/pricing";
import type { Locale } from "@/i18n/config";
import { Link } from "@/i18n/navigation";
import { cn } from "@/lib/utils";

type PlanCardProps = {
  plan: PlanView;
  months: number;
  locale: Locale;
  /** Home preview: no order button, fewer details. */
  compact?: boolean;
  headingLevel?: "h2" | "h3";
};

/**
 * One plan: total price for the selected duration (plus the honest monthly
 * equivalent), devices, features, and the order action. Example plans always
 * carry an "Example" badge.
 */
export function PlanCard({ plan, months, locale, compact = false, headingLevel: Heading = "h3" }: PlanCardProps) {
  const t = useTranslations("Plans");
  const price = priceFor(plan, months);
  const headingId = `plan-${plan.slug}`;

  return (
    <article
      aria-labelledby={headingId}
      className={cn(
        "relative flex flex-col rounded-3xl border bg-card p-6 sm:p-7",
        plan.isRecommended && "border-primary shadow-lg ring-1 ring-primary",
      )}
    >
      <div className="flex min-h-6 flex-wrap items-center gap-2">
        {plan.isRecommended ? <Badge>{t("recommended")}</Badge> : null}
        {plan.isSample ? <Badge variant="outline">{t("example")}</Badge> : null}
      </div>

      <Heading id={headingId} className="mt-3 text-2xl font-semibold tracking-tight">
        {plan.name}
      </Heading>
      {plan.tagline ? <p className="mt-1 text-muted-foreground">{plan.tagline}</p> : null}

      <div className="mt-6 min-h-20">
        {price ? (
          <>
            <p className="text-4xl font-semibold tracking-tight tabular-nums">
              {formatMoney(price.amount, price.currency, locale)}
            </p>
            <p className="mt-1 text-[0.9375rem] text-muted-foreground">
              {t("totalFor", { duration: t("months", { count: months }) })}
              {months > 1 ? (
                <>
                  {" · "}
                  {t("perMonth", {
                    amount: formatMoney(monthlyEquivalent(price.amount, months), price.currency, locale),
                  })}
                </>
              ) : null}
            </p>
          </>
        ) : (
          <p className="text-muted-foreground">{t("unavailable")}</p>
        )}
      </div>

      <ul className="mt-6 flex-1 space-y-3">
        <li className="flex items-start gap-3">
          <MonitorSmartphone aria-hidden="true" className="mt-0.5 size-5 shrink-0 text-brand-text" />
          <span className="font-medium">{t("devices", { count: plan.maxDevices })}</span>
        </li>
        {(compact ? plan.features.filter((feature) => feature.included).slice(0, 2) : plan.features).map((feature) => (
          <li key={feature.key} className={cn("flex items-start gap-3", !feature.included && "text-muted-foreground")}>
            {feature.included ? (
              <Check aria-hidden="true" className="mt-0.5 size-5 shrink-0 text-brand-text" />
            ) : (
              <Minus aria-hidden="true" className="mt-0.5 size-5 shrink-0" />
            )}
            <span>
              {feature.label}
              {feature.value && feature.included ? `: ${feature.value}` : null}
              {!feature.included ? <span className="sr-only"> ({t("notIncluded")})</span> : null}
            </span>
          </li>
        ))}
      </ul>

      {!compact && price ? (
        <Link
          href={{ pathname: "/contact", query: { plan: plan.slug, duration: months } }}
          className={cn(
            buttonVariants({ size: "lg", variant: plan.isRecommended ? "default" : "outline" }),
            "mt-8 w-full",
          )}
        >
          {t("order")}
        </Link>
      ) : null}
    </article>
  );
}
