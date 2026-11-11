import { z } from "zod";
import { Prisma } from "@/generated/prisma/client";
import { localizedTextSchema } from "@/lib/localized";
import { recordAudit, type RequestContext } from "@/server/audit";
import type { Db } from "@/server/create-db";
import { consumeRateLimit, type RateLimitRule } from "@/server/rate-limit";
import { generateReference } from "./reference";
import { AWAITING_PAYMENT_STATUSES } from "./status";

/**
 * Checkout: turns a customer's choice (a duration and a payment method) into an
 * order awaiting payment.
 *
 *  • The price comes from the database, never from the form.
 *  • The form carries a one-time token: submitting it twice (double click, network
 *    retry) returns the order already created instead of a second one.
 *  • Customers can have only a few unpaid orders at once, and are rate-limited.
 *  • The order, its first timeline entry, the pending payment and the audit entry
 *    are written in one transaction.
 */
export const ORDER_LIMITS = {
  /** Unpaid orders a customer may have at the same time. */
  maxAwaitingPayment: 3,
  perCustomer: { limit: 10, windowMs: 60 * 60_000 } satisfies RateLimitRule,
};

export const checkoutInputSchema = z.object({
  durationMonths: z.coerce.number().int().positive().max(120),
  paymentMethod: z.string().regex(/^[a-z][a-z0-9_]*$/),
  checkoutToken: z.uuid(),
});

export type CheckoutCustomer = {
  id: string;
  name: string;
  email: string;
  locale: string;
  phone?: string | null;
};

export type CreateOrderResult =
  | { status: "created" | "existing"; orderId: string; reference: string }
  | { status: "invalid" }
  | { status: "unavailable" }
  | { status: "payment_method_unavailable" }
  | { status: "too_many_open" }
  | { status: "rate_limited" };

export type CreateOrderOptions = {
  /** The site currency (DEFAULT_CURRENCY): only prices in it can be ordered. */
  currency: string;
  /** Payment providers enabled for this deployment. */
  enabledPaymentMethods: readonly string[];
  context?: RequestContext;
};

async function existingOrder(db: Db, token: string, customerId: string): Promise<CreateOrderResult | null> {
  const order = await db.order.findUnique({
    where: { checkoutToken: token },
    select: { id: true, reference: true, userId: true },
  });
  if (!order) return null;
  // A token belongs to the customer who received it; anything else is treated as unusable.
  return order.userId === customerId
    ? { status: "existing", orderId: order.id, reference: order.reference }
    : { status: "invalid" };
}

export async function createOrder(
  db: Db,
  customer: CheckoutCustomer,
  raw: unknown,
  options: CreateOrderOptions,
): Promise<CreateOrderResult> {
  const parsed = checkoutInputSchema.safeParse(raw);
  if (!parsed.success) return { status: "invalid" };
  const input = parsed.data;

  const replay = await existingOrder(db, input.checkoutToken, customer.id);
  if (replay) return replay;

  if (!options.enabledPaymentMethods.includes(input.paymentMethod)) return { status: "payment_method_unavailable" };

  const price = await db.planPrice.findFirst({
    where: {
      durationMonths: input.durationMonths,
      currency: options.currency,
      isActive: true,
      plan: { isActive: true },
    },
    include: { plan: { select: { id: true, name: true } } },
    orderBy: [{ plan: { sortOrder: "asc" } }, { createdAt: "asc" }],
  });
  const planName = localizedTextSchema.safeParse(price?.plan.name);
  if (!price || !planName.success) return { status: "unavailable" };

  const unpaid = await db.order.count({
    where: { userId: customer.id, status: { in: [...AWAITING_PAYMENT_STATUSES] } },
  });
  if (unpaid >= ORDER_LIMITS.maxAwaitingPayment) return { status: "too_many_open" };

  const limit = await consumeRateLimit(db, `orders:create:${customer.id}`, ORDER_LIMITS.perCustomer);
  if (!limit.allowed) return { status: "rate_limited" };

  for (let attempt = 0; attempt < 3; attempt += 1) {
    const reference = generateReference("ORD");
    try {
      const order = await db.$transaction(async (tx) => {
        const created = await tx.order.create({
          data: {
            reference,
            userId: customer.id,
            status: "PENDING_PAYMENT",
            kind: "NEW",
            paymentMethod: input.paymentMethod,
            currency: price.currency,
            subtotalAmount: price.amount,
            totalAmount: price.amount,
            customerName: customer.name,
            customerEmail: customer.email,
            customerPhone: customer.phone ?? null,
            locale: customer.locale,
            checkoutToken: input.checkoutToken,
            items: {
              create: {
                planId: price.plan.id,
                planPriceId: price.id,
                planName: planName.data,
                durationMonths: price.durationMonths,
                unitAmount: price.amount,
                quantity: 1,
                totalAmount: price.amount,
              },
            },
            events: { create: { toStatus: "PENDING_PAYMENT", actorType: "CUSTOMER", actorId: customer.id } },
            payments: {
              create: {
                provider: input.paymentMethod,
                status: "PENDING",
                amount: price.amount,
                currency: price.currency,
              },
            },
          },
          select: { id: true, reference: true },
        });
        await recordAudit(tx, {
          actor: { type: "CUSTOMER", id: customer.id, label: customer.email },
          action: "order.created",
          entityType: "Order",
          entityId: created.id,
          after: {
            status: "PENDING_PAYMENT",
            reference: created.reference,
            durationMonths: price.durationMonths,
            totalAmount: price.amount,
            currency: price.currency,
            paymentMethod: input.paymentMethod,
          },
          context: options.context,
        });
        return created;
      });
      return { status: "created", orderId: order.id, reference: order.reference };
    } catch (error) {
      if (!(error instanceof Prisma.PrismaClientKnownRequestError) || error.code !== "P2002") throw error;
      // The same form submitted twice at once: the other request created the order.
      const concurrent = await existingOrder(db, input.checkoutToken, customer.id);
      if (concurrent) return concurrent;
      // Otherwise the random reference already existed (≈1 in 10¹²): try another one.
    }
  }
  throw new Error("Could not allocate a unique order reference");
}
