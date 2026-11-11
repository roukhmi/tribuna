import type { Metadata } from "next";
import { hasLocale } from "next-intl";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { notFound } from "next/navigation";
import { FaqBrowser } from "@/components/faq/faq-browser";
import { CtaBand } from "@/components/marketing/cta-band";
import { SectionHeading } from "@/components/marketing/section-heading";
import { UnavailableNotice } from "@/components/marketing/unavailable-notice";
import { getFaqCategories } from "@/features/faq/queries";
import { routing } from "@/i18n/routing";
import { pageMetadata } from "@/lib/page-metadata";
import { loadSafely } from "@/server/safe-load";

export async function generateMetadata({ params }: PageProps<"/[locale]/faq">): Promise<Metadata> {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) return {};
  const t = await getTranslations({ locale, namespace: "Faq" });
  return pageMetadata({ locale, href: "/faq", title: t("metaTitle"), description: t("metaDescription") });
}

export default async function FaqPage({ params }: PageProps<"/[locale]/faq">) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  setRequestLocale(locale);
  const t = await getTranslations("Faq");
  const categories = await loadSafely("faq.list", () => getFaqCategories(locale));

  return (
    <>
      <section className="page-container py-14 sm:py-20">
        <SectionHeading as="h1" title={t("title")} description={t("subtitle")} />
        <div className="mt-12">
          {!categories.ok ? (
            <UnavailableNotice />
          ) : categories.data.length === 0 ? (
            <p className="rounded-2xl border border-dashed p-6 text-muted-foreground">{t("empty")}</p>
          ) : (
            <FaqBrowser categories={categories.data} />
          )}
        </div>
      </section>

      <CtaBand
        id="faq-still-title"
        title={t("stillTitle")}
        text={t("stillText")}
        cta={t("contactCta")}
        href="/contact"
      />
    </>
  );
}
