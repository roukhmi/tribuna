import { randomUUID } from "node:crypto";
import type { Metadata } from "next";
import { hasLocale } from "next-intl";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { notFound } from "next/navigation";
import { CheckoutForm, type CheckoutOption } from "@/components/checkout/checkout-form";
import { SectionHeading } from "@/components/marketing/section-heading";
import { buttonVariants } from "@/components/ui/button";
import { UnavailableNotice } from "@/components/marketing/unavailable-notice";
import { enabledPaymentMethods } from "@/features/payments/server";
import { buildDurationOptions, resolveDuration } from "@/features/plans/pricing";
import { getMainPlan } from "@/features/plans/queries";
import { Link } from "@/i18n/navigation";
import { routing } from "@/i18n/routing";
import { formatMoney } from "@/lib/money";
import { NO_INDEX } from "@/lib/no-index";
import { loadSafely } from "@/server/safe-load";
import { requireSession } from "@/server/session";

export async function generateMetadata({ params }: PageProps<"/[locale]/checkout">): Promise<Metadata> {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) return {};
  const t = await getTranslations({ locale, namespace: "Checkout" });
  return { title: t("metaTitle"), robots: NO_INDEX };
}

export default async function CheckoutPage({ params, searchParams }: PageProps<"/[locale]/checkout">) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  setRequestLocale(locale);
  const { duration } = await searchParams;
  const requested = Array.isArray(duration) ? duration[0] : duration;

  // No payment method set up yet: say so before asking anyone to sign in.
  if (enabledPaymentMethods().length === 0) {
    const tPaused = await getTranslations("Checkout.paused");
    return (
      <section className="page-container py-12 sm:py-16">
        <SectionHeading as="h1" title={tPaused("title")} description={tPaused("text")} />
        <Link href="/contact" className={buttonVariants({ size: "lg", className: "mt-8" })}>
          {tPaused("contact")}
        </Link>
      </section>
    );
  }

  const session = await requireSession(locale, requested ? `/checkout?duration=${requested}` : "/checkout");

  const t = await getTranslations("Checkout");
  const tPlans = await getTranslations("Plans");
  const plan = await loadSafely("checkout.plan", () => getMainPlan(locale));
  const options = plan.ok && plan.data ? buildDurationOptions(plan.data.prices) : [];
  const initialMonths = resolveDuration(options, requested);

  const views: CheckoutOption[] = options.map((option) => {
    const monthly = formatMoney(option.monthlyAmount, option.currency, locale);
    return {
      months: option.months,
      durationLabel: tPlans("months", { count: option.months }),
      price: formatMoney(option.amount, option.currency, locale),
      monthly:
        option.months === 1 ? tPlans("perMonthExact", { amount: monthly }) : tPlans("perMonth", { amount: monthly }),
      saving: option.savingRatio === null ? null : tPlans("saving", { percent: option.savingRatio }),
    };
  });

  return (
    <section className="page-container py-12 sm:py-16">
      <SectionHeading as="h1" title={t("title")} description={t("subtitle")} />
      <div className="mt-10">
        {!plan.ok ? (
          <UnavailableNotice className="max-w-2xl" />
        ) : !plan.data || initialMonths === null ? (
          <p className="max-w-2xl rounded-2xl border border-dashed p-6 text-muted-foreground">{tPlans("empty")}</p>
        ) : (
          <CheckoutForm
            locale={locale}
            planName={plan.data.name}
            options={views}
            initialMonths={initialMonths}
            checkoutToken={randomUUID()}
            bankTransferEnabled={enabledPaymentMethods().includes("bank_transfer")}
            customer={{ name: session.user.name, email: session.user.email }}
          />
        )}
      </div>
    </section>
  );
}
