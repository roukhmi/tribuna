/**
 * Locale definitions. Pure module (no Next.js imports) so it can be used by
 * the proxy, env validation, the seed script and tests.
 */
export const locales = ["en", "fr", "es"] as const;
export type Locale = (typeof locales)[number];
export const defaultLocale: Locale = "en";

/** Dates and times (order history, subscription end) are shown in this time zone. */
export const TIME_ZONE = "Europe/Paris";

type LocaleSettings = {
  /** Endonym — shown in the language switcher in its own language. */
  label: string;
  /** Every current language is left-to-right; the layout uses logical CSS properties, so a right-to-left language only needs "rtl" here. */
  dir: "ltr" | "rtl";
  /** BCP 47 tag used for Intl number/date formatting. */
  intlLocale: string;
  /** Open Graph locale. */
  ogLocale: string;
};

export const localeSettings: Record<Locale, LocaleSettings> = {
  en: { label: "English", dir: "ltr", intlLocale: "en-GB", ogLocale: "en_GB" },
  fr: { label: "Français", dir: "ltr", intlLocale: "fr-FR", ogLocale: "fr_FR" },
  es: { label: "Español", dir: "ltr", intlLocale: "es-ES", ogLocale: "es_ES" },
};

export function isLocale(value: unknown): value is Locale {
  return typeof value === "string" && (locales as readonly string[]).includes(value);
}

export function getDirection(locale: Locale): "ltr" | "rtl" {
  return localeSettings[locale].dir;
}
