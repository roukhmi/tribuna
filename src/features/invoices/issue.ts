import type { DbTransaction } from "@/server/create-db";

/**
 * Final invoices. An invoice is issued once, when an order is paid, inside the
 * same transaction as the payment itself: the yearly counter row is locked by the
 * upsert, so numbers are sequential and gap-free (INV-2026-000001, -000002, …), as
 * invoicing rules require. Before payment, customers get a pro-forma that carries
 * the order reference instead of a number.
 */
export function formatInvoiceNumber(year: number, sequence: number): string {
  return `INV-${year}-${String(sequence).padStart(6, "0")}`;
}

export async function issueInvoice(
  tx: DbTransaction,
  order: {
    id: string;
    customerName: string;
    customerEmail: string;
    currency: string;
    subtotalAmount: number;
    totalAmount: number;
  },
  now = new Date(),
) {
  const existing = await tx.invoice.findUnique({ where: { orderId: order.id } });
  if (existing) return existing;

  const year = now.getUTCFullYear();
  const counter = await tx.invoiceSequence.upsert({
    where: { year },
    create: { year, lastNumber: 1 },
    update: { lastNumber: { increment: 1 } },
  });

  return tx.invoice.create({
    data: {
      number: formatInvoiceNumber(year, counter.lastNumber),
      orderId: order.id,
      billingName: order.customerName,
      billingEmail: order.customerEmail,
      currency: order.currency,
      subtotalAmount: order.subtotalAmount,
      // No VAT is charged today (see the seller's VAT note on the invoice).
      taxAmount: order.totalAmount - order.subtotalAmount,
      totalAmount: order.totalAmount,
      issuedAt: now,
    },
  });
}
