/**
 * Development only: a demo customer whose orders cover every status, so the
 * customer area can be reviewed without placing and verifying orders by hand.
 *
 * Orders go through the real code paths (checkout, "I've made the transfer",
 * staff verification, cancellation), so their timelines and audit logs are
 * exactly what production would record. The activation step, which belongs to
 * the admin area (Phase 8), is simulated here.
 *
 * Run by `npm run db:seed` when SEED_DEMO_DATA=true; refused when NODE_ENV=production.
 */
import { randomUUID } from "node:crypto";
import { createOrder, type CheckoutCustomer } from "../src/features/orders/checkout";
import { cancelOrder, declareTransfer } from "../src/features/orders/customer-actions";
import { transitionOrder } from "../src/features/orders/transitions";
import { confirmManualPayment } from "../src/features/payments/manual-payments";
import { createCredentialUser } from "../src/server/accounts/credential-user";
import { ROLE_DEFINITIONS } from "../src/server/authz/permissions";
import type { StaffContext } from "../src/server/authz/staff";
import type { Db } from "../src/server/create-db";

type DemoOptions = { email: string; password: string; currency: string; adminEmail?: string };

export async function seedDemoData(db: Db, options: DemoOptions): Promise<string> {
  const email = options.email.trim().toLowerCase();
  if (await db.user.findUnique({ where: { email }, select: { id: true } })) {
    return `• Demo customer ${email} already exists — left unchanged.`;
  }
  const user = await createCredentialUser(db, {
    name: "Demo Customer",
    email,
    password: options.password,
    roleKey: "customer",
    locale: "en",
  });
  const customer: CheckoutCustomer = { id: user.id, name: user.name, email: user.email, locale: "en" };
  const order = async (months: number) => {
    const result = await createOrder(
      db,
      customer,
      { durationMonths: months, paymentMethod: "bank_transfer", checkoutToken: randomUUID() },
      { currency: options.currency, enabledPaymentMethods: ["bank_transfer"] },
    );
    if (result.status !== "created") throw new Error(`Demo order for ${months} months: ${result.status}`);
    return result.reference;
  };

  const admin = options.adminEmail
    ? await db.user.findUnique({ where: { email: options.adminEmail.trim().toLowerCase() } })
    : null;
  const staff: StaffContext | null = admin
    ? {
        userId: admin.id,
        email: admin.email,
        name: admin.name,
        roleKey: "admin",
        roleName: ROLE_DEFINITIONS.admin.name,
        permissions: ROLE_DEFINITIONS.admin.permissions,
      }
    : null;

  const verified = async (months: number) => {
    const reference = await order(months);
    await declareTransfer(db, customer, { reference, payerName: "Demo Customer" });
    if (!staff) return null;
    const saved = await db.order.findUniqueOrThrow({ where: { reference } });
    await confirmManualPayment(db, staff, {
      orderReference: reference,
      transferReference: `DEMO-${reference}`,
      amountReceived: saved.totalAmount,
      currency: saved.currency,
      note: "Demo data",
    });
    return reference;
  };

  // 1. Active subscription (activation simulated: the admin area comes in Phase 8).
  const active = await verified(1);
  if (active && staff) {
    const saved = await db.order.findUniqueOrThrow({ where: { reference: active }, include: { items: true } });
    const item = saved.items[0]!;
    const plan = await db.plan.findUniqueOrThrow({ where: { id: item.planId } });
    const actor = { type: "STAFF" as const, id: staff.userId, label: staff.email };
    await db.$transaction(async (tx) => {
      await transitionOrder(tx, { orderId: saved.id, from: "PAID", to: "PROCESSING", cause: "staff_action", actor });
      await transitionOrder(tx, { orderId: saved.id, from: "PROCESSING", to: "ACTIVE", cause: "staff_action", actor });
      const startsAt = new Date();
      const endsAt = new Date(startsAt);
      endsAt.setMonth(endsAt.getMonth() + item.durationMonths);
      await tx.subscription.create({
        data: {
          userId: user.id,
          orderId: saved.id,
          planId: plan.id,
          status: "ACTIVE",
          startsAt,
          endsAt,
          maxDevices: plan.maxDevices,
        },
      });
    });
  }

  // 2. Payment verified, activation in progress.
  const processing = await verified(3);
  if (processing && staff) {
    const saved = await db.order.findUniqueOrThrow({ where: { reference: processing } });
    await db.$transaction((tx) =>
      transitionOrder(tx, {
        orderId: saved.id,
        from: "PAID",
        to: "PROCESSING",
        cause: "staff_action",
        actor: { type: "STAFF", id: staff.userId, label: staff.email },
      }),
    );
  }

  // 3. Cancelled before payment.
  const cancelled = await order(1);
  await cancelOrder(db, customer, { reference: cancelled });

  // 4. Transfer declared, payment under review.
  const review = await order(6);
  await declareTransfer(db, customer, { reference: review });

  // 5. Waiting for the transfer.
  await order(12);

  return `✓ Demo customer created: ${email} (${staff ? "orders in every status" : "no admin account, so no verified orders"})`;
}
