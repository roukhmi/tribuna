"use client";

import { useLocale, useTranslations } from "next-intl";
import { localeSettings, locales } from "@/i18n/config";
import { Link, usePathname } from "@/i18n/navigation";
import { cn } from "@/lib/utils";

/**
 * Keeps the visitor on the same page in another language. Each option is written
 * in its own language (endonym) and marked with `lang` for screen readers.
 * (Phase 2 restyles this as a proper menu.)
 */
export function LocaleSwitcher({ className }: { className?: string }) {
  const t = useTranslations("Common");
  const current = useLocale();
  const pathname = usePathname();

  return (
    <nav aria-label={t("languageSwitcher")} className={className}>
      <ul className="flex flex-wrap items-center gap-1">
        {locales.map((locale) => (
          <li key={locale}>
            <Link
              href={pathname}
              locale={locale}
              lang={locale}
              hrefLang={locale}
              aria-current={locale === current ? "true" : undefined}
              className={cn(
                "inline-flex min-h-11 items-center rounded-md px-3 text-sm font-medium outline-none hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50",
                locale === current && "bg-muted",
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
