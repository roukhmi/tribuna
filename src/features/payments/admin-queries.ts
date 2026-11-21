import { AWAITING_PAYMENT_STATUSES, type OrderStatusValue } from "@/features/orders/status";
import type { DbClient } from "@/server/create-db";
import { PAYMENT_PROVIDER_MODULES } from "./registry";

/** Provider ids whose payments staff confirm by hand (bank transfer…). */
const MANUAL_PROVIDERS = PAYMENT_PROVIDER_MODULES.filter((module) => module.flow === "manual").map(
  (module) => module.id,
);

export type TransferToCheck = {
  reference: string;
  status: OrderStatusValue;
  customerName: string;
  customerEmail: string;
  totalAmount: number;
  currency: string;
  createdAt: Date;
  /** Set when the customer clicked "I've made the transfer". */
  declaredAt: string | null;
  payerName: string | null;
};

/**
 * Orders paid offline that still wait for staff: the ones the customer declared
 * as sent first (they are the ones to look for on the bank statement), oldest first.
 */
export async function listTransfersToCheck(db: DbClient): Promise<TransferToCheck[]> {
  const orders = await db.order.findMany({
    where: { status: { in: [...AWAITING_PAYMENT_STATUSES] }, paymentMethod: { in: MANUAL_PROVIDERS } },
    orderBy: { createdAt: "asc" },
    take: 100,
    select: {
      reference: true,
      status: true,
      customerName: true,
      customerEmail: true,
      totalAmount: true,
      currency: true,
      createdAt: true,
      payments: { select: { metadata: true }, orderBy: { createdAt: "desc" }, take: 1 },
    },
  });

  return orders
    .map((order) => {
      const metadata = (order.payments[0]?.metadata ?? {}) as { declaredAt?: unknown; payerName?: unknown };
      return {
        reference: order.reference,
        status: order.status,
        customerName: order.customerName,
        customerEmail: order.customerEmail,
        totalAmount: order.totalAmount,
        currency: order.currency,
        createdAt: order.createdAt,
        declaredAt: typeof metadata.declaredAt === "string" ? metadata.declaredAt : null,
        payerName: typeof metadata.payerName === "string" ? metadata.payerName : null,
      };
    })
    .sort((a, b) => Number(b.status === "PAYMENT_PROCESSING") - Number(a.status === "PAYMENT_PROCESSING"));
}

/** The latest invoices issued (most recent first). */
export async function listRecentInvoices(db: DbClient, take = 10) {
  return db.invoice.findMany({
    orderBy: { issuedAt: "desc" },
    take,
    select: {
      number: true,
      issuedAt: true,
      billingName: true,
      totalAmount: true,
      currency: true,
      order: { select: { reference: true } },
    },
  });
}
