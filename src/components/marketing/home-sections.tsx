import { ArrowRight, Check } from "lucide-react";
import { getTranslations } from "next-intl/server";
import { FaqAccordion } from "@/components/faq/faq-accordion";
import { PlanPricing } from "@/components/plans/plan-pricing";
import { CinematicHero } from "@/components/showcase/cinematic-hero";
import { ContentRows } from "@/components/showcase/content-rows";
import { buttonVariants } from "@/components/ui/button";
import { CONTENT_ROWS } from "@/config/media";
import type { FaqCategoryView } from "@/features/faq/queries";
import type { PlanView } from "@/features/plans/pricing";
import type { Locale } from "@/i18n/config";
import { Link } from "@/i18n/navigation";
import { cn } from "@/lib/utils";
import type { Loaded } from "@/server/safe-load";
import { CtaBand } from "./cta-band";
import { SectionHeading } from "./section-heading";
import { UnavailableNotice } from "./unavailable-notice";

export async function Hero() {
  const t = await getTranslations("Home.hero");
  const points = [t("points.price"), t("points.renewal"), t("points.tracking")];

  // The hero is always dark (it sits on a video), so its text uses fixed light colours.
  return (
    <CinematicHero>
      <h1 className="text-4xl leading-[1.05] font-bold tracking-tight text-balance sm:text-5xl lg:text-6xl">
        {t("title")}
      </h1>
      <p className="mt-5 max-w-xl text-lg leading-relaxed text-white/85 sm:text-xl">{t("description")}</p>
      <div className="mt-8 flex flex-col gap-3 sm:flex-row">
        <Link href="/plans" className={buttonVariants({ size: "xl" })}>
          {t("primaryCta")}
          <ArrowRight aria-hidden="true" className="size-5" />
        </Link>
        <Link
          href={{ pathname: "/", hash: "how-it-works" }}
          className={cn(
            buttonVariants({ size: "xl", variant: "ghost" }),
            "border border-white/30 bg-white/10 text-white backdrop-blur-sm hover:bg-white/20 hover:text-white",
          )}
        >
          {t("secondaryCta")}
        </Link>
      </div>
      <ul className="mt-8 flex flex-col gap-2.5 sm:flex-row sm:flex-wrap sm:gap-x-6">
        {points.map((point) => (
          <li key={point} className="flex items-center gap-2 text-[0.9375rem] font-medium text-white/85">
            <Check aria-hidden="true" className="size-4 shrink-0 text-primary" />
            {point}
          </li>
        ))}
      </ul>
    </CinematicHero>
  );
}

/** "Sport and cinema": streaming-style rows of video tiles (football, basketball, cinema and series). */
export async function WatchSection() {
  const t = await getTranslations("Home.rows");
  const rows = CONTENT_ROWS.map((row) => ({
    key: row.key,
    light: row.light,
    title: t(`${row.key}.title`),
    tiles: row.tiles.map((tile) => ({
      ...tile,
      // Each row's tile keys are typed by its own message namespace.
      title: t(`${row.key}.tiles.${tile.key}` as Parameters<typeof t>[0]),
    })),
  }));

  return (
    <section aria-labelledby="watch-title" className="page-container pt-16 sm:pt-24">
      <SectionHeading id="watch-title" title={t("title")} description={t("subtitle")} />
      <div className="mt-8">
        <ContentRows rows={rows} />
      </div>
    </section>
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
