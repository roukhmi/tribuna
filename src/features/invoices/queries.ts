import type { Locale } from "@/i18n/config";
import { localize, localizedTextSchema } from "@/lib/localized";
import type { DbClient } from "@/server/create-db";
import { normalizeReference, REFERENCE_PATTERN } from "@/features/orders/reference";
import type { OrderStatusValue } from "@/features/orders/status";

export type InvoiceView = {
  orderId: string;
  orderReference: string;
  orderStatus: OrderStatusValue;
  orderedAt: Date;
  paymentMethod: string;
  customerName: string;
  customerEmail: string;
  currency: string;
  subtotalAmount: number;
  totalAmount: number;
  item: { planName: string; durationMonths: number | null };
  /** Present once the order is paid: the final invoice. Otherwise this is a pro-forma. */
  invoice: { number: string; issuedAt: Date; taxAmount: number; totalAmount: number } | null;
  paidAt: Date | null;
};

/** The invoice (or pro-forma) of one of the customer's own orders; null for anyone else's. */
export async function getCustomerInvoice(
  db: DbClient,
  userId: string,
  rawReference: string,
  locale: Locale,
): Promise<InvoiceView | null> {
  const reference = normalizeReference(rawReference);
  if (!REFERENCE_PATTERN.test(reference) || !reference.startsWith("ORD-")) return null;

  const order = await db.order.findFirst({
    where: { reference, userId },
    select: {
      id: true,
      reference: true,
      status: true,
      createdAt: true,
      paymentMethod: true,
      customerName: true,
      customerEmail: true,
      currency: true,
      subtotalAmount: true,
      totalAmount: true,
      paidAt: true,
      items: { select: { planName: true, durationMonths: true }, take: 1, orderBy: { createdAt: "asc" } },
      invoice: { select: { number: true, issuedAt: true, taxAmount: true, totalAmount: true } },
    },
  });
  if (!order) return null;

  const item = order.items[0];
  const name = localizedTextSchema.safeParse(item?.planName);
  return {
    orderId: order.id,
    orderReference: order.reference,
    orderStatus: order.status,
    orderedAt: order.createdAt,
    paymentMethod: order.paymentMethod,
    customerName: order.customerName,
    customerEmail: order.customerEmail,
    currency: order.currency,
    subtotalAmount: order.subtotalAmount,
    totalAmount: order.totalAmount,
    item: { planName: name.success ? localize(name.data, locale) : "", durationMonths: item?.durationMonths ?? null },
    invoice: order.invoice,
    paidAt: order.paidAt,
  };
}
