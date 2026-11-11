"use server";

import { headers } from "next/headers";
import { createOrder } from "@/features/orders/checkout";
import { enabledPaymentMethods, getManualPaymentInstructions } from "@/features/payments/server";
import { defaultLocale, isLocale, type Locale } from "@/i18n/config";
import { redirect } from "@/i18n/navigation";
import { localize, localizedTextSchema } from "@/lib/localized";
import { db } from "@/server/db";
import { runAfterResponse } from "@/server/defer";
import { sendOrderCreatedEmail } from "@/server/email/order-emails";
import { env } from "@/server/env";
import { logger } from "@/server/logger";
import { requestContextFrom } from "@/server/request-context";
import { getSession } from "@/server/session";

export type CheckoutFormState =
  | { status: "idle" }
  | { status: "error"; error: "unavailable" | "tooManyOpen" | "noPaymentMethod" | "rateLimited" | "failed" };

function formLocale(formData: FormData): Locale {
  const value = formData.get("locale");
  return isLocale(value) ? value : defaultLocale;
}

/** Places the order, emails the payment details, and opens the order page. */
export async function placeOrderAction(_previous: CheckoutFormState, formData: FormData): Promise<CheckoutFormState> {
  const locale = formLocale(formData);
  const session = await getSession();
  if (!session) {
    return redirect({ href: { pathname: "/sign-in", query: { next: "/checkout" } }, locale });
  }

  let reference: string;
  try {
    const result = await createOrder(
      db,
      {
        id: session.user.id,
        name: session.user.name,
        email: session.user.email,
        locale,
        phone: session.user.phone ?? null,
      },
      {
        durationMonths: formData.get("duration"),
        paymentMethod: formData.get("paymentMethod"),
        checkoutToken: formData.get("checkoutToken"),
      },
      {
        currency: env.DEFAULT_CURRENCY,
        enabledPaymentMethods: enabledPaymentMethods(),
        context: requestContextFrom(await headers()),
      },
    );

    switch (result.status) {
      case "created":
      case "existing":
        reference = result.reference;
        if (result.status === "created") queueOrderEmail(result.orderId);
        break;
      case "invalid":
      case "unavailable":
        return { status: "error", error: "unavailable" };
      case "payment_method_unavailable":
        return { status: "error", error: "noPaymentMethod" };
      case "too_many_open":
        return { status: "error", error: "tooManyOpen" };
      case "rate_limited":
        return { status: "error", error: "rateLimited" };
    }
  } catch (error) {
    logger.error("orders.checkout.failed", { error });
    return { status: "error", error: "failed" };
  }

  return redirect({ href: { pathname: `/account/orders/${reference}`, query: { placed: "1" } }, locale });
}

/** The "how to pay" email is sent after the response, so checkout never waits for SMTP. */
function queueOrderEmail(orderId: string) {
  runAfterResponse("orders.email.created", async () => {
    const order = await db.order.findUniqueOrThrow({
      where: { id: orderId },
      include: { items: { take: 1, orderBy: { createdAt: "asc" } } },
    });
    const instructions = await getManualPaymentInstructions(order);
    if (!instructions) return;
    const item = order.items[0];
    const name = localizedTextSchema.safeParse(item?.planName);
    const locale = isLocale(order.locale) ? order.locale : defaultLocale;
    await sendOrderCreatedEmail(
      {
        reference: order.reference,
        customerName: order.customerName,
        customerEmail: order.customerEmail,
        locale,
        totalAmount: order.totalAmount,
        currency: order.currency,
        durationMonths: item?.durationMonths ?? 0,
        planName: name.success ? localize(name.data, locale) : "",
      },
      instructions,
    );
  });
}
