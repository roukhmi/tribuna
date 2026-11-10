import { Info } from "lucide-react";
import type { Metadata } from "next";
import { hasLocale } from "next-intl";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { notFound } from "next/navigation";
import { FaqAccordion } from "@/components/faq/faq-accordion";
import { SectionHeading } from "@/components/marketing/section-heading";
import { UnavailableNotice } from "@/components/marketing/unavailable-notice";
import { DurationSelector } from "@/components/plans/duration-selector";
import { PlanCard } from "@/components/plans/plan-card";
import { PlanComparison } from "@/components/plans/plan-comparison";
import { getFaqCategories } from "@/features/faq/queries";
import { availableDurations, resolveDuration } from "@/features/plans/pricing";
import { getPublicPlans } from "@/features/plans/queries";
import { routing } from "@/i18n/routing";
import { pageMetadata } from "@/lib/page-metadata";
import { cn } from "@/lib/utils";
import { env } from "@/server/env";
import { loadSafely } from "@/server/safe-load";

export async function generateMetadata({ params }: PageProps<"/[locale]/plans">): Promise<Metadata> {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) return {};
  const t = await getTranslations({ locale, namespace: "Plans" });
  return pageMetadata({ locale, href: "/plans", title: t("metaTitle"), description: t("metaDescription") });
}

export default async function PlansPage({ params, searchParams }: PageProps<"/[locale]/plans">) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  setRequestLocale(locale);
  const t = await getTranslations("Plans");
  const { duration } = await searchParams;

  const [plans, faq] = await Promise.all([
    loadSafely("plans.list", () => getPublicPlans(locale)),
    loadSafely("plans.faq", () => getFaqCategories(locale, { categorySlugs: ["plans-and-orders", "payment"] })),
  ]);

  const list = plans.ok ? plans.data : [];
  const durations = availableDurations(list);
  const months = resolveDuration(durations, Array.isArray(duration) ? duration[0] : duration);
  const faqEntries = faq.ok ? faq.data.flatMap((category) => category.entries) : [];

  return (
    <>
      <section className="page-container py-14 sm:py-20">
        <SectionHeading as="h1" title={t("title")} description={t("subtitle")} align="center" />

        {list.some((plan) => plan.isSample) ? (
          <p
            role="note"
            className="mx-auto mt-8 flex max-w-2xl items-start gap-3 rounded-2xl border bg-muted/60 p-4 text-[0.9375rem]"
          >
            <Info aria-hidden="true" className="mt-0.5 size-5 shrink-0 text-brand-text" />
            {t("sampleNotice")}
          </p>
        ) : null}

        <div className="mt-10">
          {!plans.ok ? (
            <UnavailableNotice className="mx-auto max-w-2xl" />
          ) : list.length === 0 || months === null ? (
            <p className="mx-auto max-w-2xl rounded-2xl border border-dashed p-6 text-center text-muted-foreground">
              {t("empty")}
            </p>
          ) : (
            <>
              <div className="flex justify-center">
                <DurationSelector durations={durations} selected={months} />
              </div>
              <p className="mt-4 text-center text-sm text-muted-foreground">
                {t("pricesNote", { currency: env.DEFAULT_CURRENCY })}
              </p>
              <div
                className={cn(
                  "mx-auto mt-10 grid gap-6",
                  list.length === 1
                    ? "max-w-md"
                    : list.length === 2
                      ? "max-w-4xl md:grid-cols-2"
                      : "md:grid-cols-2 lg:grid-cols-3",
                )}
              >
                {list.map((plan) => (
                  <PlanCard key={plan.id} plan={plan} months={months} locale={locale} headingLevel="h2" />
                ))}
              </div>
              <p className="mx-auto mt-8 max-w-2xl text-center text-muted-foreground">{t("checkoutSoon")}</p>
            </>
          )}
        </div>
      </section>

      {plans.ok && list.length > 1 ? (
        <section aria-labelledby="compare-title" className="page-container pb-16 sm:pb-24">
          <h2 id="compare-title" className="mb-6 text-3xl font-semibold tracking-tight">
            {t("compareTitle")}
          </h2>
          <PlanComparison plans={list} />
        </section>
      ) : null}

      {faqEntries.length > 0 ? (
        <section aria-labelledby="plans-faq-title" className="page-container pb-20 sm:pb-28">
          <h2 id="plans-faq-title" className="mb-6 text-3xl font-semibold tracking-tight">
            {t("faqTitle")}
          </h2>
          <FaqAccordion entries={faqEntries} />
        </section>
      ) : null}
    </>
  );
}
