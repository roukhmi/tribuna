import type { PaymentStatus } from "@/generated/prisma/enums";
import { issueInvoice } from "@/features/invoices/issue";
import { AWAITING_PAYMENT_STATUSES, PAID_STATUSES, type OrderStatusValue } from "@/features/orders/status";
import { transitionOrder } from "@/features/orders/transitions";
import { recordAudit, type AuditActor } from "@/server/audit";
import type { Db, DbTransaction } from "@/server/create-db";
import { logger } from "@/server/logger";
import type { ProcessOutcome, VerifiedPaymentEvent } from "./types";

const REFUNDABLE_STATUSES: readonly OrderStatusValue[] = ["PAID", "PROCESSING", "ACTIVE"];

/** Payment statuses only move forward; late or out-of-order events never downgrade a payment. */
const PAYMENT_STATUS_RANK: Record<PaymentStatus, number> = {
  PENDING: 0,
  PROCESSING: 1,
  FAILED: 2,
  SUCCEEDED: 2,
  CANCELLED: 2,
  REFUNDED: 3,
};

/**
 * Applies a verified provider event to our records, exactly once.
 *
 *  1. Claims (provider, eventId) with INSERT … ON CONFLICT DO NOTHING, so repeated
 *     or concurrent deliveries of the same event are no-ops.
 *  2. Locks the order row (SELECT … FOR UPDATE) to serialize events per order.
 *  3. Checks provider, currency and amount against the stored order — never
 *     against anything the customer's browser sent.
 *  4. Updates the payment and moves the order through the state machine, writing
 *     the customer timeline and the audit log in the same transaction.
 *
 * Unexpected errors roll everything back (including the claim), so the provider's
 * retry is processed normally.
 */
