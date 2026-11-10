import { PaymentConfigError } from "./errors";
import { bankTransferModule } from "./providers/bank-transfer";
import { cmiModule } from "./providers/cmi";
import type { EnvSource, PaymentProvider, PaymentProviderModule } from "./types";

/**
 * All known payment provider modules. To add or replace a provider:
 *   1. implement PaymentProviderModule in ./providers/<id>.ts,
 *   2. add it to this list,
 *   3. enable it with PAYMENT_PROVIDERS=<id>,... and its own env variables.
 * No database migration is needed: orders store the provider id as text.
 */
export const PAYMENT_PROVIDER_MODULES: readonly PaymentProviderModule[] = [bankTransferModule, cmiModule];

export function getProviderModule(id: string): PaymentProviderModule | null {
  return PAYMENT_PROVIDER_MODULES.find((providerModule) => providerModule.id === id) ?? null;
}

/** True for providers whose payments are confirmed by staff (bank transfer…). */
export function isManualProvider(id: string): boolean {
  return getProviderModule(id)?.flow === "manual";
}

export type PaymentRegistry = {
  get(id: string): PaymentProvider | null;
  list(): PaymentProvider[];
  /** Union of the CSP form-action origins the enabled providers need. */
  formActionOrigins(): string[];
};

/** Builds the set of enabled providers; fails fast on unknown, planned or misconfigured ones. */
export function createPaymentRegistry(enabledIds: readonly string[], source: EnvSource): PaymentRegistry {
  if (enabledIds.length === 0) throw new PaymentConfigError("PAYMENT_PROVIDERS must enable at least one provider");

  const providers = new Map<string, PaymentProvider>();
  for (const id of enabledIds) {
    if (providers.has(id)) continue;
    const providerModule = getProviderModule(id);
    if (!providerModule) {
      const known = PAYMENT_PROVIDER_MODULES.map((m) => m.id).join(", ");
      throw new PaymentConfigError(`Unknown payment provider "${id}" in PAYMENT_PROVIDERS (known: ${known})`);
    }
    if (providerModule.status !== "ready") {
      throw new PaymentConfigError(
        `Payment provider "${id}" is a planned integration and cannot be enabled yet: ${providerModule.statusNote ?? "not implemented"}`,
      );
    }
    providers.set(id, providerModule.create(source));
  }

  return {
    get: (id) => providers.get(id) ?? null,
    list: () => [...providers.values()],
    formActionOrigins: () => [...new Set([...providers.values()].flatMap((p) => p.csp?.formActionOrigins ?? []))],
  };
}
