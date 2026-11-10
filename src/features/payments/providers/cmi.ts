import { z } from "zod";
import { PaymentConfigError, ProviderNotReadyError } from "../errors";
import type { EnvSource, PaymentProvider, PaymentProviderModule } from "../types";

/**
 * CMI card payments (hosted 3-D Secure page, server-to-server signed callback).
 *
 * STATUS: planned — deliberately cannot be enabled yet. Since November 2024 CMI
 * no longer contracts with merchants directly: the contract is signed with an
 * acquirer (e.g. Attijari Payment, Chaabi Payment, CDM Pay), and CMI remains the
 * technical gateway. The official integration kit (hash algorithm, callback
 * fields, test credentials) is only handed over at onboarding. See
 * docs/payments/cmi.md for the research, the expected flow and the open questions.
 *
 * What is already in place for it:
 *  • the provider contract (types.ts) — redirect_form initiation + webhook capability;
 *  • the generic webhook pipeline: raw-body verification hook, idempotency,
 *    amount/currency checks, order locking, audit trail (process-event.ts);
 *  • CSP form-action support for the hosted page origin.
 * Implementing it = filling initiate() and webhook.verify()/respond() below from
 * the official kit, plus tests against CMI's test environment.
 */
const configSchema = z.object({
  CMI_CLIENT_ID: z.string().trim().min(1),
  CMI_STORE_KEY: z.string().min(16, "store key looks too short"),
  CMI_GATEWAY_URL: z.url({ protocol: /^https$/ }),
});

function createCmiProvider(source: EnvSource): PaymentProvider {
  const parsed = configSchema.safeParse(source);
  if (!parsed.success) throw PaymentConfigError.fromZod("cmi", parsed.error);
  const gatewayOrigin = new URL(parsed.data.CMI_GATEWAY_URL).origin;

  return {
    id: "cmi",
    flow: "redirect",
    displayName: "Card (CMI)",
    supportedCurrencies: ["MAD"],
    csp: { formActionOrigins: [gatewayOrigin] },
    async initiate() {
      throw new ProviderNotReadyError("cmi");
    },
    webhook: {
      async verify() {
        throw new ProviderNotReadyError("cmi");
      },
    },
  };
}

export const cmiModule: PaymentProviderModule = {
  id: "cmi",
  flow: "redirect",
  status: "planned",
  statusNote:
    "needs an acquirer contract (CMI is now a technical gateway behind acquirers such as Attijari Payment, Chaabi Payment or CDM Pay) and the official integration kit — see docs/payments/cmi.md",
  create: createCmiProvider,
};
