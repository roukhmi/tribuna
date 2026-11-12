import { ArrowRight } from "lucide-react";
import { getTranslations } from "next-intl/server";
import { FaqAccordion } from "@/components/faq/faq-accordion";
import { PlanPricing } from "@/components/plans/plan-pricing";
import { PosterWallHero } from "@/components/showcase/poster-wall-hero";
import { buttonVariants } from "@/components/ui/button";
import type { FaqCategoryView } from "@/features/faq/queries";
import type { PlanView } from "@/features/plans/pricing";
import type { Locale } from "@/i18n/config";
import { getPathname, Link } from "@/i18n/navigation";
import { formatMoney } from "@/lib/money";
import { cn } from "@/lib/utils";
import type { Loaded } from "@/server/safe-load";
import { CtaBand } from "./cta-band";
import { SectionHeading } from "./section-heading";
import { UnavailableNotice } from "./unavailable-notice";

/**
 * The hero: headline, the lowest real price, and an email field that starts the
 * sign-up (a plain GET form, so it works without JavaScript), over the picture wall.
 */
export async function Hero({ plan, locale }: { plan: Loaded<PlanView | null>; locale: Locale }) {
  const t = await getTranslations("Home.hero");
  const tAuth = await getTranslations("Auth.fields");
  const cheapest =
    plan.ok && plan.data
      ? plan.data.prices.reduce<PlanView["prices"][number] | null>(
          (lowest, price) => (!lowest || price.amount < lowest.amount ? price : lowest),
          null,
        )
      : null;

  // Always dark (it sits on the picture wall), so the text uses fixed light colours.
  return (
    <PosterWallHero>
      <h1 className="max-w-4xl text-4xl leading-[1.05] font-extrabold tracking-tight text-balance sm:text-6xl lg:text-7xl">
        {t("title")}
      </h1>
      <p className="mt-5 text-xl font-semibold text-white sm:text-2xl">
        {cheapest ? t("offer", { price: formatMoney(cheapest.amount, cheapest.currency, locale) }) : t("offerNoPrice")}
      </p>
      <p className="mt-8 max-w-2xl text-lg text-white/85">{t("ready")}</p>
      <form
        action={getPathname({ href: "/sign-up", locale })}
        method="get"
        className="mt-4 flex w-full max-w-2xl flex-col gap-3 sm:flex-row"
      >
        <label htmlFor="hero-email" className="sr-only">
          {t("emailLabel")}
        </label>
        <input
          id="hero-email"
          name="email"
          type="email"
          autoComplete="email"
          inputMode="email"
          placeholder={tAuth("email")}
          className="h-14 w-full min-w-0 rounded-xl border border-white/45 bg-black/55 px-5 text-lg text-white backdrop-blur-sm outline-none placeholder:text-white/70 focus-visible:border-white focus-visible:ring-3 focus-visible:ring-white/40 sm:w-auto sm:flex-1"
        />
        <button type="submit" className={cn(buttonVariants({ size: "xl" }), "h-14 shrink-0 text-xl")}>
          {t("start")}
          <ArrowRight aria-hidden="true" className="size-6" />
        </button>
      </form>
      <Link
        href="/plans"
        className="mt-6 inline-flex min-h-11 items-center gap-2 font-semibold text-white underline-offset-4 hover:underline"
      >
        {t("plansCta")}
        <ArrowRight aria-hidden="true" className="size-4" />
      </Link>
    </PosterWallHero>
  );
}

export async function PlansSection({ plan, locale }: { plan: Loaded<PlanView | null>; locale: Locale }) {
  const t = await getTranslations("Home.plans");
  const tPlans = await getTranslations("Plans");

  return (
    <section id="plans" aria-labelledby="plans-title" className="page-container py-20 sm:py-28">
      <div className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
        <SectionHeading id="plans-title" title={t("title")} description={t("subtitle")} />
        <Link
          href="/plans"
          className={cn(buttonVariants({ variant: "ghost" }), "-ms-3 self-start text-brand-text sm:ms-0 sm:self-auto")}
        >
          {t("cta")}
          <ArrowRight aria-hidden="true" className="size-5" />
        </Link>
      </div>
      <div className="mt-10">
        {!plan.ok ? (
          <UnavailableNotice />
        ) : !plan.data ? (
          <p className="rounded-2xl border border-dashed p-6 text-muted-foreground">{tPlans("empty")}</p>
        ) : (
          <>
            <PlanPricing plan={plan.data} locale={locale} idPrefix="home-plans" />
            <p className="mt-6 text-[0.9375rem] text-muted-foreground">{tPlans("paymentNote")}</p>
          </>
        )}
      </div>
    </section>
  );
}

