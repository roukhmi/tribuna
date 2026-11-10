import { randomUUID } from "node:crypto";
import { afterAll, beforeEach, describe, expect, it } from "vitest";
import type { Order } from "@/generated/prisma/client";
import { processVerifiedPaymentEvent } from "@/features/payments/process-event";
import type { VerifiedPaymentEvent } from "@/features/payments/types";
import { db } from "@/server/db";
import { resetDatabase } from "../../support/db";
import { createOrder, createUser } from "../../support/factories";

const PROVIDER = "testpay";

function eventFor(order: Order, overrides: Partial<VerifiedPaymentEvent> = {}): VerifiedPaymentEvent {
  return {
    provider: PROVIDER,
    eventId: `evt_${randomUUID()}`,
    type: "payment.succeeded",
    orderReference: order.reference,
    providerRef: `txn_${randomUUID()}`,
    amount: order.totalAmount,
    currency: order.currency,
    occurredAt: new Date(),
    payload: { source: "integration-test" },
    ...overrides,
  };
}

async function newOrder(overrides: Partial<Parameters<typeof createOrder>[1]> = {}) {
  const user = await createUser(db);
  return createOrder(db, { user, paymentMethod: PROVIDER, ...overrides });
}

const reload = (order: Order) =>
  db.order.findUniqueOrThrow({
    where: { id: order.id },
    include: { payments: { orderBy: { createdAt: "asc" } }, events: { orderBy: { createdAt: "asc" } } },
  });

beforeEach(() => resetDatabase(db));
afterAll(() => db.$disconnect());

