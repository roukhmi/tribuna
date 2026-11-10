import { describe, expect, it } from "vitest";
import {
  allowedCauses,
  assertTransition,
  canTransition,
  InvalidTransitionError,
  nextStatuses,
  ORDER_STATUSES,
  TERMINAL_STATUSES,
  type OrderStatusValue,
  type TransitionCause,
} from "@/features/orders/status";

const ALL_CAUSES: TransitionCause[] = [
  "provider_event",
  "manual_payment_verification",
  "manual_payment_rejection",
  "manual_refund",
  "customer_action",
  "staff_action",
  "system_job",
];

const causesLeadingTo = (target: OrderStatusValue) =>
  new Set(ORDER_STATUSES.flatMap((from) => allowedCauses(from, target)));

describe("order state machine", () => {
  it("has exactly the eight statuses of the specification", () => {
    expect(ORDER_STATUSES).toEqual([
      "PENDING_PAYMENT",
      "PAYMENT_PROCESSING",
      "PAID",
      "PROCESSING",
      "ACTIVE",
      "EXPIRED",
      "CANCELLED",
      "REFUNDED",
    ]);
  });

  it("only a verified provider event or a staff payment verification can mark an order paid", () => {
    expect(causesLeadingTo("PAID")).toEqual(new Set(["provider_event", "manual_payment_verification"]));
  });

  it("only a provider event or a recorded manual refund can mark an order refunded", () => {
    expect(causesLeadingTo("REFUNDED")).toEqual(new Set(["provider_event", "manual_refund"]));
  });

  it("never lets customers pay, activate or refund an order themselves", () => {
    for (const from of ORDER_STATUSES) {
      for (const to of ["PAID", "PROCESSING", "ACTIVE", "REFUNDED"] as const) {
        expect(canTransition(from, to, "customer_action")).toBe(false);
      }
    }
  });

  it("only staff activate a subscription, and only after processing started", () => {
    expect(causesLeadingTo("ACTIVE")).toEqual(new Set(["staff_action"]));
    expect(ORDER_STATUSES.filter((from) => allowedCauses(from, "ACTIVE").length > 0)).toEqual(["PROCESSING"]);
  });

  it("only the scheduled job expires an order", () => {
    expect(causesLeadingTo("EXPIRED")).toEqual(new Set(["system_job"]));
  });

  it("treats expired, cancelled and refunded as terminal", () => {
    expect([...TERMINAL_STATUSES].sort()).toEqual(["CANCELLED", "EXPIRED", "REFUNDED"]);
    for (const status of TERMINAL_STATUSES) expect(nextStatuses(status)).toEqual([]);
  });

  it("does not allow cancelling an order once it is paid", () => {
    for (const from of ["PAID", "PROCESSING", "ACTIVE"] as const) {
      for (const cause of ALL_CAUSES) expect(canTransition(from, "CANCELLED", cause)).toBe(false);
    }
  });

  it("never transitions a status to itself", () => {
    for (const status of ORDER_STATUSES) expect(nextStatuses(status)).not.toContain(status);
  });

  it("throws a descriptive error for a forbidden transition", () => {
    expect(() => assertTransition("PENDING_PAYMENT", "ACTIVE", "staff_action")).toThrow(InvalidTransitionError);
    expect(() => assertTransition("PENDING_PAYMENT", "PAID", "customer_action")).toThrow(
      /PENDING_PAYMENT to PAID \(cause: customer_action\)/,
    );
    expect(() => assertTransition("PENDING_PAYMENT", "PAID", "manual_payment_verification")).not.toThrow();
  });
});