export async function HowItWorks() {
  const t = await getTranslations("Home.steps");
  const steps = ["choose", "pay", "verify", "activate"] as const;

  return (
    <section id="how-it-works" aria-labelledby="steps-title" className="border-y bg-card/50">
      <div className="page-container py-20 sm:py-28">
        <SectionHeading id="steps-title" title={t("title")} description={t("subtitle")} />
        <ol className="mt-12 grid gap-10 sm:grid-cols-2 lg:grid-cols-4 lg:gap-6">
          {steps.map((key, index) => (
            <li key={key} className="reveal">
              <div className="flex items-center gap-4">
                <span className="grid size-11 shrink-0 place-items-center rounded-full border-2 border-primary text-lg font-bold text-brand-text tabular-nums">
                  {index + 1}
                </span>
                {index < steps.length - 1 ? (
                  <span
                    aria-hidden="true"
                    className="hidden h-0.5 flex-1 rounded-full bg-linear-to-r from-primary/70 to-transparent lg:block"
                  />
                ) : null}
              </div>
              <h3 className="mt-5 text-xl font-semibold">{t(`${key}.title`)}</h3>
              <p className="mt-2 leading-relaxed text-muted-foreground">{t(`${key}.text`)}</p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}

export async function Promises() {
  const t = await getTranslations("Home.promises");
  // Each promise has its own light: value (amber), tracking (blue, like order updates), help (green).
  const items = [
    { key: "price", light: "[--shade:var(--light-amber)]" },
    { key: "tracking", light: "[--shade:var(--light-court)]" },
    { key: "help", light: "[--shade:var(--light-pitch)]" },
  ] as const;

  return (
    <section aria-labelledby="promises-title" className="page-container py-20 sm:py-28">
      <SectionHeading id="promises-title" title={t("title")} />
      <ul className="mt-10 grid gap-5 md:grid-cols-3">
        {items.map(({ key, light }) => (
          <li key={key} className={cn("reveal rounded-3xl border bg-card shade p-6 [--shade-at:0%_0%] sm:p-7", light)}>
            <h3 className="text-xl font-semibold">{t(`${key}.title`)}</h3>
            <p className="mt-3 leading-relaxed text-muted-foreground">{t(`${key}.text`)}</p>
          </li>
        ))}
      </ul>
    </section>
  );
}

export async function FaqPreview({ faq }: { faq: Loaded<FaqCategoryView[]> }) {
  const t = await getTranslations("Home.faq");
  const entries = faq.ok ? faq.data.flatMap((category) => category.entries).slice(0, 5) : [];
  if (faq.ok && entries.length === 0) return null;

  return (
    <section aria-labelledby="faq-title" className="border-t">
      <div className="page-container grid gap-10 py-20 sm:py-28 lg:grid-cols-[1fr_1.6fr] lg:gap-16">
        <div className="space-y-6">
          <SectionHeading id="faq-title" title={t("title")} description={t("subtitle")} />
          <Link href="/faq" className={buttonVariants({ variant: "outline", size: "lg" })}>
            {t("cta")}
            <ArrowRight aria-hidden="true" className="size-5" />
          </Link>
        </div>
        {faq.ok ? <FaqAccordion entries={entries} /> : <UnavailableNotice />}
      </div>
    </section>
  );
}

export async function SupportBand() {
  const t = await getTranslations("Home.support");
  return <CtaBand id="support-title" title={t("title")} text={t("text")} cta={t("cta")} href="/contact" />;
}
