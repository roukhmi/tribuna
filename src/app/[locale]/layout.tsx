import type { Metadata } from "next";
import { hasLocale, NextIntlClientProvider } from "next-intl";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { headers } from "next/headers";
import { notFound } from "next/navigation";
import { brand } from "@/config/brand";
import { getDirection, localeSettings } from "@/i18n/config";
import { routing } from "@/i18n/routing";
import { env } from "@/server/env";
import "../globals.css";

export async function generateMetadata({ params }: LayoutProps<"/[locale]">): Promise<Metadata> {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) return {};
  const t = await getTranslations({ locale, namespace: "Metadata" });

  return {
    metadataBase: new URL(env.APP_URL),
    title: { default: t("title"), template: `%s · ${brand.name}` },
    description: t("description"),
    applicationName: brand.name,
    openGraph: { siteName: brand.name, locale: localeSettings[locale].ogLocale, type: "website" },
  };
}

export default async function LocaleLayout({ children, params }: LayoutProps<"/[locale]">) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  setRequestLocale(locale);

  // Reading request headers renders every page per request, which the per-request
  // CSP nonce requires (see src/server/security/csp.ts).
  await headers();
  const t = await getTranslations({ locale, namespace: "Common" });

  // suppressHydrationWarning: browser extensions (Grammarly, VPNs, translators…) add
  // attributes to <html>/<body> before React loads. This ignores attribute differences
  // on these two elements only — mismatches inside the page are still reported.
  return (
    <html lang={locale} dir={getDirection(locale)} suppressHydrationWarning>
      <body className="min-h-dvh bg-background text-foreground antialiased" suppressHydrationWarning>
        <a
          href="#main"
          className="sr-only focus:not-sr-only focus:fixed focus:start-4 focus:top-4 focus:z-50 focus:rounded-md focus:bg-primary focus:px-4 focus:py-2 focus:text-primary-foreground"
        >
          {t("skipToContent")}
        </a>
        <NextIntlClientProvider>{children}</NextIntlClientProvider>
      </body>
    </html>
  );
}
