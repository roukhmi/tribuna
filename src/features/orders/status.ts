import { OrderStatus } from "@/generated/prisma/enums";

/**
 * Order lifecycle — the only place that decides which status changes are allowed
 * and what may cause them. Pure module: unit-tested exhaustively.
 *
 *   PENDING_PAYMENT ─► PAYMENT_PROCESSING ─► PAID ─► PROCESSING ─► ACTIVE ─► EXPIRED
 *        │   ▲                 │
 *        │   └──── failed ─────┘
 *        └─► CANCELLED
 *   PAID · PROCESSING · ACTIVE ─► REFUNDED
 */
export { OrderStatus };
export type OrderStatusValue = (typeof OrderStatus)[keyof typeof OrderStatus];

export type TransitionCause =
  /** A verified (signed) event from a payment provider. */
  | "provider_event"
  /** Staff confirmed an offline payment (bank transfer). Always audit-logged. */
  | "manual_payment_verification"
  /** Staff found that a declared offline payment was not received. */
  | "manual_payment_rejection"
  /** Staff recorded a refund made outside a provider (e.g. a bank transfer back). */
  | "manual_refund"
  | "customer_action"
  | "staff_action"
  | "system_job";

type TransitionTable = Record<OrderStatusValue, Partial<Record<OrderStatusValue, readonly TransitionCause[]>>>;

const TRANSITIONS: TransitionTable = {
  PENDING_PAYMENT: {
    // Card payment started at the provider, or a customer declaring "I've sent the transfer".
    PAYMENT_PROCESSING: ["provider_event", "customer_action"],
    PAID: ["provider_event", "manual_payment_verification"],
    CANCELLED: ["customer_action", "staff_action", "system_job"],
  },
  PAYMENT_PROCESSING: {
    PAID: ["provider_event", "manual_payment_verification"],
    PENDING_PAYMENT: ["provider_event", "manual_payment_rejection"],
    CANCELLED: ["staff_action", "system_job"],
  },
  PAID: {
    PROCESSING: ["staff_action"],
    REFUNDED: ["provider_event", "manual_refund"],
  },
  PROCESSING: {
    ACTIVE: ["staff_action"],
    REFUNDED: ["provider_event", "manual_refund"],
  },
  ACTIVE: {
    EXPIRED: ["system_job"],
    REFUNDED: ["provider_event", "manual_refund"],
  },
  EXPIRED: {},
  CANCELLED: {},
  REFUNDED: {},
};

export const ORDER_STATUSES = Object.values(OrderStatus) as OrderStatusValue[];

/** Statuses from which nothing can happen any more. */
export const TERMINAL_STATUSES: readonly OrderStatusValue[] = ORDER_STATUSES.filter(
  (status) => Object.keys(TRANSITIONS[status]).length === 0,
);

/** The order has not been paid yet. */
export const AWAITING_PAYMENT_STATUSES: readonly OrderStatusValue[] = ["PENDING_PAYMENT", "PAYMENT_PROCESSING"];

/** A verified payment was received (refunds aside). */
export const PAID_STATUSES: readonly OrderStatusValue[] = ["PAID", "PROCESSING", "ACTIVE", "EXPIRED"];

export function allowedCauses(from: OrderStatusValue, to: OrderStatusValue): readonly TransitionCause[] {
  return TRANSITIONS[from][to] ?? [];
}

export function canTransition(from: OrderStatusValue, to: OrderStatusValue, cause: TransitionCause): boolean {
  return allowedCauses(from, to).includes(cause);
}

export function nextStatuses(from: OrderStatusValue): OrderStatusValue[] {
  return Object.keys(TRANSITIONS[from]) as OrderStatusValue[];
}

export class InvalidTransitionError extends Error {
  constructor(
    public readonly from: OrderStatusValue,
    public readonly to: OrderStatusValue,
    public readonly transitionCause: TransitionCause,
  ) {
    super(`Order cannot go from ${from} to ${to} (cause: ${transitionCause})`);
    this.name = "InvalidTransitionError";
  }
}

export function assertTransition(from: OrderStatusValue, to: OrderStatusValue, cause: TransitionCause): void {
  if (!canTransition(from, to, cause)) throw new InvalidTransitionError(from, to, cause);
}
