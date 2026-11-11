import type { OrderStatusValue } from "./status";

/**
 * The customer-facing progress of an order, step by step. Pure (unit-tested).
 * Cancelled and refunded orders have no progress to show: the page explains them instead.
 */
export const TRACKER_STEPS = ["placed", "payment", "verification", "activation", "active"] as const;
export type TrackerStep = (typeof TRACKER_STEPS)[number];
export type StepState = "done" | "current" | "upcoming";

/** Index of the step the order is on; a value past the last step means everything is done. */
const CURRENT_STEP: Partial<Record<OrderStatusValue, number>> = {
  PENDING_PAYMENT: 1,
  PAYMENT_PROCESSING: 2,
  PAID: 3,
  PROCESSING: 3,
  ACTIVE: TRACKER_STEPS.length,
  EXPIRED: TRACKER_STEPS.length,
};

export function trackerSteps(status: OrderStatusValue): Array<{ step: TrackerStep; state: StepState }> | null {
  const current = CURRENT_STEP[status];
  if (current === undefined) return null;
  return TRACKER_STEPS.map((step, index) => ({
    step,
    state: index < current ? "done" : index === current ? "current" : "upcoming",
  }));
}
