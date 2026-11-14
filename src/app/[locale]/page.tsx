import type { Metadata } from "next";
import { hasLocale } from "next-intl";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { headers } from "next/headers";
import { notFound } from "next/navigation";
import { IntroSplash } from "@/components/home/intro-splash";
import {
  ClosingCta,
  FaqPreview,
  Hero,
  HowItWorks,
  Marquee,
  PlansSection,
  Promises,
  ShowcaseRows,
} from "@/components/marketing/home-sections";
import { JsonLd } from "@/components/seo/json-ld";
import { brand } from "@/config/brand";
import { getFaqCategories } from "@/features/faq/queries";
import { getMainPlan } from "@/features/plans/queries";
import { locales } from "@/i18n/config";
import { routing } from "@/i18n/routing";
import { pageMetadata } from "@/lib/page-metadata";
import { env } from "@/server/env";
import { loadSafely } from "@/server/safe-load";

export async function generateMetadata({ params }: PageProps<"/[locale]">): Promise<Metadata> {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) return {};
  const t = await getTranslations({ locale, namespace: "Metadata" });
  return pageMetadata({ locale, href: "/", description: t("description") });
}

export default async function HomePage({ params }: PageProps<"/[locale]">) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  setRequestLocale(locale);

  const [plans, faq] = await Promise.all([
    loadSafely("home.plans", () => getMainPlan(locale)),
    loadSafely("home.faq", () => getFaqCategories(locale, { limitPerCategory: 2 })),
  ]);
  const nonce = (await headers()).get("x-nonce") ?? undefined;

  return (
    <>
      <JsonLd
        nonce={nonce}
        data={{
          "@context": "https://schema.org",
          "@graph": [
            { "@type": "Organization", name: brand.legalName, url: env.APP_URL, logo: `${env.APP_URL}/icon.svg` },
            { "@type": "WebSite", name: brand.name, url: env.APP_URL, inLanguage: [...locales] },
          ],
        }}
      />
      <IntroSplash nonce={nonce} />
      <Hero plan={plans} locale={locale} />
      <ShowcaseRows />
      <Marquee />
      <PlansSection plan={plans} locale={locale} />
      <HowItWorks />
      <Promises />
      <FaqPreview faq={faq} />
      <ClosingCta locale={locale} />
    </>
  );
}
