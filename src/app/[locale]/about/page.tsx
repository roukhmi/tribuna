import { Eye, HeartHandshake, ShieldCheck, type LucideIcon } from "lucide-react";
import type { Metadata } from "next";
import { hasLocale } from "next-intl";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { notFound } from "next/navigation";
import { SectionHeading } from "@/components/marketing/section-heading";
import { buttonVariants } from "@/components/ui/button";
import { Link } from "@/i18n/navigation";
import { routing } from "@/i18n/routing";
import { pageMetadata } from "@/lib/page-metadata";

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
    { key: "transparency", icon: Eye },
    { key: "reliability", icon: ShieldCheck },
    { key: "respect", icon: HeartHandshake },
  ] as const satisfies ReadonlyArray<{ key: string; icon: LucideIcon }>;

  return (
    <>
      <section className="page-container py-14 sm:py-20">
        <SectionHeading as="h1" eyebrow={t("eyebrow")} title={t("title")} description={t("intro")} />
      </section>

      <section aria-labelledby="values-title" className="border-y bg-card/60">
        <div className="page-container py-16 sm:py-20">
          <h2 id="values-title" className="text-3xl font-semibold tracking-tight">
            {t("valuesTitle")}
          </h2>
          <ul className="mt-10 grid gap-5 md:grid-cols-3">
            {values.map(({ key, icon: Icon }) => (
              <li key={key} className="rounded-2xl border bg-card p-6">
                <span className="grid size-12 place-items-center rounded-xl bg-brand-soft text-brand-text">
                  <Icon aria-hidden="true" className="size-6" />
                </span>
                <h3 className="mt-5 text-xl font-semibold">{t(`values.${key}.title`)}</h3>
                <p className="mt-2 leading-relaxed text-muted-foreground">{t(`values.${key}.text`)}</p>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section
        aria-labelledby="how-title"
        className="page-container grid gap-10 py-16 sm:py-24 lg:grid-cols-2 lg:gap-16"
      >
        <div>
          <h2 id="how-title" className="text-3xl font-semibold tracking-tight">
            {t("howTitle")}
          </h2>
        </div>
        <div className="space-y-5 text-lg leading-relaxed text-muted-foreground">
          <p>{t("how1")}</p>
          <p>{t("how2")}</p>
        </div>
      </section>

      <section className="page-container pb-20 sm:pb-28">
        <div className="flex flex-col items-start gap-6 rounded-3xl bg-brand-soft p-8 sm:p-12 lg:flex-row lg:items-center lg:justify-between">
          <p className="max-w-xl text-2xl font-semibold tracking-tight">{t("ctaTitle")}</p>
          <Link href="/contact" className={buttonVariants({ size: "xl" })}>
            {t("cta")}
          </Link>
        </div>
      </section>
    </>
  );
}
