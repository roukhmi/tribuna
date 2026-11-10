import { processVerifiedPaymentEvent } from "@/features/payments/process-event";
import { getPaymentRegistry } from "@/features/payments/server";
import { handlePaymentWebhook } from "@/features/payments/webhook-handler";
import { db } from "@/server/db";

/**
 * Server-to-server payment notifications: POST /api/webhooks/<provider id>.
 * Only enabled providers that implement a webhook are routed; everything else
 * is a 404. Payment status is never taken from the customer's browser.
 */
export async function POST(request: Request, context: RouteContext<"/api/webhooks/[provider]">) {
  const { provider: providerId } = await context.params;
  const provider = getPaymentRegistry().get(providerId);
  if (!provider?.webhook) return new Response("Not found", { status: 404 });

  return handlePaymentWebhook(provider, request, {
    process: (event) => processVerifiedPaymentEvent(db, event),
  });
}
