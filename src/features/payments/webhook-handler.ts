import { logger } from "@/server/logger";
import { WebhookVerificationError } from "./errors";
import type { PaymentProvider, ProcessOutcome, VerifiedPaymentEvent } from "./types";

export const MAX_WEBHOOK_BODY_BYTES = 64 * 1024;

type Dependencies = {
  process: (event: VerifiedPaymentEvent) => Promise<ProcessOutcome>;
};

/**
 * Generic provider callback handling. The provider verifies authenticity on the
 * exact raw body it received (signatures break if the body is re-serialized);
 * only a verified event reaches `process`. Errors other than verification
 * failures propagate (HTTP 500), so the provider retries later.
 */
export async function handlePaymentWebhook(
  provider: PaymentProvider,
  request: Request,
  dependencies: Dependencies,
): Promise<Response> {
  const webhook = provider.webhook;
  if (!webhook) return new Response("Not found", { status: 404 });

  const declaredLength = Number(request.headers.get("content-length") ?? "0");
  if (declaredLength > MAX_WEBHOOK_BODY_BYTES) return new Response("Payload too large", { status: 413 });
  const rawBody = await request.text();
  if (Buffer.byteLength(rawBody, "utf8") > MAX_WEBHOOK_BODY_BYTES) {
    return new Response("Payload too large", { status: 413 });
  }

  let event: VerifiedPaymentEvent;
  try {
    event = await webhook.verify({ rawBody, headers: request.headers });
  } catch (error) {
    if (error instanceof WebhookVerificationError) {
      logger.warn("payment.webhook.verification_failed", { provider: provider.id, reason: error.reason });
      return webhook.rejectResponse?.() ?? new Response("Invalid signature", { status: 400 });
    }
    throw error;
  }

  if (event.provider !== provider.id) {
    logger.error("payment.webhook.provider_id_mismatch", { route: provider.id, event: event.provider });
    return new Response("Invalid event", { status: 400 });
  }

  const outcome = await dependencies.process(event);
  logger.info("payment.webhook.handled", {
    provider: provider.id,
    eventId: event.eventId,
    type: event.type,
    outcome: outcome.outcome,
  });
  return webhook.respond?.(outcome) ?? Response.json({ received: true, outcome: outcome.outcome });
}
