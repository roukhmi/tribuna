import { randomUUID } from "node:crypto";
import { afterAll, beforeEach, describe, expect, it } from "vitest";
import { seedCatalog } from "../../../prisma/catalog";
import { seedDemoData } from "../../../prisma/demo-data";
import { createOrder, type CheckoutCustomer } from "@/features/orders/checkout";
import { cancelOrder, declareTransfer } from "@/features/orders/customer-actions";
import { getActiveSubscription, getCustomerOrder, listCustomerOrders } from "@/features/orders/queries";
import { confirmManualPayment } from "@/features/payments/manual-payments";
import { db } from "@/server/db";
import { resetDatabase } from "../../support/db";
import { createUser, staffContextFor } from "../../support/factories";

let customer: CheckoutCustomer;

async function placeOrder(who: CheckoutCustomer = customer, months = 6) {
  const result = await createOrder(
    db,
    who,
    { durationMonths: months, paymentMethod: "bank_transfer", checkoutToken: randomUUID() },
    { currency: "EUR", enabledPaymentMethods: ["bank_transfer"] },
  );
  if (result.status !== "created") throw new Error(result.status);
  return result.reference;
}

async function newCustomer(): Promise<CheckoutCustomer> {
  const user = await createUser(db);
  return { id: user.id, name: user.name, email: user.email, locale: "en" };
}

beforeEach(async () => {
  await resetDatabase(db);
  await seedCatalog(db);
  customer = await newCustomer();
});
afterAll(() => db.$disconnect());

describe("I've made the transfer", () => {
  it("puts the order under review and records who paid", async () => {
    const reference = await placeOrder();
    const result = await declareTransfer(db, customer, { reference: reference.toLowerCase(), payerName: " Ana Ruiz " });
    expect(result).toEqual({ status: "updated", reference });

    const order = await db.order.findUniqueOrThrow({ where: { reference }, include: { payments: true, events: true } });
    expect(order.status).toBe("PAYMENT_PROCESSING");
    expect(order.payments).toMatchObject([{ status: "PROCESSING", metadata: { payerName: "Ana Ruiz" } }]);
    expect(order.events.map((event) => event.toStatus)).toEqual(["PENDING_PAYMENT", "PAYMENT_PROCESSING"]);
    expect(
      await db.auditLog.count({ where: { entityId: order.id, action: "order.status_changed", actorId: customer.id } }),
    ).toBe(1);
  });

  it("only works once, and only on the customer's own order", async () => {
    const reference = await placeOrder();
    const stranger = await newCustomer();
    expect(await declareTransfer(db, stranger, { reference })).toEqual({ status: "not_found" });

    await declareTransfer(db, customer, { reference });
    expect(await declareTransfer(db, customer, { reference })).toEqual({ status: "changed" });
  });

  it("rejects an overly long payer name", async () => {
    const reference = await placeOrder();
    expect(await declareTransfer(db, customer, { reference, payerName: "x".repeat(101) })).toEqual({
      status: "invalid",
      field: "payerName",
    });
  });

  it("leads to a verified payment once staff confirm the transfer", async () => {
    const reference = await placeOrder();
    await declareTransfer(db, customer, { reference });
    const admin = await createUser(db, "admin");
    await confirmManualPayment(db, staffContextFor(admin, "admin"), {
      orderReference: reference,
      transferReference: "BANK-REF-001",
      amountReceived: 3_499,
      currency: "EUR",
    });
    const order = await db.order.findUniqueOrThrow({ where: { reference }, include: { payments: true } });
    expect(order.status).toBe("PAID");
    expect(order.payments).toMatchObject([{ status: "SUCCEEDED", providerRef: "BANK-REF-001" }]);
  });
});

describe("cancelling", () => {
  it("cancels an unpaid order", async () => {
    const reference = await placeOrder();
    expect(await cancelOrder(db, customer, { reference })).toEqual({ status: "updated", reference });
    const order = await db.order.findUniqueOrThrow({ where: { reference }, include: { payments: true } });
    expect(order.status).toBe("CANCELLED");
    expect(order.cancelledAt).toBeInstanceOf(Date);
    expect(order.payments).toMatchObject([{ status: "CANCELLED" }]);
  });

  it("is no longer possible once the transfer is declared", async () => {
    const reference = await placeOrder();
    await declareTransfer(db, customer, { reference });
    expect(await cancelOrder(db, customer, { reference })).toEqual({ status: "changed" });
  });

  it("never touches someone else's order", async () => {
    const reference = await placeOrder();
    expect(await cancelOrder(db, await newCustomer(), { reference })).toEqual({ status: "not_found" });
    expect((await db.order.findUniqueOrThrow({ where: { reference } })).status).toBe("PENDING_PAYMENT");
  });
});

describe("the customer's view of their orders", () => {
  it("lists only their own orders, newest first, in their language", async () => {
    const older = await placeOrder(customer, 1);
    const newer = await placeOrder(customer, 12);
    await placeOrder(await newCustomer());

    const orders = await listCustomerOrders(db, customer.id, "es");
    expect(orders.map((order) => order.reference)).toEqual([newer, older]);
    expect(orders[0]).toMatchObject({ planName: "Suscripción", durationMonths: 12, totalAmount: 4_999 });
  });

  it("opens an order only for its owner", async () => {
    const reference = await placeOrder();
    await declareTransfer(db, customer, { reference });

    const detail = await getCustomerOrder(db, customer.id, reference, "en");
    expect(detail?.events.map((event) => event.toStatus)).toEqual(["PENDING_PAYMENT", "PAYMENT_PROCESSING"]);
    expect(await getCustomerOrder(db, (await newCustomer()).id, reference, "en")).toBeNull();
    expect(await getCustomerOrder(db, customer.id, "not-a-reference", "en")).toBeNull();
  });
});

describe("development demo data", () => {
  it("creates a demo customer whose orders cover every step, through the real flows", async () => {
    const admin = await createUser(db, "admin");
    const message = await seedDemoData(db, {
      email: "demo@example.test",
      password: "Demo-Password-123",
      currency: "EUR",
      adminEmail: admin.email,
    });
    expect(message).toContain("every status");

    const demo = await db.user.findUniqueOrThrow({ where: { email: "demo@example.test" } });
    const statuses = (await listCustomerOrders(db, demo.id, "en")).map((order) => order.status).sort();
    expect(statuses).toEqual(["ACTIVE", "CANCELLED", "PAYMENT_PROCESSING", "PENDING_PAYMENT", "PROCESSING"]);
    expect(await getActiveSubscription(db, demo.id, "en")).toMatchObject({ planName: "Subscription" });

    // Running the seed again leaves the demo account alone.
    expect(await seedDemoData(db, { email: "demo@example.test", password: "x".repeat(12), currency: "EUR" })).toContain(
      "already exists",
    );
  });
});
