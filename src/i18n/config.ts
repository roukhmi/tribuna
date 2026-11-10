/**
 * Locale definitions. Pure module (no Next.js imports) so it can be used by
 * the proxy, env validation, the seed script and tests.
 */
export const locales = ["en", "fr", "ar"] as const;
export type Locale = (typeof locales)[number];
export const defaultLocale: Locale = "en";

type LocaleSettings = {
  /** Endonym — shown in the language switcher in its own language. */
  label: string;
  dir: "ltr" | "rtl";
  /**
   * BCP 47 tag used for Intl number/date formatting. Moroccan variants keep
   * Western digits (0-9) in Arabic, which is what customers in Morocco expect.
   */
  intlLocale: string;
  /** Open Graph locale. */
  ogLocale: string;
};

export const localeSettings: Record<Locale, LocaleSettings> = {
  en: { label: "English", dir: "ltr", intlLocale: "en-GB", ogLocale: "en_GB" },
  fr: { label: "Français", dir: "ltr", intlLocale: "fr-MA", ogLocale: "fr_MA" },
  ar: { label: "العربية", dir: "rtl", intlLocale: "ar-MA", ogLocale: "ar_MA" },
};

export function isLocale(value: unknown): value is Locale {
  return typeof value === "string" && (locales as readonly string[]).includes(value);
}

export function getDirection(locale: Locale): "ltr" | "rtl" {
  return localeSettings[locale].dir;
}
