import {
  ArrowRight,
  BadgeCheck,
  Banknote,
  LayoutList,
  Languages,
  LockKeyhole,
  MessagesSquare,
  MonitorSmartphone,
  ReceiptText,
  ShieldCheck,
  TicketCheck,
  Tv,
  type LucideIcon,
} from "lucide-react";
import { getTranslations } from "next-intl/server";
import { FaqAccordion } from "@/components/faq/faq-accordion";
import { PlanCard } from "@/components/plans/plan-card";
import { buttonVariants } from "@/components/ui/button";
import type { FaqCategoryView } from "@/features/faq/queries";
import { availableDurations, type PlanView } from "@/features/plans/pricing";
import type { Locale } from "@/i18n/config";
import { Link } from "@/i18n/navigation";
import { cn } from "@/lib/utils";
import type { Loaded } from "@/server/safe-load";
import { HeroVisual } from "./hero-visual";
import { SectionHeading } from "./section-heading";
import { UnavailableNotice } from "./unavailable-notice";

/** Arrow that points "forward" in both reading directions. */
const forwardIcon = "size-5 rtl:-scale-x-100";

export async function Hero() {
  const t = await getTranslations("Home.hero");
  const trust: Array<{ icon: LucideIcon; label: string }> = [
    { icon: ShieldCheck, label: t("trust.payments") },
    { icon: Languages, label: t("trust.languages") },
    { icon: ReceiptText, label: t("trust.fees") },
  ];

  return (
    <section className="relative overflow-hidden">
      <div className="page-container grid items-center gap-12 py-14 sm:py-20 lg:grid-cols-[1.05fr_1fr] lg:gap-16 lg:py-24">
        <div className="animate-in duration-700 fade-in slide-in-from-bottom-3">
          <p className="text-sm font-semibold tracking-wide text-brand-text">{t("eyebrow")}</p>
          <h1 className="mt-4 text-4xl leading-[1.1] font-semibold tracking-tight sm:text-5xl lg:text-6xl">
            {t("title")}
          </h1>
          <p className="mt-6 max-w-xl text-lg leading-relaxed text-muted-foreground sm:text-xl">{t("description")}</p>
          <div className="mt-9 flex flex-col gap-3 sm:flex-row">
            <Link href="/plans" className={buttonVariants({ size: "xl" })}>
              {t("primaryCta")}
              <ArrowRight aria-hidden="true" className={forwardIcon} />
            </Link>
            <Link href="/contact" className={buttonVariants({ size: "xl", variant: "outline" })}>
              {t("secondaryCta")}
            </Link>
          </div>
          <ul className="mt-10 flex flex-wrap gap-x-6 gap-y-3">
            {trust.map(({ icon: Icon, label }) => (
              <li key={label} className="flex items-center gap-2 text-[0.9375rem] font-medium text-muted-foreground">
                <Icon aria-hidden="true" className="size-5 text-brand-text" />
                {label}
              </li>
            ))}
          </ul>
        </div>
        <div className="animate-in delay-150 duration-700 fade-in">
          <HeroVisual />
        </div>
      </div>
    </section>
  );
}

