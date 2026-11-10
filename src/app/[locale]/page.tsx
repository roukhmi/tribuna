import { CircleCheck } from "lucide-react";
import { hasLocale } from "next-intl";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { notFound } from "next/navigation";
import { BrandLogo } from "@/components/brand/brand-logo";
import { LocaleSwitcher } from "@/components/i18n/locale-switcher";
import { routing } from "@/i18n/routing";

/**
 * Phase 1 placeholder. Clearly labelled as a preview; replaced by the real
 * homepage in Phase 3.
 */
export default async function HomePage({ params }: PageProps<"/[locale]">) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  setRequestLocale(locale);
  const t = await getTranslations("Home");

  const checks = [t("checks.languages"), t("checks.security"), t("checks.payments")];

  return (
    <div className="mx-auto flex min-h-dvh max-w-3xl flex-col gap-12 px-4 py-8 sm:px-6 sm:py-12">
      <header className="flex flex-wrap items-center justify-between gap-4">
        <BrandLogo />
        <LocaleSwitcher />
      </header>

      <main id="main" className="flex flex-1 flex-col justify-center gap-10">
        <section className="space-y-4">
          <p className="text-sm font-semibold tracking-wide text-muted-foreground">{t("eyebrow")}</p>
          <h1 className="text-3xl font-semibold tracking-tight text-balance sm:text-4xl">{t("title")}</h1>
          <p className="max-w-prose text-lg leading-relaxed text-pretty text-muted-foreground">{t("description")}</p>
        </section>

        <section aria-labelledby="checks-heading" className="rounded-xl border bg-card p-5 sm:p-6">
          <h2 id="checks-heading" className="text-base font-semibold">
            {t("checks.heading")}
          </h2>
          <ul className="mt-4 space-y-3">
            {checks.map((check) => (
              <li key={check} className="flex items-start gap-3">
                <CircleCheck aria-hidden="true" className="mt-0.5 size-5 shrink-0 text-primary" />
                <span className="leading-relaxed">{check}</span>
              </li>
            ))}
          </ul>
        </section>
      </main>
    </div>
  );
}
