import { z } from "zod";
import { normalizeReference, REFERENCE_PATTERN } from "@/features/orders/reference";
import { locales } from "@/i18n/config";

/** Topics map 1:1 to TicketCategory in the database. */
export const CONTACT_TOPICS = ["ORDER", "PAYMENT", "SUBSCRIPTION", "TECHNICAL", "ACCOUNT", "OTHER"] as const;
export type ContactTopic = (typeof CONTACT_TOPICS)[number];

/** Field names whose errors are shown next to the field (messages: Contact.errors.<field>). */
export type ContactField = "name" | "email" | "phone" | "topic" | "orderReference" | "message";

const optionalText = (schema: z.ZodString) =>
  z
    .string()
    .trim()
    .transform((value) => (value === "" ? undefined : value))
    .pipe(schema.optional());

/**
 * The public contact form. Error messages are field names; the form translates
 * them. `website` is a honeypot: a hidden field that people never see but bots fill in.
 */
export const contactRequestSchema = z.object({
  name: z.string().trim().min(2, "name").max(100, "name"),
  email: z.string().trim().toLowerCase().pipe(z.email("email").max(254, "email")),
  phone: optionalText(
    z
      .string()
      .max(32, "phone")
      .regex(/^\+?[0-9 ().-]{6,}$/, "phone"),
  ),
  topic: z.enum(CONTACT_TOPICS, { message: "topic" }),
  orderReference: z
    .string()
    .trim()
    .transform((value) => (value === "" ? undefined : normalizeReference(value)))
    .pipe(z.string().regex(REFERENCE_PATTERN, "orderReference").optional()),
  message: z.string().trim().min(10, "message").max(4000, "message"),
  locale: z.enum(locales),
  website: z.string().optional(),
});

export type ContactRequestInput = z.input<typeof contactRequestSchema>;
export type ContactRequest = z.output<typeof contactRequestSchema>;

/** Field → error key, from a failed parse (first issue per field). */
export function contactFieldErrors(error: z.ZodError): Partial<Record<ContactField, string>> {
  const fields: Partial<Record<ContactField, string>> = {};
  for (const issue of error.issues) {
    const field = issue.path[0];
    if (typeof field === "string" && !(field in fields) && field !== "locale") {
      fields[field as ContactField] = field;
    }
  }
  return fields;
}
