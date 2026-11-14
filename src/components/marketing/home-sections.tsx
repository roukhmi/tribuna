import { ArrowRight, Languages, ListChecks, ReceiptText } from "lucide-react";
import { getTranslations } from "next-intl/server";
import type { ReactNode } from "react";
import { FaqAccordion } from "@/components/faq/faq-accordion";
import { HeroCarousel, type HeroSlideView } from "@/components/home/hero-carousel";
import { ShowcaseRow } from "@/components/home/showcase-row";
import { PlanPricing } from "@/components/plans/plan-pricing";
import { buttonVariants } from "@/components/ui/button";
import { DEVICE_SCREENS, HERO_SLIDES, SHOWCASE_ROWS, WALL_POSTERS } from "@/config/media";
import type { FaqCategoryView } from "@/features/faq/queries";
import { enabledPaymentMethods } from "@/features/payments/server";
import { buildDurationOptions, type PlanView } from "@/features/plans/pricing";
import type { Locale } from "@/i18n/config";
import { getPathname, Link } from "@/i18n/navigation";
import { formatMoney } from "@/lib/money";
import { cn } from "@/lib/utils";
import type { Loaded } from "@/server/safe-load";
import { SectionHeading } from "./section-heading";
import { UnavailableNotice } from "./unavailable-notice";

const emphasis = { em: (chunks: ReactNode) => <em>{chunks}</em> };

const MARQUEE_KEYS = [
  "football",
  "basketball",
  "films",
  "durations",
  "noRenewal",
  "total",
  "tracking",
  "languages",
] as const;

/** The duration with the lowest monthly equivalent (the 12-month plan today), if prices loaded. */
function bestMonthly(plan: Loaded<PlanView | null>) {
  if (!plan.ok || !plan.data) return null;
  return buildDurationOptions(plan.data.prices).reduce<ReturnType<typeof buildDurationOptions>[number] | null>(
    (best, option) => (!best || option.monthlyAmount < best.monthlyAmount ? option : best),
    null,
  );
}

/** Rotating feature at the top: real prices and true facts over licensed footage. */
export async function Hero({ plan, locale }: { plan: Loaded<PlanView | null>; locale: Locale }) {
  const t = await getTranslations("Home.hero");
  const tPlans = await getTranslations("Plans");
  const tNav = await getTranslations("Nav");
  const best = bestMonthly(plan);
  const monthly = best ? formatMoney(best.monthlyAmount, best.currency, locale) : null;

  const facts = [t("facts.durations"), t("facts.noRenewal"), t("facts.languages")];
  const meta = monthly ? [t("facts.fromMonthly", { amount: monthly }), ...facts] : facts;
  const slides: HeroSlideView[] = HERO_SLIDES.map((slide) => ({
    key: slide.key,
    poster: slide.media.poster,
    video: "video" in slide.media ? slide.media.video : undefined,
    tag: t(`slides.${slide.key}.tag`),
    title: t.rich(`slides.${slide.key}.title`, emphasis),
    meta,
    text: t(`slides.${slide.key}.text`),
  }));

  return (
    <HeroCarousel
      heading={t("title")}
      slides={slides}
      priceChip={
        best && monthly
          ? {
              label: t("priceChip.from"),
              price: monthly,
              note: t("priceChip.note", {
                duration: tPlans("months", { count: best.months }),
                total: formatMoney(best.amount, best.currency, locale),
              }),
            }
          : null
      }
      labels={{
        carousel: t("carousel"),
        slides: slides.map((_, index) => t("slideLabel", { index: index + 1, total: slides.length })),
        pause: t("pause"),
        play: t("play"),
        seePlans: tNav("explorePlans"),
        howItWorks: tNav("howItWorks"),
      }}
    />
  );
}

/** Rows of pictures under the hero, overlapping its bottom edge. */
export async function ShowcaseRows() {
  const t = await getTranslations("Home.rows");
  return (
    <section aria-labelledby="rows-title" className="relative z-4 wide-container -mt-20">
      <h2 id="rows-title" className="sr-only">
        {t("title")}
      </h2>
      {SHOWCASE_ROWS.map((row) => {
        const title = t(`${row.key}.title`);
        return (
          <ShowcaseRow
            key={row.key}
            id={`row-${row.key}`}
            title={title}
            cards={row.cards.map((card) => ({
              key: card.key,
              // Every configured card has a caption in each language (tests/unit/home/showcase-texts.test.ts).
              caption: t(`${row.key}.cards.${card.key}` as Parameters<typeof t>[0]),
              poster: card.media.poster,
              video: "video" in card.media ? card.media.video : undefined,
            }))}
            labels={{
              region: t("region", { title }),
              previous: t("previous"),
              next: t("next"),
              included: t("included"),
            }}
          />
        );
      })}
    </section>
  );
}

