import { Clock, Languages, Mail, MessageCircle } from "lucide-react";
import type { Metadata } from "next";
import { hasLocale } from "next-intl";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { notFound } from "next/navigation";
import { ContactForm } from "@/components/contact/contact-form";
import { SectionHeading } from "@/components/marketing/section-heading";
import { buttonVariants } from "@/components/ui/button";
import { resolveDuration } from "@/features/plans/pricing";
import { getPublicPlans } from "@/features/plans/queries";
import { routing } from "@/i18n/routing";
import { pageMetadata } from "@/lib/page-metadata";
import { cn } from "@/lib/utils";
import { whatsappLink } from "@/lib/whatsapp";
import { loadSafely } from "@/server/safe-load";
import { getSupportChannels } from "@/server/support-channels";

export async function generateMetadata({ params }: PageProps<"/[locale]/contact">): Promise<Metadata> {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) return {};
  const t = await getTranslations({ locale, namespace: "Contact" });
  return pageMetadata({ locale, href: "/contact", title: t("metaTitle"), description: t("metaDescription") });
}

const first = (value: string | string[] | undefined) => (Array.isArray(value) ? value[0] : value);

export default async function ContactPage({ params, searchParams }: PageProps<"/[locale]/contact">) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  setRequestLocale(locale);
  const t = await getTranslations("Contact");
  const tPlans = await getTranslations("Plans");
  const query = await searchParams;

  // "Order this plan" from the plans page arrives here with ?plan=<slug>&duration=<months>.
  let defaults: { topic?: "ORDER"; message?: string } | undefined;
  const planSlug = first(query.plan);
  if (planSlug) {
    const plans = await loadSafely("contact.plan", () => getPublicPlans(locale));
    const plan = plans.ok ? plans.data.find((item) => item.slug === planSlug) : undefined;
    const months = plan
      ? resolveDuration(
          plan.prices.map((price) => price.durationMonths),
          first(query.duration),
        )
      : null;
    if (plan && months) {
      defaults = {
        topic: "ORDER",
        message: t("prefill", { plan: plan.name, duration: tPlans("months", { count: months }) }),
      };
    }
  }

  const channels = getSupportChannels();
  const cardClass = "flex items-start gap-4 rounded-2xl border bg-card p-5";

  return (
    <section className="page-container py-14 sm:py-20">
      <SectionHeading as="h1" title={t("title")} description={t("subtitle")} />

      <div className="mt-12 grid gap-10 lg:grid-cols-[1.6fr_1fr] lg:gap-14">
        <div className="rounded-3xl border bg-card p-6 sm:p-8">
          <ContactForm locale={locale} defaults={defaults} />
        </div>

        <aside aria-labelledby="channels-title" className="space-y-4">
          <h2 id="channels-title" className="text-xl font-semibold">
            {t("channels.title")}
          </h2>
          <div className={cardClass}>
            <Languages aria-hidden="true" className="mt-0.5 size-5 shrink-0 text-brand-text" />
            <p>{t("channels.languages")}</p>
          </div>
          {channels.responseHours ? (
            <div className={cardClass}>
              <Clock aria-hidden="true" className="mt-0.5 size-5 shrink-0 text-brand-text" />
              <p>{t("channels.responseTime", { hours: channels.responseHours })}</p>
            </div>
          ) : null}
          {channels.email ? (
            <div className={cardClass}>
              <Mail aria-hidden="true" className="mt-0.5 size-5 shrink-0 text-brand-text" />
              <div>
                <p className="font-semibold">{t("channels.email")}</p>
                <a
                  href={`mailto:${channels.email}`}
                  dir="ltr"
                  className="text-brand-text underline-offset-4 hover:underline"
                >
                  {channels.email}
                </a>
              </div>
            </div>
          ) : null}
          {channels.whatsappNumber ? (
            <div className={cn(cardClass, "flex-col")}>
              <div className="flex items-start gap-4">
                <MessageCircle aria-hidden="true" className="mt-0.5 size-5 shrink-0 text-brand-text" />
                <p className="font-semibold">{t("channels.whatsapp")}</p>
              </div>
              <a
                href={whatsappLink(channels.whatsappNumber, t("channels.whatsappText"))}
                target="_blank"
                rel="noopener noreferrer"
                className={cn(buttonVariants({ variant: "outline" }), "w-full")}
              >
                {t("channels.whatsappCta")}
              </a>
            </div>
          ) : null}
        </aside>
      </div>
    </section>
  );
}
