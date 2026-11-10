import { createHmac, timingSafeEqual } from "node:crypto";
import { afterAll, beforeEach, describe, expect, it } from "vitest";
import { WebhookVerificationError } from "@/features/payments/errors";
import { processVerifiedPaymentEvent } from "@/features/payments/process-event";
import { createPaymentRegistry } from "@/features/payments/registry";
import type { PaymentProvider } from "@/features/payments/types";
import { handlePaymentWebhook, MAX_WEBHOOK_BODY_BYTES } from "@/features/payments/webhook-handler";
import { db } from "@/server/db";
import { resetDatabase } from "../../support/db";
import { createOrder, createUser } from "../../support/factories";

/**
 * A test-only provider signing its notifications with HMAC-SHA256, to exercise the
 * generic pipeline (raw body → verify → idempotent processing) end to end. Real
 * providers (CMI) plug into exactly the same hooks.
 */
const SECRET = "test-only-webhook-secret";
const sign = (body: string) => createHmac("sha256", SECRET).update(body).digest("hex");

type TestNotification = { id: string; order: string; txn: string; amount: number; currency: string };

const testProvider: PaymentProvider = {
  id: "testpay",
  flow: "redirect",
  displayName: "Test provider",
  supportedCurrencies: ["MAD"],
  initiate: async () => ({ kind: "redirect_url", url: "https://pay.example.test" }),
  webhook: {
    async verify({ rawBody, headers }) {
      const received = Buffer.from(headers.get("x-test-signature") ?? "");
      const expected = Buffer.from(sign(rawBody));
      if (received.length !== expected.length || !timingSafeEqual(received, expected)) {
        throw new WebhookVerificationError("bad_signature");
      }
      const body = JSON.parse(rawBody) as TestNotification;
      return {
        provider: "testpay",
        eventId: body.id,
        type: "payment.succeeded",
        orderReference: body.order,
        providerRef: body.txn,
        amount: body.amount,
        currency: body.currency,
        occurredAt: new Date(),
        payload: { id: body.id },
      };
    },
  },
};

const notify = (body: object, signature?: string) => {
  const raw = JSON.stringify(body);
  return new Request("http://localhost:3100/api/webhooks/testpay", {
    method: "POST",
    body: raw,
    headers: { "content-type": "application/json", "x-test-signature": signature ?? sign(raw) },
  });
};

const dependencies = {
  process: (event: Parameters<typeof processVerifiedPaymentEvent>[1]) => processVerifiedPaymentEvent(db, event),
};

beforeEach(() => resetDatabase(db));
afterAll(() => db.$disconnect());

async function pendingOrder() {
  return createOrder(db, { user: await createUser(db), paymentMethod: "testpay" });
}

describe("payment webhook pipeline", () => {
  it("accepts a correctly signed notification and marks the order paid", async () => {
    const order = await pendingOrder();
    const body = { id: "evt_1", order: order.reference, txn: "txn_1", amount: order.totalAmount, currency: "MAD" };

    const response = await handlePaymentWebhook(testProvider, notify(body), dependencies);

    expect(response.status).toBe(200);
    await expect(response.json()).resolves.toEqual({ received: true, outcome: "processed" });
    expect((await db.order.findUniqueOrThrow({ where: { id: order.id } })).status).toBe("PAID");
  });

  it("rejects a forged signature without touching the database", async () => {
    const order = await pendingOrder();
    const body = { id: "evt_2", order: order.reference, txn: "txn_2", amount: order.totalAmount, currency: "MAD" };

    const response = await handlePaymentWebhook(testProvider, notify(body, "0".repeat(64)), dependencies);

    expect(response.status).toBe(400);
    expect(await db.webhookEvent.count()).toBe(0);
    expect((await db.order.findUniqueOrThrow({ where: { id: order.id } })).status).toBe("PENDING_PAYMENT");
  });

  it("rejects a body modified after it was signed", async () => {
    const order = await pendingOrder();
    const original = { id: "evt_3", order: order.reference, txn: "txn_3", amount: 1, currency: "MAD" };
    const tampered = { ...original, amount: order.totalAmount };

    const response = await handlePaymentWebhook(
      testProvider,
      notify(tampered, sign(JSON.stringify(original))),
      dependencies,
    );

    expect(response.status).toBe(400);
    expect((await db.order.findUniqueOrThrow({ where: { id: order.id } })).status).toBe("PENDING_PAYMENT");
  });

  it("rejects oversized payloads before verifying them", async () => {
    const response = await handlePaymentWebhook(
      testProvider,
      notify({ padding: "x".repeat(MAX_WEBHOOK_BODY_BYTES) }),
      dependencies,
    );
    expect(response.status).toBe(413);
  });

  it("answers 404 for providers without a webhook (bank transfers are confirmed by staff)", async () => {
    const bankTransfer = createPaymentRegistry(["bank_transfer"], process.env).get("bank_transfer")!;
    const response = await handlePaymentWebhook(bankTransfer, notify({}), dependencies);
    expect(response.status).toBe(404);
  });
});
