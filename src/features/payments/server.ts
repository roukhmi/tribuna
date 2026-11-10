import "server-only";
import { env } from "@/server/env";
import { createPaymentRegistry, type PaymentRegistry } from "./registry";

let registry: PaymentRegistry | undefined;

/** Enabled payment providers for this deployment (built once, validated at startup). */
export function getPaymentRegistry(): PaymentRegistry {
  registry ??= createPaymentRegistry(env.PAYMENT_PROVIDERS, process.env);
  return registry;
}
