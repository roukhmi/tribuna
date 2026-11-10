import type { Db } from "@/server/create-db";

/** Every application table except `roles` (inserted by a migration and kept). */
const TABLES = [
  "audit_logs",
  "webhook_events",
  "payments",
  "invoices",
  "invoice_sequences",
  "order_events",
  "order_items",
  "support_messages",
  "support_tickets",
  "chat_messages",
  "chat_conversations",
  "subscriptions",
  "orders",
  "plan_prices",
  "plans",
  "faqs",
  "faq_categories",
  "sessions",
  "accounts",
  "verifications",
  "rate_limits",
  "users",
];

/**
 * Empties the test database between tests. TRUNCATE is used on purpose: the
 * audit log rejects DELETE (append-only trigger), and TRUNCATE is test-only.
 * The statement is a constant (no user input).
 */
export async function resetDatabase(db: Db): Promise<void> {
  await db.$executeRawUnsafe(`TRUNCATE TABLE ${TABLES.map((table) => `"${table}"`).join(", ")} CASCADE`);
}
