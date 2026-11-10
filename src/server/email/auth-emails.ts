import "server-only";
import { createTranslator, type Messages } from "next-intl";
import { defaultLocale, isLocale, type Locale } from "@/i18n/config";
import { loadMessages } from "@/i18n/messages";
import { sendMail } from "./mailer";

/** Plain-text transactional emails for authentication, in the recipient's language. */
type Recipient = { email: string; name: string; locale?: string | null };

async function emailTranslator(locale: string | null | undefined) {
  const resolved: Locale = isLocale(locale) ? locale : defaultLocale;
  const messages = (await loadMessages(resolved)) as unknown as Messages;
  return createTranslator({ locale: resolved, messages, namespace: "Emails" });
}

export async function sendVerificationEmail(recipient: Recipient, url: string): Promise<void> {
  const t = await emailTranslator(recipient.locale);
  await sendMail({
    to: recipient.email,
    subject: t("verify.subject"),
    text: t("verify.body", { name: recipient.name, url }),
  });
}

export async function sendPasswordResetEmail(recipient: Recipient, url: string): Promise<void> {
  const t = await emailTranslator(recipient.locale);
  await sendMail({
    to: recipient.email,
    subject: t("resetPassword.subject"),
    text: t("resetPassword.body", { name: recipient.name, url }),
  });
}
