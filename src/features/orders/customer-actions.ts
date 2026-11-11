import { z } from "zod";
import { isManualProvider } from "@/features/payments/registry";
import type { AuditActor, RequestContext } from "@/server/audit";
import type { Db, DbTransaction } from "@/server/create-db";
import { consumeRateLimit, type RateLimitRule } from "@/server/rate-limit";
import { normalizeReference, REFERENCE_PATTERN } from "./reference";
import { transitionOrder } from "./transitions";

/**
 * What customers can do to their own orders. Every lookup is scoped to the
 * customer (reference AND owner), so an order of someone else is simply "not found".
 * Status changes go through transitionOrder (timeline + audit log).
 */
export const CUSTOMER_ORDER_LIMITS = {
  perCustomer: { limit: 20, windowMs: 10 * 60_000 } satisfies RateLimitRule,
};

const reference = z.string().transform(normalizeReference).pipe(z.string().regex(REFERENCE_PATTERN));

export const declareTransferSchema = z.object({
  reference,
  /** Name of the account holder who paid, when it is not the customer. */
  payerName: z
    .string()
    .trim()
    .max(100)
    .optional()
    .transform((value) => value || undefined),
});

export const cancelOrderSchema = z.object({ reference });

export type OrderCustomer = { id: string; email: string };

export type CustomerOrderActionResult =
  | { status: "updated"; reference: string }
  | { status: "invalid"; field?: "payerName" }
  | { status: "not_found" }
  /** The order is no longer in a state where this action applies. */
  | { status: "changed" }
  | { status: "rate_limited" };

const customerActor = (customer: OrderCustomer): AuditActor => ({
  type: "CUSTOMER",
  id: customer.id,
  label: customer.email,
});

async function lockOwnOrder(tx: DbTransaction, ref: string, customerId: string) {
  const rows = await tx.$queryRaw<Array<{ id: string }>>`
    SELECT "id" FROM "orders" WHERE "reference" = ${ref} AND "userId" = ${customerId} FOR UPDATE`;
  const id = rows[0]?.id;
  return id ? tx.order.findUniqueOrThrow({ where: { id } }) : null;
}

/** "I've made the transfer": the order goes to "payment under review" for staff to verify. */
export async function declareTransfer(
  db: Db,
  customer: OrderCustomer,
  raw: unknown,
  context?: RequestContext,
): Promise<CustomerOrderActionResult> {
  const parsed = declareTransferSchema.safeParse(raw);
  if (!parsed.success) {
    const payerName = parsed.error.issues.some((issue) => issue.path[0] === "payerName");
    return payerName ? { status: "invalid", field: "payerName" } : { status: "not_found" };
  }
  const input = parsed.data;

  const limit = await consumeRateLimit(db, `orders:customer:${customer.id}`, CUSTOMER_ORDER_LIMITS.perCustomer);
  if (!limit.allowed) return { status: "rate_limited" };

  return db.$transaction(async (tx) => {
    const order = await lockOwnOrder(tx, input.reference, customer.id);
    if (!order) return { status: "not_found" } as const;
    if (order.status !== "PENDING_PAYMENT" || !isManualProvider(order.paymentMethod)) {
      return { status: "changed" } as const;
    }

    const declaration = { declaredAt: new Date().toISOString(), payerName: input.payerName ?? null };
    await transitionOrder(tx, {
      orderId: order.id,
      from: "PENDING_PAYMENT",
      to: "PAYMENT_PROCESSING",
      cause: "customer_action",
      actor: customerActor(customer),
      auditMetadata: { declaration: "bank_transfer_sent", payerName: declaration.payerName },
      context,
    });
    const open = await tx.payment.findFirst({
      where: { orderId: order.id, provider: order.paymentMethod, status: { in: ["PENDING", "PROCESSING"] } },
      orderBy: { createdAt: "desc" },
    });
    if (open) {
      await tx.payment.update({ where: { id: open.id }, data: { status: "PROCESSING", metadata: declaration } });
    } else {
      await tx.payment.create({
        data: {
          orderId: order.id,
          provider: order.paymentMethod,
          status: "PROCESSING",
          amount: order.totalAmount,
          currency: order.currency,
          metadata: declaration,
        },
      });
    }
    return { status: "updated", reference: order.reference } as const;
  });
}

/** Customers can cancel an order they have not paid yet (before declaring a transfer). */
export async function cancelOrder(
  db: Db,
  customer: OrderCustomer,
  raw: unknown,
  context?: RequestContext,
): Promise<CustomerOrderActionResult> {
  const parsed = cancelOrderSchema.safeParse(raw);
  if (!parsed.success) return { status: "not_found" };

  const limit = await consumeRateLimit(db, `orders:customer:${customer.id}`, CUSTOMER_ORDER_LIMITS.perCustomer);
  if (!limit.allowed) return { status: "rate_limited" };

  return db.$transaction(async (tx) => {
    const order = await lockOwnOrder(tx, parsed.data.reference, customer.id);
    if (!order) return { status: "not_found" } as const;
    if (order.status !== "PENDING_PAYMENT") return { status: "changed" } as const;

    await transitionOrder(tx, {
      orderId: order.id,
      from: "PENDING_PAYMENT",
      to: "CANCELLED",
      cause: "customer_action",
      actor: customerActor(customer),
      context,
    });
    await tx.payment.updateMany({
      where: { orderId: order.id, status: { in: ["PENDING", "PROCESSING"] } },
      data: { status: "CANCELLED" },
    });
    return { status: "updated", reference: order.reference } as const;
  });
}