describe("processing verified payment events", () => {
  it("marks the order paid and records the payment, the timeline and the audit log", async () => {
    const order = await newOrder();
    const event = eventFor(order);

    await expect(processVerifiedPaymentEvent(db, event)).resolves.toEqual({
      outcome: "processed",
      orderReference: order.reference,
    });

    const updated = await reload(order);
    expect(updated.status).toBe("PAID");
    expect(updated.paidAt).not.toBeNull();
    expect(updated.payments).toEqual([
      expect.objectContaining({ status: "SUCCEEDED", providerRef: event.providerRef, amount: order.totalAmount }),
    ]);
    expect(updated.events).toEqual([
      expect.objectContaining({ fromStatus: "PENDING_PAYMENT", toStatus: "PAID", actorType: "PROVIDER" }),
    ]);
    const audit = await db.auditLog.findMany({ where: { entityId: order.id } });
    expect(audit).toEqual([
      expect.objectContaining({
        action: "order.status_changed",
        actorType: "PROVIDER",
        metadata: expect.objectContaining({ cause: "provider_event", eventId: event.eventId }),
      }),
    ]);
  });

  it("ignores a repeated delivery of the same event", async () => {
    const order = await newOrder();
    const event = eventFor(order);
    await processVerifiedPaymentEvent(db, event);

    await expect(processVerifiedPaymentEvent(db, event)).resolves.toEqual({ outcome: "duplicate" });
    const updated = await reload(order);
    expect(updated.payments).toHaveLength(1);
    expect(updated.events).toHaveLength(1);
    expect(await db.webhookEvent.count()).toBe(1);
  });

  it("processes concurrent deliveries of the same event exactly once", async () => {
    const order = await newOrder();
    const event = eventFor(order);

    const results = await Promise.all([1, 2, 3, 4].map(() => processVerifiedPaymentEvent(db, event)));

    expect(results.filter((result) => result.outcome === "processed")).toHaveLength(1);
    expect(results.filter((result) => result.outcome === "duplicate")).toHaveLength(3);
    expect((await reload(order)).events).toHaveLength(1);
  });

  it("never marks an order paid when the amount differs, and flags it for review", async () => {
    const order = await newOrder();
    const event = eventFor(order, { amount: order.totalAmount - 100 });

    await expect(processVerifiedPaymentEvent(db, event)).resolves.toEqual({
      outcome: "needs_review",
      reason: "amount_mismatch",
    });
    expect((await reload(order)).status).toBe("PENDING_PAYMENT");
    await expect(db.webhookEvent.findFirstOrThrow()).resolves.toMatchObject({
      status: "REJECTED",
      reason: "amount_mismatch",
    });
    await expect(db.auditLog.findFirstOrThrow()).resolves.toMatchObject({ action: "payment.event.needs_review" });
  });

  it("rejects a currency mismatch", async () => {
    const order = await newOrder();
    await expect(processVerifiedPaymentEvent(db, eventFor(order, { currency: "EUR" }))).resolves.toEqual({
      outcome: "rejected",
      reason: "currency_mismatch",
    });
    expect((await reload(order)).status).toBe("PENDING_PAYMENT");
  });

  it("rejects events for unknown orders", async () => {
    const order = await newOrder();
    const event = eventFor(order, { orderReference: "ORD-0000-0000" });
    await expect(processVerifiedPaymentEvent(db, event)).resolves.toEqual({
      outcome: "rejected",
      reason: "unknown_order",
    });
    await expect(db.webhookEvent.findFirstOrThrow()).resolves.toMatchObject({ status: "REJECTED" });
  });

  it("rejects an event from a provider the order was not placed with", async () => {
    const order = await newOrder({ paymentMethod: "bank_transfer" });
    await expect(processVerifiedPaymentEvent(db, eventFor(order))).resolves.toEqual({
      outcome: "rejected",
      reason: "provider_mismatch",
    });
    expect((await reload(order)).status).toBe("PENDING_PAYMENT");
  });

  it("flags a payment received for a cancelled order instead of reviving it", async () => {
    const order = await newOrder({ status: "CANCELLED" });
    await expect(processVerifiedPaymentEvent(db, eventFor(order))).resolves.toEqual({
      outcome: "needs_review",
      reason: "unexpected_payment",
    });
    const updated = await reload(order);
    expect(updated.status).toBe("CANCELLED");
    expect(updated.payments.some((payment) => payment.status === "SUCCEEDED")).toBe(true);
  });

  it("treats a second success for the same transaction as no change", async () => {
    const order = await newOrder();
    const first = eventFor(order);
    await processVerifiedPaymentEvent(db, first);

    const again = eventFor(order, { providerRef: first.providerRef });
    await expect(processVerifiedPaymentEvent(db, again)).resolves.toEqual({
      outcome: "no_change",
      reason: "already_paid",
    });
    expect((await reload(order)).events).toHaveLength(1);
  });

  it("does not let a late 'pending' event downgrade a successful payment", async () => {
    const order = await newOrder();
    const success = eventFor(order);
    await processVerifiedPaymentEvent(db, success);
    await processVerifiedPaymentEvent(
      db,
      eventFor(order, { type: "payment.pending", providerRef: success.providerRef }),
    );

    const updated = await reload(order);
    expect(updated.status).toBe("PAID");
    expect(updated.payments).toEqual([expect.objectContaining({ status: "SUCCEEDED" })]);
  });

  it("handles a failed attempt followed by a successful one", async () => {
    const order = await newOrder();
    const attempt = `txn_${randomUUID()}`;
    await processVerifiedPaymentEvent(db, eventFor(order, { type: "payment.pending", providerRef: attempt }));
    expect((await reload(order)).status).toBe("PAYMENT_PROCESSING");

    await processVerifiedPaymentEvent(
      db,
      eventFor(order, { type: "payment.failed", providerRef: attempt, failureReason: "card_declined" }),
    );
    expect((await reload(order)).status).toBe("PENDING_PAYMENT");

    await processVerifiedPaymentEvent(db, eventFor(order));
    const updated = await reload(order);
    expect(updated.status).toBe("PAID");
    expect(updated.payments.map((payment) => payment.status).sort()).toEqual(["FAILED", "SUCCEEDED"]);
    expect(updated.events.map((event) => event.toStatus)).toEqual(["PAYMENT_PROCESSING", "PENDING_PAYMENT", "PAID"]);
  });

  it("refunds a paid order in full and flags partial refunds for review", async () => {
    const order = await newOrder();
    const success = eventFor(order);
    await processVerifiedPaymentEvent(db, success);

    await expect(
      processVerifiedPaymentEvent(
        db,
        eventFor(order, {
          type: "payment.refunded",
          providerRef: success.providerRef,
          amount: order.totalAmount - 500,
        }),
      ),
    ).resolves.toEqual({ outcome: "needs_review", reason: "partial_refund" });
    expect((await reload(order)).status).toBe("PAID");

    await processVerifiedPaymentEvent(
      db,
      eventFor(order, { type: "payment.refunded", providerRef: success.providerRef }),
    );
    const updated = await reload(order);
    expect(updated.status).toBe("REFUNDED");
    expect(updated.refundedAt).not.toBeNull();
    expect(updated.payments).toEqual([expect.objectContaining({ status: "REFUNDED" })]);
  });
});
