import "server-only";
import { env } from "./env";

/**
 * Support contact points shown to customers. Each one appears only when it is
 * configured, so the site never shows a dead button or an invented promise.
 */
export function getSupportChannels() {
  return {
    email: env.SUPPORT_EMAIL ?? null,
    whatsappNumber: env.WHATSAPP_NUMBER ?? null,
    responseHours: env.SUPPORT_RESPONSE_HOURS ?? null,
  };
}
