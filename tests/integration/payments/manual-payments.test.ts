import { afterAll, beforeEach, describe, expect, it } from "vitest";
import { PaymentRuleError } from "@/features/payments/errors";
import { confirmManualPayment, rejectManualPayment } from "@/features/payments/manual-payments";
import { ForbiddenError } from "@/server/authz/errors";
import { db } from "@/server/db";
import { resetDatabase } from "../../support/db";
import { createOrder, createUser, staffContextFor } from "../../support/factories";

beforeEach(() => resetDatabase(db));
afterAll(() => db.$disconnect());

async function setup(orderOverrides: Partial<Parameters<typeof createOrder>[1]> = {}) {
  const adminUser = await createUser(db, "admin");
  const customer = await createUser(db);
  const order = await createOrder(db, { user: customer, ...orderOverrides });
  return { admin: staffContextFor(adminUser, "admin"), adminUser, order };
}

const confirmation = (order: { reference: string; totalAmount: number }, transferReference = "VIR-2026-11-0042") => ({
  orderReference: order.reference,
  transferReference,
  amountReceived: order.totalAmount,
  currency: "MAD",
});

describe("bank transfer confirmation by staff", () => {
  it("marks the order paid, records who verified it, and writes the full audit trail", async () => {
    const { admin, adminUser, order } = await setup();

    const result = await confirmManualPayment(
      db,
      admin,
      { ...confirmation(order), orderReference: order.reference.toLowerCase(), note: "Seen on the 10/11 statement" },
      { ipAddress: "203.0.113.7", userAgent: "vitest" },
    );

    expect(result.orderReference).toBe(order.reference);
    const updated = await db.order.findUniqueOrThrow({
      where: { id: order.id },
      include: { payments: true, events: true },
    });
    expect(updated.status).toBe("PAID");
    expect(updated.payments).toEqual([
      expect.objectContaining({ status: "SUCCEEDED", providerRef: "VIR-2026-11-0042", verifiedById: adminUser.id }),
    ]);
    expect(updated.events).toEqual([
      expect.objectContaining({ toStatus: "PAID", actorType: "STAFF", actorId: adminUser.id }),
    ]);

    // The final invoice is issued in the same transaction, with the first number of the year.
    const invoice = await db.invoice.findUniqueOrThrow({ where: { orderId: order.id } });
    expect(invoice).toMatchObject({
      number: `INV-${new Date().getUTCFullYear()}-000001`,
      totalAmount: order.totalAmount,
      currency: order.currency,
    });

    const audit = await db.auditLog.findMany();
    expect(audit.map((entry) => entry.action).sort()).toEqual([
      "invoice.issued",
      "order.status_changed",
      "payment.manual.confirmed",
    ]);
    const confirmed = audit.find((entry) => entry.action === "payment.manual.confirmed")!;
    expect(confirmed).toMatchObject({
      actorType: "STAFF",
      actorId: adminUser.id,
      actorLabel: adminUser.email,
      entityType: "Payment",
      ipAddress: "203.0.113.7",
    });
    expect(confirmed.metadata).toMatchObject({
      orderReference: order.reference,
      transferReference: "VIR-2026-11-0042",
      amountReceived: order.totalAmount,
      currency: "MAD",
      note: "Seen on the 10/11 statement",
    });
    const statusChange = audit.find((entry) => entry.action === "order.status_changed")!;
    expect(statusChange.metadata).toMatchObject({ cause: "manual_payment_verification" });
  });

  it("refuses staff without the payments:confirm permission and changes nothing", async () => {
    const { order } = await setup();
    const support = staffContextFor(await createUser(db, "support"), "support");

    await expect(confirmManualPayment(db, support, confirmation(order))).rejects.toBeInstanceOf(ForbiddenError);
    expect((await db.order.findUniqueOrThrow({ where: { id: order.id } })).status).toBe("PENDING_PAYMENT");
    expect(await db.auditLog.count()).toBe(0);
  });

  it("refuses an amount different from the order total", async () => {
    const { admin, order } = await setup();
    await expect(
      confirmManualPayment(db, admin, { ...confirmation(order), amountReceived: order.totalAmount - 1 }),
    ).rejects.toMatchObject({ code: "amount_mismatch" });
    expect((await db.order.findUniqueOrThrow({ where: { id: order.id } })).status).toBe("PENDING_PAYMENT");
    expect(await db.auditLog.count()).toBe(0);
  });

  it("cannot confirm the same order twice", async () => {
    const { admin, order } = await setup();
    await confirmManualPayment(db, admin, confirmation(order));
    await expect(confirmManualPayment(db, admin, confirmation(order, "VIR-OTHER-1"))).rejects.toMatchObject({
      code: "order_not_awaiting_payment",
    });
  });

  it("never lets one bank transfer confirm two orders", async () => {
    const { admin, order } = await setup();
    const second = await createOrder(db, { user: await createUser(db) });
    await confirmManualPayment(db, admin, confirmation(order, "VIR-SHARED-7"));

    await expect(confirmManualPayment(db, admin, confirmation(second, "VIR-SHARED-7"))).rejects.toMatchObject({
      code: "transfer_reference_already_used",
    });
    expect((await db.order.findUniqueOrThrow({ where: { id: second.id } })).status).toBe("PENDING_PAYMENT");
  });

  it("only applies to manual payment methods", async () => {
    const { admin, order } = await setup({ paymentMethod: "cmi" });
    await expect(confirmManualPayment(db, admin, confirmation(order))).rejects.toBeInstanceOf(PaymentRuleError);
  });

  it("lets staff reject a declared transfer, sending the order back to pending payment", async () => {
    const { admin, order } = await setup({ status: "PAYMENT_PROCESSING" });

    await rejectManualPayment(db, admin, {
      orderReference: order.reference,
      reason: "No matching credit on the statement",
      customerNote: "We have not received your transfer yet.",
    });

    const updated = await db.order.findUniqueOrThrow({ where: { id: order.id }, include: { events: true } });
    expect(updated.status).toBe("PENDING_PAYMENT");
    expect(updated.events).toEqual([
      expect.objectContaining({ toStatus: "PENDING_PAYMENT", note: "We have not received your transfer yet." }),
    ]);
    await expect(db.auditLog.findFirstOrThrow({ where: { action: "payment.manual.rejected" } })).resolves.toMatchObject(
      {
        metadata: expect.objectContaining({ reason: "No matching credit on the statement" }),
      },
    );
  });
});