export async function processVerifiedPaymentEvent(db: Db, event: VerifiedPaymentEvent): Promise<ProcessOutcome> {
  return db.$transaction(async (tx) => {
    const claim = await tx.webhookEvent.createMany({
      data: [
        {
          provider: event.provider,
          eventId: event.eventId,
          type: event.type,
          orderReference: event.orderReference,
          status: "PROCESSED",
          payload: event.payload,
        },
      ],
      skipDuplicates: true,
    });
    if (claim.count === 0) return { outcome: "duplicate" };

    const actor: AuditActor = { type: "PROVIDER", label: event.provider };
    const eventMeta = { provider: event.provider, eventId: event.eventId, providerRef: event.providerRef };

    const settle = async (status: "DUPLICATE_STATE" | "REJECTED", reason: string) => {
      await tx.webhookEvent.update({
        where: { provider_eventId: { provider: event.provider, eventId: event.eventId } },
        data: { status, reason },
      });
    };

    const flag = async (
      outcome: "rejected" | "needs_review",
      reason: string,
      entityId: string | null,
      details: Record<string, string | number | null> = {},
    ) => {
      await settle("REJECTED", reason);
      if (entityId) {
        await recordAudit(tx, {
          actor,
          action: outcome === "needs_review" ? "payment.event.needs_review" : "payment.event.rejected",
          entityType: "Order",
          entityId,
          metadata: { ...eventMeta, type: event.type, reason, ...details },
        });
      }
      logger.warn("payment.event.not_applied", { ...eventMeta, outcome, reason });
      return { outcome, reason } as const;
    };

    // Lock the order row; parameterized query (no string interpolation into SQL).
    const locked = await tx.$queryRaw<Array<{ id: string }>>`
      SELECT "id" FROM "orders" WHERE "reference" = ${event.orderReference} FOR UPDATE`;
    const orderId = locked[0]?.id;
    if (!orderId) return flag("rejected", "unknown_order", null);
    const order = await tx.order.findUniqueOrThrow({ where: { id: orderId } });

    if (order.paymentMethod !== event.provider) return flag("rejected", "provider_mismatch", order.id);
    if (event.currency !== order.currency) {
      return flag("rejected", "currency_mismatch", order.id, { expected: order.currency, received: event.currency });
    }
    if (event.type === "payment.succeeded" && event.amount !== order.totalAmount) {
      // Money may have moved for the wrong amount: never mark paid, ask a human.
      return flag("needs_review", "amount_mismatch", order.id, { expected: order.totalAmount, received: event.amount });
    }
    if (event.type === "payment.refunded" && event.amount > order.totalAmount) {
      return flag("rejected", "refund_exceeds_total", order.id, {
        expected: order.totalAmount,
        received: event.amount,
      });
    }

    if (event.providerRef) {
      const owner = await tx.payment.findUnique({
        where: { provider_providerRef: { provider: event.provider, providerRef: event.providerRef } },
        select: { orderId: true },
      });
      if (owner && owner.orderId !== order.id) return flag("rejected", "provider_ref_conflict", order.id);
    }

    const processed = { outcome: "processed", orderReference: order.reference } as const;

    switch (event.type) {
      case "payment.succeeded": {
        if (AWAITING_PAYMENT_STATUSES.includes(order.status)) {
          await applyPaymentStatus(tx, order.id, event, "SUCCEEDED");
          await transitionOrder(tx, {
            orderId: order.id,
            from: order.status,
            to: "PAID",
            cause: "provider_event",
            actor,
            auditMetadata: eventMeta,
          });
          await issueInvoice(tx, order);
          return processed;
        }
        if (PAID_STATUSES.includes(order.status)) {
          const sameTransaction = event.providerRef
            ? await tx.payment.findFirst({
                where: {
                  orderId: order.id,
                  provider: event.provider,
                  providerRef: event.providerRef,
                  status: "SUCCEEDED",
                },
              })
            : null;
          if (sameTransaction || !event.providerRef) {
            await settle("DUPLICATE_STATE", "already_paid");
            return { outcome: "no_change", reason: "already_paid" };
          }
        }
        // A second successful payment, or a payment for a cancelled/refunded order.
        await applyPaymentStatus(tx, order.id, event, "SUCCEEDED");
        return flag("needs_review", "unexpected_payment", order.id, { orderStatus: order.status });
      }

      case "payment.pending": {
        await applyPaymentStatus(tx, order.id, event, "PROCESSING");
        if (order.status === "PENDING_PAYMENT") {
          await transitionOrder(tx, {
            orderId: order.id,
            from: order.status,
            to: "PAYMENT_PROCESSING",
            cause: "provider_event",
            actor,
            auditMetadata: eventMeta,
          });
        }
        return processed;
      }

      case "payment.failed": {
        await applyPaymentStatus(tx, order.id, event, "FAILED");
        if (order.status === "PAYMENT_PROCESSING") {
          await transitionOrder(tx, {
            orderId: order.id,
            from: order.status,
            to: "PENDING_PAYMENT",
            cause: "provider_event",
            actor,
            auditMetadata: { ...eventMeta, failureReason: event.failureReason ?? null },
          });
        }
        return processed;
      }

      case "payment.refunded": {
        if (event.amount < order.totalAmount) {
          return flag("needs_review", "partial_refund", order.id, { refunded: event.amount, total: order.totalAmount });
        }
        if (!REFUNDABLE_STATUSES.includes(order.status)) {
          await settle("DUPLICATE_STATE", "not_refundable_state");
          return { outcome: "no_change", reason: "not_refundable_state" };
        }
        await applyPaymentStatus(tx, order.id, event, "REFUNDED");
        await transitionOrder(tx, {
          orderId: order.id,
          from: order.status,
          to: "REFUNDED",
          cause: "provider_event",
          actor,
          auditMetadata: eventMeta,
        });
        await tx.subscription.updateMany({ where: { orderId: order.id }, data: { status: "REFUNDED" } });
        return processed;
      }
    }
  });
}

/** Creates or advances the payment row for this provider transaction. Never moves backwards. */
async function applyPaymentStatus(
  tx: DbTransaction,
  orderId: string,
  event: VerifiedPaymentEvent,
  status: PaymentStatus,
): Promise<void> {
  const existing =
    (event.providerRef
      ? await tx.payment.findUnique({
          where: { provider_providerRef: { provider: event.provider, providerRef: event.providerRef } },
        })
      : null) ??
    (await tx.payment.findFirst({
      where: { orderId, provider: event.provider, status: { in: ["PENDING", "PROCESSING"] } },
      orderBy: { createdAt: "desc" },
    }));

  const data = {
    status,
    amount: event.type === "payment.refunded" ? undefined : event.amount,
    currency: event.currency,
    failureReason: event.failureReason ?? null,
    metadata: { lastEventId: event.eventId, lastEventType: event.type },
  };

  if (!existing) {
    await tx.payment.create({
      data: {
        orderId,
        provider: event.provider,
        providerRef: event.providerRef,
        ...data,
        amount: event.amount,
      },
    });
    return;
  }
  if (PAYMENT_STATUS_RANK[status] <= PAYMENT_STATUS_RANK[existing.status]) return;
  await tx.payment.update({
    where: { id: existing.id },
    data: { ...data, providerRef: event.providerRef ?? existing.providerRef },
  });
}
