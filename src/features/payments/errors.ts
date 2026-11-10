import type { ZodError } from "zod";

/** Misconfiguration detected at startup (unknown provider, missing credentials…). */
export class PaymentConfigError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "PaymentConfigError";
  }

  static fromZod(providerId: string, error: ZodError): PaymentConfigError {
    const issues = error.issues.map((issue) => `${issue.path.join(".")}: ${issue.message}`).join("; ");
    return new PaymentConfigError(`Payment provider "${providerId}" is misconfigured — ${issues}`);
  }
}

/** A provider callback whose signature or format could not be verified. */
export class WebhookVerificationError extends Error {
  constructor(public readonly reason: string) {
    super(`Webhook verification failed: ${reason}`);
    this.name = "WebhookVerificationError";
  }
}

/** Raised by planned providers if they are ever called. */
export class ProviderNotReadyError extends Error {
  constructor(public readonly providerId: string) {
    super(`Payment provider "${providerId}" is a planned integration and is not implemented yet`);
    this.name = "ProviderNotReadyError";
  }
}

export type PaymentRuleCode =
  | "order_not_found"
  | "not_manual_payment"
  | "order_not_awaiting_payment"
  | "order_not_awaiting_verification"
  | "amount_mismatch"
  | "transfer_reference_already_used";

/** A business rule prevented the operation (shown to staff as a clear message). */
export class PaymentRuleError extends Error {
  constructor(
    public readonly code: PaymentRuleCode,
    message?: string,
  ) {
    super(message ?? code);
    this.name = "PaymentRuleError";
  }
}