/** A slow band of words between sections (decorative; everything it says is on the page). */
export async function Marquee() {
  const t = await getTranslations("Home");
  const words = MARQUEE_KEYS.map((key) => t(`marquee.${key}`));
  return (
    <div aria-hidden="true" className="overflow-hidden border-y bg-muted py-5.5">
      <div className="marquee-track gap-14">
        {[...words, ...words].map((word, index) => (
          <span
            key={index}
            className="flex items-center gap-14 display text-[1.875rem] leading-none font-extrabold whitespace-nowrap text-[#5c6675] after:text-lg after:text-primary after:content-['✦']"
          >
            {word}
          </span>
        ))}
      </div>
    </div>
  );
}

export async function PlansSection({ plan, locale }: { plan: Loaded<PlanView | null>; locale: Locale }) {
  const t = await getTranslations("Home.plans");
  const tPlans = await getTranslations("Plans");
  const paymentNote = enabledPaymentMethods().includes("bank_transfer") ? tPlans("paymentNote") : tPlans("paymentSoon");

  return (
    <section id="plans" aria-labelledby="plans-title" className="floodlight py-24 sm:py-28">
      <div className="wide-container">
        <SectionHeading
          id="plans-title"
          align="center"
          eyebrow={t("eyebrow")}
          title={t("title")}
          description={t("subtitle")}
        />
        <div className="mt-10">
          {!plan.ok ? (
            <UnavailableNotice className="mx-auto max-w-2xl" />
          ) : !plan.data ? (
            <p className="mx-auto max-w-2xl rounded-2xl border border-dashed p-6 text-center text-muted-foreground">
              {tPlans("empty")}
            </p>
          ) : (
            <PlanPricing plan={plan.data} locale={locale} idPrefix="home-plans" centered />
          )}
        </div>
        <p className="mt-7 flex items-center justify-center gap-3 text-center text-sm text-subtle">
          <span aria-hidden="true" className="size-2 shrink-0 rounded-full bg-gold" />
          {paymentNote}
        </p>
      </div>
    </section>
  );
}

export async function HowItWorks() {
  const t = await getTranslations("Home.steps");
  const payKey = enabledPaymentMethods().includes("bank_transfer") ? "pay" : "payGeneric";
  const steps = ["choose", payKey, "verify", "activate"] as const;

  return (
    <section id="how-it-works" aria-labelledby="steps-title" className="bg-muted py-24 sm:py-28">
      <div className="wide-container">
        <SectionHeading id="steps-title" eyebrow={t("eyebrow")} title={t("title")} />
        <div className="relative mt-14">
          {/* The line between the numbers fills in lime as the section scrolls into view. */}
          <div aria-hidden="true" className="absolute inset-x-[4%] top-[2.875rem] hidden h-0.5 bg-border lg:block">
            <div className="steps-bar h-full bg-primary" />
          </div>
          <ol className="grid gap-10 sm:grid-cols-2 lg:grid-cols-4 lg:gap-4.5">
            {steps.map((key, index) => (
              <li key={key} className="reveal relative px-1.5">
                <span
                  className={cn(
                    "relative z-1 mb-5.5 grid size-23 place-items-center rounded-full border-2 border-primary display text-[2.5rem] leading-none font-black",
                    index === steps.length - 1 ? "bg-primary text-primary-foreground" : "bg-background text-primary",
                  )}
                >
                  {String(index + 1).padStart(2, "0")}
                </span>
                <h3 className="mb-2 display text-[1.625rem] leading-[1.05] font-extrabold">{t(`${key}.title`)}</h3>
                <p className="text-[0.9375rem] leading-relaxed text-muted-foreground">{t(`${key}.text`)}</p>
              </li>
            ))}
          </ol>
        </div>
      </div>
    </section>
  );
}

