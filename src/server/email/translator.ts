import "server-only";
import { createTranslator, type Messages } from "next-intl";
import { defaultLocale, isLocale, type Locale } from "@/i18n/config";
import { loadMessages } from "@/i18n/messages";

/** Translator for the "Emails" namespace in the recipient's language (English fallback). */
export async function emailTranslator(locale: string | null | undefined) {
  const resolved: Locale = isLocale(locale) ? locale : defaultLocale;
  const messages = (await loadMessages(resolved)) as unknown as Messages;
  return createTranslator({ locale: resolved, messages, namespace: "Emails" });
}
