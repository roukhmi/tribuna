import type { Metadata, Viewport } from "next";
import { hasLocale, NextIntlClientProvider } from "next-intl";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { cookies, headers } from "next/headers";
import { notFound } from "next/navigation";
import { SiteFooter } from "@/components/layout/site-footer";
import { SiteHeader } from "@/components/layout/site-header";
import { ThemeProvider } from "@/components/theme/theme-provider";
import { brand } from "@/config/brand";
import { getDirection, localeSettings } from "@/i18n/config";
import { routing } from "@/i18n/routing";
import { parseThemePreference, THEME_COOKIE, themeClassName } from "@/lib/theme";
import { cn } from "@/lib/utils";
import { env } from "@/server/env";
import { fontVariables } from "../fonts";
import "../globals.css";

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#fbfaf7" },
    { media: "(prefers-color-scheme: dark)", color: "#0e1116" },
  ],
};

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
  // The theme class comes from the visitor's cookie: right colours on first paint.
  const theme = parseThemePreference((await cookies()).get(THEME_COOKIE)?.value);
  const t = await getTranslations({ locale, namespace: "Common" });

  // suppressHydrationWarning: browser extensions (Grammarly, VPNs, translators…) add
  // attributes to <html>/<body> before React loads. This ignores attribute differences
  // on these two elements only — mismatches inside the page are still reported.
  return (
    <html
      lang={locale}
      dir={getDirection(locale)}
      // Smooth scrolling for in-page links only; Next.js turns it off during route changes.
      data-scroll-behavior="smooth"
      className={cn(fontVariables, themeClassName(theme))}
      suppressHydrationWarning
    >
      <body className="flex min-h-dvh flex-col bg-background text-foreground antialiased" suppressHydrationWarning>
        <a
          href="#main"
          className="sr-only focus:not-sr-only focus:fixed focus:start-4 focus:top-4 focus:z-50 focus:rounded-lg focus:bg-primary focus:px-4 focus:py-3 focus:font-semibold focus:text-primary-foreground"
        >
          {t("skipToContent")}
        </a>
        <NextIntlClientProvider>
          <ThemeProvider initialTheme={theme}>
            <SiteHeader />
            <main id="main" tabIndex={-1} className="flex flex-1 flex-col outline-none">
              {children}
            </main>
            <SiteFooter />
          </ThemeProvider>
        </NextIntlClientProvider>
      </body>
    </html>
  );
}
