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

/**
 * The same text as formatMoney, split for display with a large main number:
 * "€49.99" → { lead: "€", integer: "49", rest: ".99" }; "49,99 €" → { lead: "",
 * integer: "49", rest: ",99 €" }. Joined back together, the parts equal formatMoney.
 */
export function formatMoneyParts(
  amountMinor: number,
  currency: string,
  locale: Locale,
): { lead: string; integer: string; rest: string } {
  const digits = currencyFractionDigits(currency);
  const factor = 10 ** digits;
  const isWhole = amountMinor % factor === 0;
  const parts = new Intl.NumberFormat(localeSettings[locale].intlLocale, {
    style: "currency",
    currency,
    minimumFractionDigits: isWhole ? 0 : digits,
    maximumFractionDigits: digits,
  }).formatToParts(amountMinor / factor);

  const firstNumber = parts.findIndex((part) => part.type === "integer");
  let end = firstNumber;
  while (parts[end]?.type === "integer" || parts[end]?.type === "group") end += 1;
  const join = (list: Intl.NumberFormatPart[]) => list.map((part) => part.value).join("");
  return {
    lead: join(parts.slice(0, firstNumber)),
    integer: join(parts.slice(firstNumber, end)),
    rest: join(parts.slice(end)),
  };
}

/** Price per month for a multi-month total, rounded to the nearest minor unit. */
export function monthlyEquivalent(totalMinor: number, months: number): number {
  if (!Number.isInteger(months) || months < 1) throw new RangeError("months must be a positive integer");
  return Math.round(totalMinor / months);
}

/**
 * An amount typed by staff ("49.99", "49,99", "49" or "1 234,50") → minor units for
 * the currency; null when it is not a valid amount (letters, too many decimals…).
 */
export function parseMoneyInput(raw: string, currency: string): number | null {
  const digits = currencyFractionDigits(currency);
  const match = raw.replace(/[\s  ]/g, "").match(/^(\d+)(?:[.,](\d+))?$/);
  if (!match?.[1] || (match[2] && match[2].length > digits)) return null;
  const fraction = (match[2] ?? "").padEnd(digits, "0");
  return Number(match[1]) * 10 ** digits + Number(fraction || 0);
}
