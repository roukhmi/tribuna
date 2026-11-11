import { z } from "zod";
import { defaultLocale, type Locale } from "@/i18n/config";

/** Catalogue text stored as JSON: { "en": "…", "fr": "…", "es": "…" }. */
export const localizedTextSchema = z.object({
  en: z.string().trim().min(1),
  fr: z.string().trim().min(1),
  es: z.string().trim().min(1),
});

export type LocalizedText = z.infer<typeof localizedTextSchema>;

/** The text in the requested language, falling back to English. */
export function localize(text: LocalizedText, locale: Locale): string {
  return text[locale] || text[defaultLocale];
}
