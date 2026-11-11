"use server";

import { headers } from "next/headers";
import { cancelOrder, declareTransfer, type CustomerOrderActionResult } from "@/features/orders/customer-actions";
import { defaultLocale, isLocale, type Locale } from "@/i18n/config";
import { redirect } from "@/i18n/navigation";
import { db } from "@/server/db";
import { logger } from "@/server/logger";
import { requestContextFrom } from "@/server/request-context";
import { getSession } from "@/server/session";

export type OrderActionState =
  { status: "idle" } | { status: "error"; error: "payerName" | "changed" | "rateLimited" | "failed" };

function formLocale(formData: FormData): Locale {
  const value = formData.get("locale");
  return isLocale(value) ? value : defaultLocale;
}

const text = (formData: FormData, name: string) => {
  const value = formData.get(name);
  return typeof value === "string" ? value : undefined;
};

async function runOrderAction(
  formData: FormData,
  notice: "declared" | "cancelled",
  run: (customer: { id: string; email: string }) => Promise<CustomerOrderActionResult>,
): Promise<OrderActionState> {
  const locale = formLocale(formData);
  const reference = text(formData, "reference") ?? "";
  const session = await getSession();
  if (!session) return redirect({ href: { pathname: "/sign-in", query: { next: "/account/orders" } }, locale });

  let result: CustomerOrderActionResult;
  try {
    result = await run({ id: session.user.id, email: session.user.email });
  } catch (error) {
    logger.error(`orders.customer.${notice}.failed`, { error });
    return { status: "error", error: "failed" };
  }

  switch (result.status) {
    case "updated":
      return redirect({ href: { pathname: `/account/orders/${result.reference}`, query: { [notice]: "1" } }, locale });
    case "changed":
      return redirect({ href: { pathname: `/account/orders/${reference}`, query: { changed: "1" } }, locale });
    case "not_found":
      return redirect({ href: "/account/orders", locale });
    case "invalid":
      return { status: "error", error: result.field === "payerName" ? "payerName" : "failed" };
    case "rate_limited":
      return { status: "error", error: "rateLimited" };
  }
}

/** "I've made the transfer". */
export async function declareTransferAction(
  _previous: OrderActionState,
  formData: FormData,
): Promise<OrderActionState> {
  const context = requestContextFrom(await headers());
  return runOrderAction(formData, "declared", (customer) =>
    declareTransfer(
      db,
      customer,
      { reference: text(formData, "reference"), payerName: text(formData, "payerName") },
      context,
    ),
  );
}

/** Cancels an order that has not been paid yet. */
export async function cancelOrderAction(_previous: OrderActionState, formData: FormData): Promise<OrderActionState> {
  const context = requestContextFrom(await headers());
  return runOrderAction(formData, "cancelled", (customer) =>
    cancelOrder(db, customer, { reference: text(formData, "reference") }, context),
  );
}
