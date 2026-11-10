import { z } from "zod";
import { PaymentConfigError } from "../errors";
import type { EnvSource, PaymentProvider, PaymentProviderModule } from "../types";

/**
 * Bank transfer (virement bancaire). The customer receives the bank details and
 * the order reference to put in the transfer memo. The order stays unpaid until a
 * staff member with `payments:confirm` checks the bank statement and confirms it
 * (src/features/payments/manual-payments.ts) — every confirmation is audit-logged.
 */
const configSchema = z
  .object({
    BANK_TRANSFER_ACCOUNT_HOLDER: z.string().trim().min(2),
    BANK_TRANSFER_BANK_NAME: z.string().trim().min(2),
    /** Moroccan RIB: 24 digits (spaces allowed in the env value). */
    BANK_TRANSFER_RIB: z
      .string()
      .transform((value) => value.replace(/\s+/g, ""))
      .pipe(z.string().regex(/^\d{24}$/, "a Moroccan RIB has 24 digits"))
      .optional(),
    BANK_TRANSFER_IBAN: z
      .string()
      .transform((value) => value.replace(/\s+/g, "").toUpperCase())
      .pipe(z.string().regex(/^[A-Z]{2}\d{2}[A-Z0-9]{10,30}$/, "invalid IBAN"))
      .optional(),
    BANK_TRANSFER_SWIFT: z
      .string()
      .trim()
      .regex(/^[A-Z]{6}[A-Z0-9]{2}([A-Z0-9]{3})?$/, "invalid SWIFT/BIC")
      .optional(),
  })
  .refine((config) => config.BANK_TRANSFER_RIB || config.BANK_TRANSFER_IBAN, {
    message: "set BANK_TRANSFER_RIB or BANK_TRANSFER_IBAN",
    path: ["BANK_TRANSFER_RIB"],
  });

function createBankTransferProvider(source: EnvSource): PaymentProvider {
  const parsed = configSchema.safeParse(
    Object.fromEntries(Object.entries(source).map(([key, value]) => [key, value === "" ? undefined : value])),
  );
  if (!parsed.success) throw PaymentConfigError.fromZod("bank_transfer", parsed.error);
  const config = parsed.data;

  return {
    id: "bank_transfer",
    flow: "manual",
    displayName: "Bank transfer",
    supportedCurrencies: ["MAD", "EUR", "USD"],
    async initiate({ order }) {
      return {
        kind: "manual_instructions",
        instructions: {
          accountHolder: config.BANK_TRANSFER_ACCOUNT_HOLDER,
          bankName: config.BANK_TRANSFER_BANK_NAME,
          rib: config.BANK_TRANSFER_RIB,
          iban: config.BANK_TRANSFER_IBAN,
          swift: config.BANK_TRANSFER_SWIFT,
          reference: order.reference,
          amount: order.totalAmount,
          currency: order.currency,
        },
      };
    },
    // No webhook: bank transfers are verified by staff, never by a callback.
  };
}

export const bankTransferModule: PaymentProviderModule = {
  id: "bank_transfer",
  flow: "manual",
  status: "ready",
  create: createBankTransferProvider,
};
