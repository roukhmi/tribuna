import "server-only";
import { createTranslator, type Messages } from "next-intl";
import { defaultLocale, isLocale, type Locale } from "@/i18n/config";
import { loadMessages } from "@/i18n/messages";

export function resolveEmailLocale(locale: string | null | undefined): Locale {
  return isLocale(locale) ? locale : defaultLocale;
}

/** Translator for the "Emails" namespace in the recipient's language (English fallback). */
export async function emailTranslator(locale: string | null | undefined) {
  const resolved = resolveEmailLocale(locale);
  const messages = (await loadMessages(resolved)) as unknown as Messages;
  return createTranslator({ locale: resolved, messages, namespace: "Emails" });
}

/** Translator for the whole catalogue (labels shared with the site, such as bank-detail names). */
export async function catalogTranslator(locale: string | null | undefined) {
  const resolved = resolveEmailLocale(locale);
  const messages = (await loadMessages(resolved)) as unknown as Messages;
  return createTranslator({ locale: resolved, messages });
}
