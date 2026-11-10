/**
 * Payment provider contract. Every provider (bank transfer, CMI, a future gateway)
 * implements this interface in its own folder under ./providers and is listed in
 * ./registry.ts. Nothing else in the app knows provider specifics.
 */

export type EnvSource = Record<string, string | undefined>;

/** How the customer pays: redirected to a hosted page, or offline (verified by staff). */
export type PaymentFlow = "redirect" | "manual";

/** "planned" providers are documented but cannot be enabled (see registry). */
export type ProviderStatus = "ready" | "planned";

export type PaymentOrderSnapshot = {
  id: string;
  reference: string;
  /** Minor units. */
  totalAmount: number;
  currency: string;
  customerName: string;
  customerEmail: string;
  locale: string;
};

export type PaymentInitiation = {
  order: PaymentOrderSnapshot;
  urls: {
    /** Where the customer lands after paying (display only — never proof of payment). */
    returnUrl: string;
    /** Where the customer lands after a failed or cancelled payment. */
    failureUrl: string;
    /** Server-to-server notification endpoint: /api/webhooks/<provider id>. */
    webhookUrl: string;
  };
};

export type ManualPaymentInstructions = {
  accountHolder: string;
  bankName: string;
  rib?: string;
  iban?: string;
  swift?: string;
  /** Must appear in the transfer memo so staff can match the payment. */
  reference: string;
  amount: number;
  currency: string;
};

export type PaymentInitiationResult =
  /** Auto-submitted form to a hosted payment page (CMI style). */
  | { kind: "redirect_form"; action: string; fields: Record<string, string> }
  | { kind: "redirect_url"; url: string }
  | { kind: "manual_instructions"; instructions: ManualPaymentInstructions };

export type VerifiedPaymentEventType = "payment.succeeded" | "payment.failed" | "payment.pending" | "payment.refunded";

/**
 * A provider event whose authenticity has been verified (signature/hash checked).
 * Only these can move an order to PAID or REFUNDED.
 */
export type VerifiedPaymentEvent = {
  provider: string;
  /** Unique per provider — used for idempotency. */
  eventId: string;
  type: VerifiedPaymentEventType;
  orderReference: string;
  /** Provider transaction id, if the provider sends one. */
  providerRef: string | null;
  /** Minor units. */
  amount: number;
  currency: string;
  occurredAt: Date;
  failureReason?: string;
  /** Redacted copy of the payload for the audit trail (no card data, no secrets). */
  payload: Record<string, string | number | boolean | null>;
};

export type WebhookRequest = { rawBody: string; headers: Headers };

export type ProcessOutcome =
  | { outcome: "processed"; orderReference: string }
  /** Same provider event delivered again. */
  | { outcome: "duplicate" }
  /** Valid event, but the order is already past that point. */
  | { outcome: "no_change"; reason: string }
  /** Valid event that needs a human (e.g. a payment for a cancelled order). */
  | { outcome: "needs_review"; reason: string }
  /** Event does not match our records (amount, currency, provider, unknown order). */
  | { outcome: "rejected"; reason: string };

export type WebhookCapability = {
  /** Verifies authenticity and normalizes the payload. Throws WebhookVerificationError. */
  verify(request: WebhookRequest): Promise<VerifiedPaymentEvent>;
  /** Provider-specific acknowledgement body (e.g. CMI expects plain text). */
  respond?(outcome: ProcessOutcome): Response;
  /** Response when verification fails. */
  rejectResponse?(): Response;
};

export interface PaymentProvider {
  id: string;
  flow: PaymentFlow;
  /** Admin-facing name. */
  displayName: string;
  supportedCurrencies: readonly string[];
  initiate(input: PaymentInitiation): Promise<PaymentInitiationResult>;
  webhook?: WebhookCapability;
  /** Extra Content-Security-Policy sources the provider needs (e.g. a hosted page form target). */
  csp?: { formActionOrigins?: readonly string[] };
}

export interface PaymentProviderModule {
  id: string;
  flow: PaymentFlow;
  status: ProviderStatus;
  /** What is missing before a planned provider can be enabled. */
  statusNote?: string;
  /** Validates the provider's own env config and builds the provider. */
  create(source: EnvSource): PaymentProvider;
}
