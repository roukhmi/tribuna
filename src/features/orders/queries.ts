import type { Locale } from "@/i18n/config";
import { localize, localizedTextSchema } from "@/lib/localized";
import type { DbClient } from "@/server/create-db";
import { normalizeReference, REFERENCE_PATTERN } from "./reference";
import type { OrderStatusValue } from "./status";

/**
 * Read models for the customer area. Every query takes the customer's id and
 * filters on it: there is no way to read someone else's order from here.
 */
export type CustomerOrderSummary = {
  id: string;
  reference: string;
  status: OrderStatusValue;
  createdAt: Date;
  totalAmount: number;
  currency: string;
  paymentMethod: string;
  planName: string;
  durationMonths: number | null;
};

export type CustomerOrderEvent = {
  id: string;
  fromStatus: OrderStatusValue | null;
  toStatus: OrderStatusValue;
  note: string | null;
  createdAt: Date;
};

export type CustomerOrderDetail = CustomerOrderSummary & {
  events: CustomerOrderEvent[];
  subscription: { status: string; startsAt: Date | null; endsAt: Date | null } | null;
};

const summarySelect = {
  id: true,
  reference: true,
  status: true,
  createdAt: true,
  totalAmount: true,
  currency: true,
  paymentMethod: true,
  items: { select: { planName: true, durationMonths: true }, take: 1, orderBy: { createdAt: "asc" } },
} as const;

type SummaryRow = {
  id: string;
  reference: string;
  status: OrderStatusValue;
  createdAt: Date;
  totalAmount: number;
  currency: string;
  paymentMethod: string;
  items: Array<{ planName: unknown; durationMonths: number }>;
};

function toSummary(row: SummaryRow, locale: Locale): CustomerOrderSummary {
  const item = row.items[0];
  const name = localizedTextSchema.safeParse(item?.planName);
  return {
    id: row.id,
    reference: row.reference,
    status: row.status,
    createdAt: row.createdAt,
    totalAmount: row.totalAmount,
    currency: row.currency,
    paymentMethod: row.paymentMethod,
    planName: name.success ? localize(name.data, locale) : "",
    durationMonths: item?.durationMonths ?? null,
  };
}

export async function listCustomerOrders(
  db: DbClient,
  userId: string,
  locale: Locale,
  { take }: { take?: number } = {},
): Promise<CustomerOrderSummary[]> {
  const rows = await db.order.findMany({
    where: { userId },
    orderBy: { createdAt: "desc" },
    take,
    select: summarySelect,
  });
  return rows.map((row) => toSummary(row, locale));
}

export async function getCustomerOrder(
  db: DbClient,
  userId: string,
  rawReference: string,
  locale: Locale,
): Promise<CustomerOrderDetail | null> {
  const reference = normalizeReference(rawReference);
  if (!REFERENCE_PATTERN.test(reference) || !reference.startsWith("ORD-")) return null;

  const row = await db.order.findFirst({
    where: { reference, userId },
    select: {
      ...summarySelect,
      events: {
        orderBy: { createdAt: "asc" },
        select: { id: true, fromStatus: true, toStatus: true, note: true, createdAt: true },
      },
      subscription: { select: { status: true, startsAt: true, endsAt: true } },
    },
  });
  if (!row) return null;
  return { ...toSummary(row, locale), events: row.events, subscription: row.subscription };
}

/** The customer's current subscription, if one is active today. */
export async function getActiveSubscription(db: DbClient, userId: string, locale: Locale, now = new Date()) {
  const subscription = await db.subscription.findFirst({
    where: { userId, status: "ACTIVE", OR: [{ endsAt: null }, { endsAt: { gt: now } }] },
    orderBy: { endsAt: "desc" },
    select: { endsAt: true, plan: { select: { name: true } }, order: { select: { reference: true } } },
  });
  if (!subscription) return null;
  const name = localizedTextSchema.safeParse(subscription.plan.name);
  return {
    endsAt: subscription.endsAt,
    planName: name.success ? localize(name.data, locale) : "",
    orderReference: subscription.order.reference,
  };
}
