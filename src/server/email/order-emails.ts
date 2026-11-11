import "server-only";
import type { ManualPaymentInstructions } from "@/features/payments/types";
import { getPathname } from "@/i18n/navigation";
import { formatMoney } from "@/lib/money";
import { env } from "../env";
import { sendMail } from "./mailer";
import { catalogTranslator, emailTranslator, resolveEmailLocale } from "./translator";

type PlacedOrder = {
  reference: string;
  customerName: string;
  customerEmail: string;
  locale: string;
  totalAmount: number;
  currency: string;
  durationMonths: number;
  planName: string;
};

/** "Order placed: how to pay", with the bank details and a link to the order page. */
export async function sendOrderCreatedEmail(order: PlacedOrder, instructions: ManualPaymentInstructions) {
  const locale = resolveEmailLocale(order.locale);
  const t = await emailTranslator(locale);
  const labels = await catalogTranslator(locale);
  const amount = formatMoney(order.totalAmount, order.currency, locale);
  const bankDetails = [
    [labels("Account.order.pay.accountHolder"), instructions.accountHolder],
    [labels("Account.order.pay.bankName"), instructions.bankName],
    [labels("Account.order.pay.iban"), instructions.iban],
    [labels("Account.order.pay.rib"), instructions.rib],
    [labels("Account.order.pay.swift"), instructions.swift],
    [labels("Account.order.pay.amount"), amount],
    [labels("Account.order.pay.reference"), instructions.reference],
  ]
    .filter((row): row is [string, string] => Boolean(row[1]))
    .map(([label, value]) => `  ${label}: ${value}`)
    .join("\n");

  await sendMail({
    to: order.customerEmail,
    subject: t("orderCreated.subject", { reference: order.reference }),
    text: t("orderCreated.body", {
      name: order.customerName,
      reference: order.reference,
      item: `${order.planName} · ${labels("Plans.months", { count: order.durationMonths })}`,
      amount,
      bankDetails,
      url: `${env.APP_URL}${getPathname({ href: `/account/orders/${order.reference}`, locale })}`,
    }),
  });
}
