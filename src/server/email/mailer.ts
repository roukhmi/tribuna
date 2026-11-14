import "server-only";
import nodemailer, { type Transporter } from "nodemailer";
import { brand } from "@/config/brand";
import { emailDeliveryEnabled } from "../env-schema";
import { env } from "../env";
import { logger } from "../logger";

/**
 * SMTP transport. Works with any provider (Brevo, Resend SMTP, Postmark, Gmail,
 * your host's mail server). In development, Mailpit catches everything at
 * http://localhost:8025. Without SMTP_HOST, emails are skipped (and logged).
 */
let transporter: Transporter | undefined;

function getTransporter(): Transporter {
  transporter ??= nodemailer.createTransport({
    host: env.SMTP_HOST,
    port: env.SMTP_PORT ?? 587,
    secure: env.SMTP_SECURE,
    auth: env.SMTP_USER ? { user: env.SMTP_USER, pass: env.SMTP_PASSWORD } : undefined,
  });
  return transporter;
}

export function senderAddress() {
  return env.MAIL_FROM ?? { name: brand.name, address: `no-reply@${new URL(env.APP_URL).hostname}` };
}

export type MailMessage = { to: string; subject: string; text: string; html?: string };

export async function sendMail(message: MailMessage): Promise<void> {
  if (!emailDeliveryEnabled(env)) {
    // No email service configured: the site works without email (see env-schema.ts).
    logger.info("email.skipped", { subject: message.subject });
    return;
  }
  await getTransporter().sendMail({ from: senderAddress(), ...message });
}
