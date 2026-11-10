import { afterAll, beforeEach, describe, expect, it } from "vitest";
import { CONTACT_RATE_LIMITS, submitContactRequest } from "@/features/support/contact";
import { db } from "@/server/db";
import { consumeRateLimit } from "@/server/rate-limit";
import { resetDatabase } from "../../support/db";

beforeEach(() => resetDatabase(db));
afterAll(() => db.$disconnect());

const request = (overrides: Record<string, string> = {}) => ({
  name: "Youssef Benali",
  email: "youssef@example.test",
  phone: "",
  topic: "PAYMENT",
  orderReference: "ord-7kq2-m9xa",
  message: "I made a bank transfer this morning, can you confirm it?",
  locale: "en",
  website: "",
  ...overrides,
});

const context = { ipAddress: "198.51.100.10", userAgent: "vitest" };

describe("contact requests", () => {
  it("creates a support ticket with a reference and the first message", async () => {
    const result = await submitContactRequest(db, request(), context);

    expect(result).toMatchObject({ status: "sent", email: "youssef@example.test" });
    const reference = result.status === "sent" ? result.reference : "";
    expect(reference).toMatch(/^TKT-[0-9A-HJKMNP-TV-Z]{4}-[0-9A-HJKMNP-TV-Z]{4}$/);

    const ticket = await db.supportTicket.findUniqueOrThrow({ where: { reference }, include: { messages: true } });
    expect(ticket).toMatchObject({
      name: "Youssef Benali",
      email: "youssef@example.test",
      category: "PAYMENT",
      status: "OPEN",
      locale: "en",
      subject: "PAYMENT · ORD-7KQ2-M9XA",
    });
    expect(ticket.messages).toEqual([
      expect.objectContaining({ authorType: "CUSTOMER", body: request().message, isInternal: false }),
    ]);
  });

  it("returns field errors and stores nothing for invalid input", async () => {
    const result = await submitContactRequest(db, request({ email: "nope", message: "short" }), context);
    expect(result).toEqual({ status: "invalid", fieldErrors: { email: "email", message: "message" } });
    expect(await db.supportTicket.count()).toBe(0);
  });

  it("answers bots that fill the honeypot normally, but stores nothing", async () => {
    const result = await submitContactRequest(db, request({ website: "https://spam.example" }), context);
    expect(result.status).toBe("sent");
    expect(await db.supportTicket.count()).toBe(0);
  });

  it("limits the number of messages per email address", async () => {
    for (let i = 0; i < CONTACT_RATE_LIMITS.perEmail.limit; i += 1) {
      const result = await submitContactRequest(db, request(), { ...context, ipAddress: `203.0.113.${i}` });
      expect(result.status).toBe("sent");
    }
    const blocked = await submitContactRequest(db, request(), { ...context, ipAddress: "203.0.113.99" });
    expect(blocked).toEqual({ status: "rate_limited" });
    expect(await db.supportTicket.count()).toBe(CONTACT_RATE_LIMITS.perEmail.limit);
  });

  it("limits the number of messages per IP address", async () => {
    for (let i = 0; i < CONTACT_RATE_LIMITS.perIp.limit; i += 1) {
      await submitContactRequest(db, request({ email: `person${i}@example.test` }), context);
    }
    const blocked = await submitContactRequest(db, request({ email: "another@example.test" }), context);
    expect(blocked).toEqual({ status: "rate_limited" });
  });
});

describe("rate limiter", () => {
  it("allows up to the limit, then blocks until the window ends", async () => {
    const rule = { limit: 2, windowMs: 400 };
    expect((await consumeRateLimit(db, "test:window", rule)).allowed).toBe(true);
    expect((await consumeRateLimit(db, "test:window", rule)).allowed).toBe(true);
    const blocked = await consumeRateLimit(db, "test:window", rule);
    expect(blocked.allowed).toBe(false);
    expect(blocked.retryAfterMs).toBeGreaterThan(0);

    await new Promise((resolve) => setTimeout(resolve, rule.windowMs + 50));
    expect((await consumeRateLimit(db, "test:window", rule)).allowed).toBe(true);
  });

  it("counts concurrent requests atomically", async () => {
    const rule = { limit: 5, windowMs: 60_000 };
    const results = await Promise.all(Array.from({ length: 12 }, () => consumeRateLimit(db, "test:burst", rule)));
    expect(results.filter((result) => result.allowed)).toHaveLength(5);
  });
});