export async function Benefits() {
  const t = await getTranslations("Home.benefits");
  const items = [
    { key: "prices", icon: ReceiptText },
    { key: "payment", icon: ShieldCheck },
    { key: "tracking", icon: TicketCheck },
    { key: "language", icon: MessagesSquare },
    { key: "devices", icon: MonitorSmartphone },
    { key: "privacy", icon: LockKeyhole },
  ] as const satisfies ReadonlyArray<{ key: string; icon: LucideIcon }>;

  return (
    <section aria-labelledby="benefits-title" className="border-y bg-card/60">
      <div className="page-container py-16 sm:py-24">
        <SectionHeading id="benefits-title" title={t("title")} description={t("subtitle")} align="center" />
        <ul className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {items.map(({ key, icon: Icon }) => (
            <li key={key} className="rounded-2xl border bg-card p-6">
              <span className="grid size-12 place-items-center rounded-xl bg-brand-soft text-brand-text">
                <Icon aria-hidden="true" className="size-6" />
              </span>
              <h3 className="mt-5 text-xl font-semibold">{t(`items.${key}.title`)}</h3>
              <p className="mt-2 leading-relaxed text-muted-foreground">{t(`items.${key}.text`)}</p>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

export async function PlansPreview({ plans, locale }: { plans: Loaded<PlanView[]>; locale: Locale }) {
  const t = await getTranslations("Home.plans");
  const tPlans = await getTranslations("Plans");
  const months = plans.ok ? availableDurations(plans.data)[0] : undefined;

  return (
    <section aria-labelledby="plans-title" className="page-container py-16 sm:py-24">
      <div className="flex flex-col gap-6 sm:flex-row sm:items-end sm:justify-between">
        <SectionHeading
          id="plans-title"
          title={t("title")}
          description={months ? t("subtitle", { duration: tPlans("months", { count: months }) }) : undefined}
        />
        <Link href="/plans" className={cn(buttonVariants({ variant: "outline", size: "lg" }), "shrink-0")}>
          {t("cta")}
          <ArrowRight aria-hidden="true" className={forwardIcon} />
        </Link>
      </div>
      <div className="mt-10">
        {!plans.ok ? (
          <UnavailableNotice />
        ) : plans.data.length === 0 || !months ? (
          <p className="rounded-2xl border border-dashed p-6 text-muted-foreground">{tPlans("empty")}</p>
        ) : (
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {plans.data.slice(0, 3).map((plan) => (
              <PlanCard key={plan.id} plan={plan} months={months} locale={locale} compact />
            ))}
          </div>
        )}
      </div>
    </section>
  );
}

export async function HowItWorks() {
  const t = await getTranslations("Home.steps");
  const steps = [
    { key: "choose", icon: LayoutList },
    { key: "pay", icon: Banknote },
    { key: "activate", icon: BadgeCheck },
    { key: "enjoy", icon: Tv },
  ] as const satisfies ReadonlyArray<{ key: string; icon: LucideIcon }>;

  return (
    <section id="how-it-works" aria-labelledby="steps-title" className="border-y bg-card/60">
      <div className="page-container py-16 sm:py-24">
        <SectionHeading id="steps-title" title={t("title")} description={t("subtitle")} align="center" />
        <ol className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {steps.map(({ key, icon: Icon }, index) => (
            <li key={key} className="relative rounded-2xl border bg-card p-6">
              <div className="flex items-center justify-between">
                <span className="grid size-11 place-items-center rounded-full bg-primary text-lg font-semibold text-primary-foreground tabular-nums">
                  {index + 1}
                </span>
                <Icon aria-hidden="true" className="size-6 text-brand-text" />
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

export async function FaqPreview({ faq }: { faq: Loaded<FaqCategoryView[]> }) {
  const t = await getTranslations("Home.faq");
  const entries = faq.ok ? faq.data.flatMap((category) => category.entries).slice(0, 5) : [];
  if (faq.ok && entries.length === 0) return null;

  return (
    <section aria-labelledby="faq-title" className="page-container py-16 sm:py-24">
      <div className="grid gap-10 lg:grid-cols-[1fr_1.6fr] lg:gap-16">
        <div className="space-y-6">
          <SectionHeading id="faq-title" title={t("title")} description={t("subtitle")} />
          <Link href="/faq" className={buttonVariants({ variant: "outline", size: "lg" })}>
            {t("cta")}
            <ArrowRight aria-hidden="true" className={forwardIcon} />
          </Link>
        </div>
        {faq.ok ? <FaqAccordion entries={entries} /> : <UnavailableNotice />}
      </div>
    </section>
  );
}

export async function SupportBand() {
  const t = await getTranslations("Home.support");
  return (
    <section aria-labelledby="support-title" className="page-container pb-20 sm:pb-28">
      <div className="flex flex-col items-start gap-6 rounded-3xl bg-brand-soft p-8 sm:p-12 lg:flex-row lg:items-center lg:justify-between">
        <div className="max-w-2xl space-y-3">
          <h2 id="support-title" className="text-3xl font-semibold tracking-tight">
            {t("title")}
          </h2>
          <p className="text-lg leading-relaxed text-muted-foreground">{t("text")}</p>
        </div>
        <Link href="/contact" className={cn(buttonVariants({ size: "xl" }), "shrink-0")}>
          {t("cta")}
        </Link>
      </div>
    </section>
  );
}
