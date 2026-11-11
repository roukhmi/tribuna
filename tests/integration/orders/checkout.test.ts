import { randomUUID } from "node:crypto";
import { afterAll, beforeEach, describe, expect, it } from "vitest";
import { seedCatalog } from "../../../prisma/catalog";
import { createOrder, ORDER_LIMITS, type CheckoutCustomer } from "@/features/orders/checkout";
import { db } from "@/server/db";
import { resetDatabase } from "../../support/db";
import { createUser } from "../../support/factories";

const OPTIONS = { currency: "EUR", enabledPaymentMethods: ["bank_transfer"] };

let customer: CheckoutCustomer;

beforeEach(async () => {
  await resetDatabase(db);
  await seedCatalog(db);
  const user = await createUser(db);
  customer = { id: user.id, name: user.name, email: user.email, locale: "fr" };
});
afterAll(() => db.$disconnect());

const checkout = (overrides: Record<string, unknown> = {}, who = customer) =>
  createOrder(
    db,
    who,
    { durationMonths: "12", paymentMethod: "bank_transfer", checkoutToken: randomUUID(), ...overrides },
    OPTIONS,
  );

describe("checkout", () => {
  it("creates an order awaiting payment, priced from the database", async () => {
    const result = await checkout({ amount: 1, totalAmount: 1 });
    expect(result.status).toBe("created");
    if (result.status !== "created") return;

    const order = await db.order.findUniqueOrThrow({
      where: { id: result.orderId },
      include: { items: true, events: true, payments: true },
    });
    expect(order).toMatchObject({
      reference: result.reference,
      status: "PENDING_PAYMENT",
      totalAmount: 4_999,
      currency: "EUR",
      paymentMethod: "bank_transfer",
      customerEmail: customer.email,
      locale: "fr",
    });
    expect(order.reference).toMatch(/^ORD-[0-9A-Z]{4}-[0-9A-Z]{4}$/);
    expect(order.items).toMatchObject([{ durationMonths: 12, unitAmount: 4_999, planName: { fr: "Abonnement" } }]);
    expect(order.events).toMatchObject([{ fromStatus: null, toStatus: "PENDING_PAYMENT", actorType: "CUSTOMER" }]);
    expect(order.payments).toMatchObject([{ provider: "bank_transfer", status: "PENDING", amount: 4_999 }]);

    const audit = await db.auditLog.findFirstOrThrow({ where: { action: "order.created", entityId: order.id } });
    expect(audit).toMatchObject({ actorType: "CUSTOMER", actorId: customer.id });
  });

  it("returns the same order when the same form is submitted twice", async () => {
    const checkoutToken = randomUUID();
    const [first, second] = await Promise.all([checkout({ checkoutToken }), checkout({ checkoutToken })]);
    const references = [first, second].map((result) => ("reference" in result ? result.reference : null));
    expect(references[0]).toBeTruthy();
    expect(references[0]).toBe(references[1]);
    expect([first.status, second.status].sort()).toEqual(["created", "existing"]);
    expect(await db.order.count()).toBe(1);
  });

  it("never lets another customer reuse a checkout token", async () => {
    const checkoutToken = randomUUID();
    await checkout({ checkoutToken });
    const other = await createUser(db);
    const result = await checkout(
      { checkoutToken },
      { id: other.id, name: other.name, email: other.email, locale: "en" },
    );
    expect(result).toEqual({ status: "invalid" });
  });

  it("refuses durations that are not sold", async () => {
    expect(await checkout({ durationMonths: "2" })).toEqual({ status: "unavailable" });
    expect(await checkout({ durationMonths: "abc" })).toEqual({ status: "invalid" });
  });

  it("refuses payment methods that are not enabled", async () => {
    expect(await checkout({ paymentMethod: "cmi" })).toEqual({ status: "payment_method_unavailable" });
  });

  it("limits how many unpaid orders a customer can have", async () => {
    for (let index = 0; index < ORDER_LIMITS.maxAwaitingPayment; index += 1) {
      expect((await checkout()).status).toBe("created");
    }
    expect(await checkout()).toEqual({ status: "too_many_open" });
  });
});
