import "server-only";
import { sendMail } from "./mailer";
import { emailTranslator } from "./translator";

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
