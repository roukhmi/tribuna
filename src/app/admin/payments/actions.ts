"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { PaymentRuleError } from "@/features/payments/errors";
import { confirmManualPayment } from "@/features/payments/manual-payments";
import { parseMoneyInput } from "@/lib/money";
import { adminHref } from "@/server/admin/links";
import { requireStaffPermission } from "@/server/authz/staff";
import { db } from "@/server/db";
import { logger } from "@/server/logger";
import { requestContextFrom } from "@/server/request-context";

const text = (formData: FormData, name: string) => {
  const value = formData.get(name);
  return typeof value === "string" ? value.trim() : "";
};

/**
 * Staff confirm a bank transfer they found on the statement. The order becomes
 * paid, the final invoice is issued and everything is audit-logged (in one
 * transaction, see confirmManualPayment). The page then shows the result.
 */
export async function confirmTransferAction(formData: FormData) {
  const staff = await requireStaffPermission("payments:confirm");
  const orderReference = text(formData, "orderReference");
  const currency = text(formData, "currency");
  const amountReceived = /^[A-Z]{3}$/.test(currency)
    ? parseMoneyInput(text(formData, "amountReceived"), currency)
    : null;

  let outcome: string;
  if (amountReceived === null) {
    outcome = `error=amount_invalid&order=${encodeURIComponent(orderReference)}`;
  } else {
    try {
      await confirmManualPayment(
        db,
        staff,
        { orderReference, transferReference: text(formData, "transferReference"), amountReceived, currency },
        requestContextFrom(await headers()),
      );
      outcome = `confirmed=${encodeURIComponent(orderReference)}`;
    } catch (error) {
      const code = error instanceof PaymentRuleError ? error.code : "invalid";
      if (!(error instanceof PaymentRuleError))
        logger.warn("admin.payment.confirm_rejected", { orderReference, error });
      outcome = `error=${code}&order=${encodeURIComponent(orderReference)}`;
    }
  }
  redirect(`${adminHref("/payments")}?${outcome}`);
}
