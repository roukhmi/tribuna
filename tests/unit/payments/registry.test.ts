import { describe, expect, it } from "vitest";
import { PaymentConfigError, ProviderNotReadyError } from "@/features/payments/errors";
import { cmiModule } from "@/features/payments/providers/cmi";
import {
  createPaymentRegistry,
  getProviderModule,
  isManualProvider,
  PAYMENT_PROVIDER_MODULES,
} from "@/features/payments/registry";

const bankEnv = {
  BANK_TRANSFER_ACCOUNT_HOLDER: "Company SARL",
  BANK_TRANSFER_BANK_NAME: "Bank",
  BANK_TRANSFER_RIB: "0117 8000 0012 3456 7890 1234",
};

const order = {
  id: "order-1",
  reference: "ORD-7KQ2-M9XA",
  totalAmount: 14_900,
  currency: "MAD",
  customerName: "Amina",
  customerEmail: "amina@example.test",
  locale: "fr",
};
const urls = {
  returnUrl: "https://example.test/ok",
  failureUrl: "https://example.test/fail",
  webhookUrl: "https://example.test/api/webhooks/x",
};

describe("payment provider registry", () => {
  it("lists bank transfer as ready and CMI as planned", () => {
    expect(PAYMENT_PROVIDER_MODULES.map(({ id, status, flow }) => ({ id, status, flow }))).toEqual([
      { id: "bank_transfer", status: "ready", flow: "manual" },
      { id: "cmi", status: "planned", flow: "redirect" },
    ]);
  });

  it("enables bank transfer when its configuration is valid", () => {
    const registry = createPaymentRegistry(["bank_transfer"], bankEnv);
    expect(registry.list().map((provider) => provider.id)).toEqual(["bank_transfer"]);
    expect(registry.get("bank_transfer")?.flow).toBe("manual");
    expect(registry.get("cmi")).toBeNull();
    expect(registry.formActionOrigins()).toEqual([]);
  });

  it("rejects unknown provider ids", () => {
    expect(() => createPaymentRegistry(["paypal"], bankEnv)).toThrow(/Unknown payment provider "paypal"/);
  });

  it("refuses to enable CMI while it is a planned integration", () => {
    expect(() => createPaymentRegistry(["bank_transfer", "cmi"], bankEnv)).toThrow(/planned integration/);
  });

  it("allows no provider at all: the site runs and ordering is paused", () => {
    const registry = createPaymentRegistry([], {});
    expect(registry.list()).toEqual([]);
    expect(registry.get("bank_transfer")).toBeNull();
    expect(registry.formActionOrigins()).toEqual([]);
  });

  it("requires the bank details for bank transfer", () => {
    expect(() => createPaymentRegistry(["bank_transfer"], {})).toThrow(PaymentConfigError);
    expect(() => createPaymentRegistry(["bank_transfer"], { ...bankEnv, BANK_TRANSFER_RIB: undefined })).toThrow(
      /BANK_TRANSFER_RIB or BANK_TRANSFER_IBAN/,
    );
  });

  it("rejects a malformed RIB and accepts an IBAN instead", () => {
    expect(() => createPaymentRegistry(["bank_transfer"], { ...bankEnv, BANK_TRANSFER_RIB: "12345" })).toThrow(
      /24 digits/,
    );
    const withIban = createPaymentRegistry(["bank_transfer"], {
      ...bankEnv,
      BANK_TRANSFER_RIB: "",
      BANK_TRANSFER_IBAN: "MA64 0117 8000 0012 3456 7890 1234",
    });
    expect(withIban.get("bank_transfer")).not.toBeNull();
  });

  it("gives bank-transfer instructions with the order reference and the exact amount", async () => {
    const provider = createPaymentRegistry(["bank_transfer"], bankEnv).get("bank_transfer")!;
    await expect(provider.initiate({ order, urls })).resolves.toEqual({
      kind: "manual_instructions",
      instructions: {
        accountHolder: "Company SARL",
        bankName: "Bank",
        rib: "011780000012345678901234",
        iban: undefined,
        swift: undefined,
        reference: "ORD-7KQ2-M9XA",
        amount: 14_900,
        currency: "MAD",
      },
    });
  });

  it("knows which providers are confirmed by staff", () => {
    expect(isManualProvider("bank_transfer")).toBe(true);
    expect(isManualProvider("cmi")).toBe(false);
    expect(isManualProvider("unknown")).toBe(false);
    expect(getProviderModule("unknown")).toBeNull();
  });

  it("prepares CMI's CSP needs but refuses to process anything yet", async () => {
    const provider = cmiModule.create({
      CMI_CLIENT_ID: "600000000",
      CMI_STORE_KEY: "test-store-key-0000",
      CMI_GATEWAY_URL: "https://testpayment.cmi.co.ma/fim/est3Dgate",
    });
    expect(provider.csp?.formActionOrigins).toEqual(["https://testpayment.cmi.co.ma"]);
    await expect(provider.initiate({ order, urls })).rejects.toBeInstanceOf(ProviderNotReadyError);
    await expect(provider.webhook!.verify({ rawBody: "", headers: new Headers() })).rejects.toBeInstanceOf(
      ProviderNotReadyError,
    );
    expect(() => cmiModule.create({ CMI_CLIENT_ID: "1", CMI_STORE_KEY: "short", CMI_GATEWAY_URL: "http://x" })).toThrow(
      PaymentConfigError,
    );
  });
});
