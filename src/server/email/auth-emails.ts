import "server-only";
import { getPathname } from "@/i18n/navigation";
import { env } from "../env";
import { sendMail } from "./mailer";
import { emailTranslator, resolveEmailLocale } from "./translator";

/** Plain-text transactional emails for authentication, in the recipient's language. */
type Recipient = { email: string; name: string; locale?: string | null };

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

/** Someone tried to sign up with an address that already has an account. */
export async function sendAccountExistsEmail(recipient: Recipient): Promise<void> {
  const locale = resolveEmailLocale(recipient.locale);
  const t = await emailTranslator(locale);
  const url = (href: "/sign-in" | "/forgot-password") => `${env.APP_URL}${getPathname({ href, locale })}`;
  await sendMail({
    to: recipient.email,
    subject: t("accountExists.subject"),
    text: t("accountExists.body", {
      name: recipient.name,
      signInUrl: url("/sign-in"),
      resetUrl: url("/forgot-password"),
    }),
  });
}
