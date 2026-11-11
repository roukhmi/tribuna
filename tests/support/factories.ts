import { randomUUID } from "node:crypto";
import { generateReference } from "@/features/orders/reference";
import type { OrderStatusValue } from "@/features/orders/status";
import { createCredentialUser } from "@/server/accounts/credential-user";
import { ROLE_DEFINITIONS, type RoleKey } from "@/server/authz/permissions";
import type { StaffContext } from "@/server/authz/staff";
import type { Db } from "@/server/create-db";

export const TEST_PASSWORD = "Correct-Horse-Battery-9";

export async function createUser(db: Db, roleKey: RoleKey = "customer") {
  const id = randomUUID().slice(0, 8);
  return createCredentialUser(db, {
    name: `${roleKey} ${id}`,
    email: `${roleKey}-${id}@example.test`,
    password: TEST_PASSWORD,
    roleKey,
  });
}

export function staffContextFor(
  user: { id: string; email: string; name: string },
  roleKey: Exclude<RoleKey, "customer">,
): StaffContext {
  const role = ROLE_DEFINITIONS[roleKey];
  return {
    userId: user.id,
    email: user.email,
    name: user.name,
    roleKey,
    roleName: role.name,
    permissions: [...role.permissions],
  };
}

type OrderOptions = {
  user: { id: string; name: string; email: string };
  paymentMethod?: string;
  status?: OrderStatusValue;
  amount?: number;
  currency?: string;
};

/** An order for one plan with an open (pending) payment row, like checkout creates. */
export async function createOrder(db: Db, options: OrderOptions) {
  const {
    user,
    paymentMethod = "bank_transfer",
    status = "PENDING_PAYMENT",
    amount = 9900,
    currency = "MAD",
  } = options;
  const name = { en: "Test plan", fr: "Offre test", es: "Plan de prueba" };
  const plan = await db.plan.create({
    data: {
      slug: `test-plan-${randomUUID().slice(0, 8)}`,
      name,
      isActive: true,
      prices: { create: { durationMonths: 1, amount, currency } },
    },
    include: { prices: true },
  });
  const price = plan.prices[0]!;

  return db.order.create({
    data: {
      reference: generateReference("ORD"),
      userId: user.id,
      status,
      paymentMethod,
      currency,
      subtotalAmount: amount,
      totalAmount: amount,
      customerName: user.name,
      customerEmail: user.email,
      items: {
        create: {
          planId: plan.id,
          planPriceId: price.id,
          planName: name,
          durationMonths: price.durationMonths,
          unitAmount: amount,
          totalAmount: amount,
        },
      },
      payments: { create: { provider: paymentMethod, amount, currency, status: "PENDING" } },
    },
  });
}
