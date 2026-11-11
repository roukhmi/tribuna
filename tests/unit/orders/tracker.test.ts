import { describe, expect, it } from "vitest";
import { ORDER_STATUSES, type OrderStatusValue } from "@/features/orders/status";
import { trackerSteps } from "@/features/orders/tracker";

const states = (status: OrderStatusValue) => trackerSteps(status)?.map((step) => step.state);

describe("order tracker", () => {
  it("shows where an order stands, one current step at a time", () => {
    expect(states("PENDING_PAYMENT")).toEqual(["done", "current", "upcoming", "upcoming", "upcoming"]);
    expect(states("PAYMENT_PROCESSING")).toEqual(["done", "done", "current", "upcoming", "upcoming"]);
    expect(states("PAID")).toEqual(["done", "done", "done", "current", "upcoming"]);
    expect(states("PROCESSING")).toEqual(["done", "done", "done", "current", "upcoming"]);
    expect(states("ACTIVE")).toEqual(["done", "done", "done", "done", "done"]);
  });

  it("has no progress to show for cancelled or refunded orders", () => {
    expect(trackerSteps("CANCELLED")).toBeNull();
    expect(trackerSteps("REFUNDED")).toBeNull();
  });

  it("never shows more than one current step", () => {
    for (const status of ORDER_STATUSES) {
      const current = trackerSteps(status)?.filter((step) => step.state === "current") ?? [];
      expect(current.length, status).toBeLessThanOrEqual(1);
    }
  });
});
