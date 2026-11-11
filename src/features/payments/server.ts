import "server-only";
import { env } from "@/server/env";
import { createPaymentRegistry, type PaymentRegistry } from "./registry";
import type { PaymentOrderSnapshot } from "./types";

let registry: PaymentRegistry | undefined;

/** Enabled payment providers for this deployment (built once, validated at startup). */
export function getPaymentRegistry(): PaymentRegistry {
  registry ??= createPaymentRegistry(env.PAYMENT_PROVIDERS, process.env);
  return registry;
}

/**
 * Bank details and reference for an order paid offline (bank transfer), or null
 * when its provider is not a manual one or is not enabled any more.
 */
export async function getManualPaymentInstructions(order: PaymentOrderSnapshot & { paymentMethod: string }) {
  const provider = getPaymentRegistry().get(order.paymentMethod);
  if (!provider || provider.flow !== "manual") return null;
  const webhookUrl = `${env.APP_URL}/api/webhooks/${provider.id}`;
  const result = await provider.initiate({
    order,
    // Unused by manual providers: nothing redirects and nothing calls back.
    urls: { returnUrl: env.APP_URL, failureUrl: env.APP_URL, webhookUrl },
  });
  return result.kind === "manual_instructions" ? result.instructions : null;
}

/** Ids of the payment methods customers can choose at checkout. */
export function enabledPaymentMethods(): string[] {
  return getPaymentRegistry()
    .list()
    .map((provider) => provider.id);
}
