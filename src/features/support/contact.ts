import "server-only";
import { Prisma } from "@/generated/prisma/client";
import { generateReference } from "@/features/orders/reference";
import type { RequestContext } from "@/server/audit";
import type { Db } from "@/server/create-db";
import { runAfterResponse } from "@/server/defer";
import { sendContactConfirmation, sendContactStaffNotification } from "@/server/email/support-emails";
import { logger } from "@/server/logger";
import { consumeRateLimit, type RateLimitRule } from "@/server/rate-limit";
import { contactFieldErrors, contactRequestSchema, type ContactField } from "./contact-schema";

export type ContactResult =
  | { status: "sent"; reference: string; email: string }
  | { status: "invalid"; fieldErrors: Partial<Record<ContactField, string>> }
  | { status: "rate_limited" };

export const CONTACT_RATE_LIMITS = {
  perIp: { limit: 5, windowMs: 10 * 60_000 },
  perEmail: { limit: 3, windowMs: 10 * 60_000 },
} satisfies Record<string, RateLimitRule>;

type Options = {
  /** Support inbox to notify (SUPPORT_EMAIL); no notification when unset. */
  staffEmail?: string;
};

/**
 * Public contact form → support ticket with a TKT- reference. Validated with Zod,
 * rate-limited per IP and per email, and protected against bots by a honeypot
 * field (suspected bots get a normal-looking reply and nothing is stored).
 * Emails are sent after the response.
 */
export async function submitContactRequest(
  db: Db,
  raw: Record<string, unknown>,
  context: RequestContext,
  options: Options = {},
): Promise<ContactResult> {
  const parsed = contactRequestSchema.safeParse(raw);
  if (!parsed.success) return { status: "invalid", fieldErrors: contactFieldErrors(parsed.error) };
  const input = parsed.data;

  if (input.website) {
    logger.warn("support.contact.bot_suspected", { ip: context.ipAddress });
    return { status: "sent", reference: generateReference("TKT"), email: input.email };
  }

  const byIp = await consumeRateLimit(db, `contact:ip:${context.ipAddress ?? "unknown"}`, CONTACT_RATE_LIMITS.perIp);
  const byEmail = await consumeRateLimit(db, `contact:email:${input.email}`, CONTACT_RATE_LIMITS.perEmail);
  if (!byIp.allowed || !byEmail.allowed) return { status: "rate_limited" };

  const subject = [input.topic, input.orderReference ?? input.message.slice(0, 60)].join(" · ");

  for (let attempt = 0; attempt < 3; attempt += 1) {
    const reference = generateReference("TKT");
    try {
      await db.supportTicket.create({
        data: {
          reference,
          name: input.name,
          email: input.email,
          phone: input.phone,
          subject,
          category: input.topic,
          locale: input.locale,
          messages: { create: { authorType: "CUSTOMER", body: input.message } },
        },
      });
      const contact = { ...input, reference };
      runAfterResponse("support.contact.confirmation", () => sendContactConfirmation(contact));
      if (options.staffEmail) {
        const staffEmail = options.staffEmail;
        runAfterResponse("support.contact.staff_notification", () => sendContactStaffNotification(staffEmail, contact));
      }
      return { status: "sent", reference, email: input.email };
    } catch (error) {
      const referenceTaken =
        error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002" && attempt < 2;
      if (!referenceTaken) throw error;
    }
  }
  throw new Error("Could not allocate a unique ticket reference");
}
