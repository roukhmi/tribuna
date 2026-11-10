import "server-only";
import { sendMail } from "./mailer";
import { emailTranslator } from "./translator";

type ContactMessage = {
  reference: string;
  name: string;
  email: string;
  phone?: string;
  topic: string;
  orderReference?: string;
  message: string;
  locale: string;
};

/** Confirmation to the customer, in their language, with the request reference. */
export async function sendContactConfirmation(contact: ContactMessage): Promise<void> {
  const t = await emailTranslator(contact.locale);
  await sendMail({
    to: contact.email,
    subject: t("contact.subject", { reference: contact.reference }),
    text: t("contact.body", { name: contact.name, reference: contact.reference, message: contact.message }),
  });
}

/** Notification to the support inbox (staff language: English). */
export async function sendContactStaffNotification(to: string, contact: ContactMessage): Promise<void> {
  const lines = [
    `New support request ${contact.reference}`,
    "",
    `Topic: ${contact.topic}`,
    `From: ${contact.name} <${contact.email}>`,
    contact.phone ? `Phone: ${contact.phone}` : null,
    contact.orderReference ? `Order: ${contact.orderReference}` : null,
    `Language: ${contact.locale}`,
    "",
    contact.message,
  ].filter((line): line is string => line !== null);
  await sendMail({
    to,
    subject: `New support request ${contact.reference} (${contact.topic})`,
    text: lines.join("\n"),
  });
}
