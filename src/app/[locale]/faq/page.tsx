import type { Metadata } from "next";
import { hasLocale } from "next-intl";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { notFound } from "next/navigation";
import { FaqBrowser } from "@/components/faq/faq-browser";
import { SectionHeading } from "@/components/marketing/section-heading";
import { UnavailableNotice } from "@/components/marketing/unavailable-notice";
import { buttonVariants } from "@/components/ui/button";
import { getFaqCategories } from "@/features/faq/queries";
import { Link } from "@/i18n/navigation";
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

      <section className="page-container pb-20 sm:pb-28">
        <div className="flex flex-col items-start gap-6 rounded-3xl bg-brand-soft p-8 sm:p-12 lg:flex-row lg:items-center lg:justify-between">
          <div className="max-w-xl space-y-2">
            <h2 className="text-2xl font-semibold tracking-tight">{t("stillTitle")}</h2>
            <p className="text-lg text-muted-foreground">{t("stillText")}</p>
          </div>
          <Link href="/contact" className={buttonVariants({ size: "xl" })}>
            {t("contactCta")}
          </Link>
        </div>
      </section>
    </>
  );
}
