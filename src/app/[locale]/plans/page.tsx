import type { Metadata } from "next";
import { hasLocale } from "next-intl";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { notFound } from "next/navigation";
import { FaqAccordion } from "@/components/faq/faq-accordion";
import { SectionHeading } from "@/components/marketing/section-heading";
import { UnavailableNotice } from "@/components/marketing/unavailable-notice";
import { PlanPricing } from "@/components/plans/plan-pricing";
import { getFaqCategories } from "@/features/faq/queries";
import { getMainPlan } from "@/features/plans/queries";
import { routing } from "@/i18n/routing";
import { pageMetadata } from "@/lib/page-metadata";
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

  const [plan, faq] = await Promise.all([
    loadSafely("plans.main", () => getMainPlan(locale)),
    loadSafely("plans.faq", () => getFaqCategories(locale, { categorySlugs: ["plans-and-orders", "payment"] })),
  ]);
  const faqEntries = faq.ok ? faq.data.flatMap((category) => category.entries) : [];

  return (
    <>
      <section className="border-b floodlight">
        <div className="page-container py-14 sm:py-20">
          <SectionHeading as="h1" title={t("title")} description={t("subtitle")} />
          <div className="mt-10">
            {!plan.ok ? (
              <UnavailableNotice className="max-w-2xl" />
            ) : !plan.data ? (
              <p className="max-w-2xl rounded-2xl border border-dashed p-6 text-muted-foreground">{t("empty")}</p>
            ) : (
              <>
                <PlanPricing
                  plan={plan.data}
                  locale={locale}
                  requestedDuration={duration}
                  idPrefix="plans"
                  syncUrl
                  headingLevel="h2"
                />
                <div className="mt-6 space-y-1 text-[0.9375rem] text-muted-foreground">
                  <p>{t("pricesNote", { currency: env.DEFAULT_CURRENCY })}</p>
                  <p>{t("paymentNote")}</p>
                </div>
              </>
            )}
          </div>
        </div>
      </section>

      {faqEntries.length > 0 ? (
        <section aria-labelledby="plans-faq-title" className="page-container py-20 sm:py-24">
          <h2 id="plans-faq-title" className="mb-6 text-3xl font-bold tracking-tight">
            {t("faqTitle")}
          </h2>
          <FaqAccordion entries={faqEntries} />
        </section>
      ) : null}
    </>
  );
}
