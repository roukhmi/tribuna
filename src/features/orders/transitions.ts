import type { Prisma } from "@/generated/prisma/client";
import { recordAudit, type AuditActor, type RequestContext } from "@/server/audit";
import type { DbTransaction } from "@/server/create-db";
import { assertTransition, type OrderStatusValue, type TransitionCause } from "./status";

export class ConcurrentOrderUpdateError extends Error {
  constructor(public readonly orderId: string) {
    super(`Order ${orderId} changed while it was being updated`);
    this.name = "ConcurrentOrderUpdateError";
  }
}

export type OrderTransition = {
  orderId: string;
  /** The status the caller read. The update only applies if it is still current. */
  from: OrderStatusValue;
  to: OrderStatusValue;
  cause: TransitionCause;
  actor: AuditActor;
  /** Shown to the customer in the order timeline. */
  customerNote?: string;
  auditMetadata?: Record<string, Prisma.InputJsonValue | null>;
  context?: RequestContext;
};

/**
 * The single write path for order status. Validates the transition, applies it
 * with optimistic concurrency, and records the customer timeline entry and the
 * audit log entry — all inside the caller's transaction.
 */
export async function transitionOrder(tx: DbTransaction, transition: OrderTransition): Promise<void> {
  const { orderId, from, to, cause, actor } = transition;
  assertTransition(from, to, cause);

  const now = new Date();
  const timestamps =
    to === "PAID"
      ? { paidAt: now }
      : to === "CANCELLED"
        ? { cancelledAt: now }
        : to === "REFUNDED"
          ? { refundedAt: now }
          : {};

  const { count } = await tx.order.updateMany({
    where: { id: orderId, status: from },
    data: { status: to, ...timestamps },
  });
  if (count !== 1) throw new ConcurrentOrderUpdateError(orderId);

  await tx.orderEvent.create({
    data: {
      orderId,
      fromStatus: from,
      toStatus: to,
      actorType: actor.type,
      actorId: actor.id ?? null,
      note: transition.customerNote ?? null,
    },
  });

  await recordAudit(tx, {
    actor,
    action: "order.status_changed",
    entityType: "Order",
    entityId: orderId,
    before: { status: from },
    after: { status: to },
    metadata: { cause, ...transition.auditMetadata },
    context: transition.context,
  });
}