/** What customers can count on, beside a TV and a phone playing the footage. */
export async function Promises() {
  const t = await getTranslations("Home.promises");
  const tRows = await getTranslations("Home.rows");
  const items = [
    { key: "price", Icon: ReceiptText },
    { key: "tracking", Icon: ListChecks },
    { key: "help", Icon: Languages },
  ] as const;

  return (
    <section aria-labelledby="promises-title" className="py-24 sm:py-28">
      <div className="wide-container grid items-center gap-16 lg:grid-cols-2 lg:gap-18">
        <div className="reveal">
          <SectionHeading id="promises-title" eyebrow={t("eyebrow")} title={t("title")} />
          <ul className="mt-9 grid gap-5.5">
            {items.map(({ key, Icon }) => (
              <li key={key} className="flex gap-4">
                <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-brand-soft text-primary">
                  <Icon aria-hidden="true" className="size-5.5" />
                </span>
                <div>
                  <h3 className="font-sans text-lg font-bold">{t(`${key}.title`)}</h3>
                  <p className="text-[0.9375rem] text-muted-foreground">{t(`${key}.text`)}</p>
                </div>
              </li>
            ))}
          </ul>
        </div>

        <div aria-hidden="true" className="reveal relative aspect-[4/3]">
          <div className="absolute top-0 left-0 aspect-[16/10] w-[86%] overflow-hidden rounded-[0.875rem] border-8 border-[#1d232c] bg-black shadow-[0_40px_80px_-20px_#000]">
            {DEVICE_SCREENS.tv.map((screen, index) => (
              <div
                key={screen.row}
                className="tv-screen"
                style={{ animationDelay: `${index * 4}s`, opacity: index === 0 ? 1 : 0 }}
              >
                {/* eslint-disable-next-line @next/next/no-img-element -- decorative screen */}
                <img src={screen.media.poster} alt="" loading="lazy" className="size-full object-cover" />
                <span className="absolute inset-0 bg-linear-to-t from-black/80 to-transparent to-60%" />
                <span className="absolute bottom-4.5 left-5 display text-[1.875rem] leading-none font-extrabold">
                  {tRows(`${screen.row}.title`)}
                </span>
              </div>
            ))}
          </div>
          <div className="phone-float absolute right-0 bottom-0 aspect-[9/19] w-[30%] overflow-hidden rounded-[1.625rem] border-6 border-[#1d232c] bg-black shadow-[0_30px_60px_-10px_#000]">
            {/* eslint-disable-next-line @next/next/no-img-element -- decorative screen */}
            <img src={DEVICE_SCREENS.phone.poster} alt="" loading="lazy" className="size-full object-cover" />
          </div>
        </div>
      </div>
    </section>
  );
}

export async function FaqPreview({ faq }: { faq: Loaded<FaqCategoryView[]> }) {
  const t = await getTranslations("Home.faq");
  const entries = faq.ok ? faq.data.flatMap((category) => category.entries).slice(0, 5) : [];
  if (faq.ok && entries.length === 0) return null;

  return (
    <section aria-labelledby="faq-title" className="bg-muted py-24 sm:py-28">
      <div className="wide-container">
        <SectionHeading id="faq-title" align="center" eyebrow={t("eyebrow")} title={t("title")} />
        <div className="mx-auto mt-11 max-w-[56.25rem]">
          {faq.ok ? <FaqAccordion entries={entries} size="large" /> : <UnavailableNotice />}
        </div>
        <div className="mt-8 flex justify-center">
          <Link href="/faq" className={buttonVariants({ variant: "outline", size: "lg" })}>
            {t("cta")}
            <ArrowRight aria-hidden="true" />
          </Link>
        </div>
      </div>
    </section>
  );
}

/** Closing call to action over a drifting wall of pictures: the email starts the sign-up. */
export async function ClosingCta({ locale }: { locale: Locale }) {
  const t = await getTranslations("Home.cta");
  const tAuth = await getTranslations("Auth.fields");
  const posters = Array.from({ length: 40 }, (_, index) => WALL_POSTERS[index % WALL_POSTERS.length]);

  return (
    <section aria-labelledby="cta-title" className="relative overflow-hidden py-30 text-center">
      <div
        aria-hidden="true"
        className="cta-wall absolute -inset-[10%] grid grid-cols-5 gap-2.5 opacity-28 sm:grid-cols-8"
      >
        {posters.map((poster, index) => (
          // eslint-disable-next-line @next/next/no-img-element -- decorative wall
          <img key={index} src={poster} alt="" loading="lazy" className="aspect-[2/3] rounded-xl object-cover" />
        ))}
      </div>
      <div
        aria-hidden="true"
        className="absolute inset-0 bg-[radial-gradient(50%_60%_at_50%_50%,rgb(7_9_12/0.75),var(--background)_85%)]"
      />
      <div className="relative z-2 wide-container">
        <SectionHeading id="cta-title" align="center" title={t("title")} description={t("text")} />
        <form
          action={getPathname({ href: "/sign-up", locale })}
          method="get"
          className="reveal mx-auto mt-8.5 flex max-w-[38.75rem] flex-col gap-2 rounded-[0.875rem] border border-white/14 bg-card/85 p-2 backdrop-blur-md transition-[border-color,box-shadow] focus-within:border-primary focus-within:shadow-[0_0_0_4px_rgb(200_240_49/0.15)] sm:flex-row"
        >
          <label htmlFor="cta-email" className="sr-only">
            {t("emailLabel")}
          </label>
          <input
            id="cta-email"
            name="email"
            type="email"
            autoComplete="email"
            inputMode="email"
            placeholder={tAuth("email")}
            className="min-h-14 min-w-0 flex-1 bg-transparent px-4 text-[1.0625rem] font-medium text-foreground outline-none placeholder:text-subtle"
          />
          <button type="submit" className={buttonVariants({ size: "xl" })}>
            {t("start")}
            <ArrowRight aria-hidden="true" />
          </button>
        </form>
      </div>
    </section>
  );
}
