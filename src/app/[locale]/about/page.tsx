import type { Metadata } from "next";
import { hasLocale } from "next-intl";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { notFound } from "next/navigation";
import { CtaBand } from "@/components/marketing/cta-band";
import { SectionHeading } from "@/components/marketing/section-heading";
import { routing } from "@/i18n/routing";
import { pageMetadata } from "@/lib/page-metadata";
import { cn } from "@/lib/utils";

export async function generateMetadata({ params }: PageProps<"/[locale]/about">): Promise<Metadata> {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) return {};
  const t = await getTranslations({ locale, namespace: "About" });
  return pageMetadata({ locale, href: "/about", title: t("metaTitle"), description: t("metaDescription") });
}

export default async function AboutPage({ params }: PageProps<"/[locale]/about">) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  setRequestLocale(locale);
  const t = await getTranslations("About");
  const values = [
    { key: "transparency", light: "[--shade:var(--light-amber)]" },
    { key: "reliability", light: "[--shade:var(--light-court)]" },
    { key: "respect", light: "[--shade:var(--light-pitch)]" },
  ] as const;

  return (
    <>
      <section className="border-b floodlight">
        <div className="page-container py-14 sm:py-20">
          <SectionHeading as="h1" title={t("title")} description={t("intro")} />
        </div>
      </section>

      <section aria-labelledby="values-title" className="page-container py-20 sm:py-24">
        <h2 id="values-title" className="text-3xl font-bold tracking-tight sm:text-4xl">
          {t("valuesTitle")}
        </h2>
        <ul className="mt-10 grid gap-5 md:grid-cols-3">
          {values.map(({ key, light }) => (
            <li
              key={key}
              className={cn("reveal rounded-3xl border bg-card shade p-6 [--shade-at:0%_0%] sm:p-7", light)}
            >
              <h3 className="text-xl font-semibold">{t(`values.${key}.title`)}</h3>
              <p className="mt-3 leading-relaxed text-muted-foreground">{t(`values.${key}.text`)}</p>
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="how-title" className="border-y bg-card/50">
        <div className="page-container grid gap-10 py-20 sm:py-24 lg:grid-cols-2 lg:gap-16">
          <h2 id="how-title" className="text-3xl font-bold tracking-tight sm:text-4xl">
            {t("howTitle")}
          </h2>
          <div className="space-y-5 text-lg leading-relaxed text-muted-foreground">
            <p>{t("how1")}</p>
            <p>{t("how2")}</p>
          </div>
        </div>
      </section>

      <div className="pt-20 sm:pt-24">
        <CtaBand id="about-cta-title" title={t("ctaTitle")} cta={t("cta")} href="/contact" />
      </div>
    </>
  );
}
