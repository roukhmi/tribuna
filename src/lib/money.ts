import { localeSettings, type Locale } from "@/i18n/config";

/**
 * Money is stored in minor units (centimes). Formatting uses Moroccan locale
 * variants (fr-MA, ar-MA) so Arabic keeps Western digits, and drops ",00" for
 * whole amounts ("99 MAD", not "99,00 MAD").
 */
export function currencyFractionDigits(currency: string): number {
  return new Intl.NumberFormat("en", { style: "currency", currency }).resolvedOptions().maximumFractionDigits ?? 2;
}

export function formatMoney(amountMinor: number, currency: string, locale: Locale): string {
  const digits = currencyFractionDigits(currency);
  const factor = 10 ** digits;
  const isWhole = amountMinor % factor === 0;
  return new Intl.NumberFormat(localeSettings[locale].intlLocale, {
    style: "currency",
    currency,
    minimumFractionDigits: isWhole ? 0 : digits,
    maximumFractionDigits: digits,
  }).format(amountMinor / factor);
}

/** Price per month for a multi-month total, rounded to the nearest minor unit. */
export function monthlyEquivalent(totalMinor: number, months: number): number {
  if (!Number.isInteger(months) || months < 1) throw new RangeError("months must be a positive integer");
  return Math.round(totalMinor / months);
}
