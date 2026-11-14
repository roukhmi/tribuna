"use client";

import { Check, ChevronDown } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { useSearchParams } from "next/navigation";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { localeSettings, locales, type Locale } from "@/i18n/config";
import { Link, usePathname } from "@/i18n/navigation";
import { cn } from "@/lib/utils";

/** Same page (and query) in another language. */
function useLocaleHref() {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const query = Object.fromEntries(searchParams.entries());
  return { pathname, query };
}

/** Desktop header: a small pill with the current language code, menu of endonyms. */
export function LocaleMenu({ className }: { className?: string }) {
  const t = useTranslations("Common");
  const current = useLocale() as Locale;
  const href = useLocaleHref();

  return (
    <DropdownMenu>
      {/* Name from content, starting with the visible text (WCAG 2.5.3 label in name):
          screen readers hear "English, Choose language"; speech users can say "English". */}
      <DropdownMenuTrigger
        className={cn(
          "inline-flex min-h-11 items-center gap-1 rounded-full px-1 text-[0.8125rem] font-semibold text-muted-foreground outline-none hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/60 aria-expanded:text-foreground",
          className,
        )}
      >
        <span className="inline-flex items-center gap-1 rounded-full border border-white/16 px-3 py-1.5">
          <span lang={current} className="uppercase">
            {current}
          </span>
          <ChevronDown aria-hidden="true" className="size-3.5" />
        </span>
        <span className="sr-only">, {t("languageSwitcher")}</span>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-auto min-w-44">
        {locales.map((locale) => (
          <DropdownMenuItem
            key={locale}
            render={<Link href={href} locale={locale} lang={locale} hrefLang={locale} />}
            aria-current={locale === current ? "true" : undefined}
          >
            <span className="flex-1">{localeSettings[locale].label}</span>
            {locale === current ? <Check aria-hidden="true" className="size-4" /> : null}
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

/** Always-visible list of languages (mobile menu, footer). */
export function LocaleLinks({ className, onNavigate }: { className?: string; onNavigate?: () => void }) {
  const t = useTranslations("Common");
  const current = useLocale() as Locale;
  const href = useLocaleHref();

  return (
    <nav aria-label={t("languageSwitcher")} className={className}>
      <ul className="flex flex-wrap gap-2">
        {locales.map((locale) => (
          <li key={locale}>
            <Link
              href={href}
              locale={locale}
              lang={locale}
              hrefLang={locale}
              onClick={onNavigate}
              aria-current={locale === current ? "true" : undefined}
              className={cn(
                "inline-flex min-h-11 items-center rounded-xl border px-4 text-[0.9375rem] font-semibold transition-colors outline-none focus-visible:ring-3 focus-visible:ring-ring/50",
                locale === current ? "border-primary bg-brand-soft" : "bg-card hover:bg-muted",
              )}
            >
              {localeSettings[locale].label}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
