import "server-only";
import nodemailer, { type Transporter } from "nodemailer";
import { brand } from "@/config/brand";
import { env } from "../env";

/**
 * SMTP transport. Works with any provider (Brevo, Resend SMTP, Postmark, your
 * host's mail server). In development, Mailpit catches everything at
 * http://localhost:8025.
 */
let transporter: Transporter | undefined;

function getTransporter(): Transporter {
  transporter ??= nodemailer.createTransport({
    host: env.SMTP_HOST,
    port: env.SMTP_PORT,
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
  await getTransporter().sendMail({ from: senderAddress(), ...message });
}
