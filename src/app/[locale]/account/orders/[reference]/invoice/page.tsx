import { ArrowLeft } from "lucide-react";
import type { Metadata } from "next";
import { hasLocale } from "next-intl";
import { getFormatter, getTranslations, setRequestLocale } from "next-intl/server";
import { notFound } from "next/navigation";
import type { ReactNode } from "react";
import { PrintButton } from "@/components/invoices/print-button";
import { brand } from "@/config/brand";
import { getCustomerInvoice } from "@/features/invoices/queries";
import { AWAITING_PAYMENT_STATUSES } from "@/features/orders/status";
import { getManualPaymentInstructions } from "@/features/payments/server";
import { Link } from "@/i18n/navigation";
import { routing } from "@/i18n/routing";
import { formatMoney } from "@/lib/money";
import { NO_INDEX } from "@/lib/no-index";
import { db } from "@/server/db";
import { env } from "@/server/env";
import { requireSession } from "@/server/session";

export async function generateMetadata({
  params,
}: PageProps<"/[locale]/account/orders/[reference]/invoice">): Promise<Metadata> {
  const { locale, reference } = await params;
  if (!hasLocale(routing.locales, locale)) return {};
  const t = await getTranslations({ locale, namespace: "Invoice" });
  return { title: t("metaTitle", { reference: reference.toUpperCase() }), robots: NO_INDEX };
}

/**
 * The customer's invoice, as a sheet of paper (white, also when printed). Before
 * payment it is a pro-forma with the bank details and the order reference; once
 * staff confirm the payment it becomes the final invoice with its sequential number.
 * "Print or save as PDF" uses the browser's print dialog; the site's header and
 * footer are hidden when printing.
 */
export default async function InvoicePage({ params }: PageProps<"/[locale]/account/orders/[reference]/invoice">) {
  const { locale, reference } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  setRequestLocale(locale);
  const session = await requireSession(locale, `/account/orders/${reference}/invoice`);
  const view = await getCustomerInvoice(db, session.user.id, reference, locale);
  // Someone else's order and an unknown reference look exactly the same.
  if (!view) notFound();

  const t = await getTranslations("Invoice");
  const tPay = await getTranslations("Account.order.pay");
  const tPlans = await getTranslations("Plans");
  const format = await getFormatter();
  const money = (amount: number) => formatMoney(amount, view.currency, locale);
  const date = (value: Date) => format.dateTime(value, { dateStyle: "long" });

  const final = view.invoice;
  const awaitingPayment = AWAITING_PAYMENT_STATUSES.includes(view.orderStatus);
  const instructions = awaitingPayment
    ? await getManualPaymentInstructions({
        id: view.orderId,
        reference: view.orderReference,
        totalAmount: view.totalAmount,
        currency: view.currency,
        customerName: view.customerName,
        customerEmail: view.customerEmail,
        locale,
        paymentMethod: view.paymentMethod,
      })
    : null;

  const title = final ? t("finalTitle", { number: final.number }) : t("proformaTitle");
  const line = view.item.durationMonths
    ? t("line", { plan: view.item.planName, duration: tPlans("months", { count: view.item.durationMonths }) })
    : view.item.planName;
  const taxAmount = final?.taxAmount ?? view.totalAmount - view.subtotalAmount;
  const seller = {
    name: env.SELLER_NAME ?? brand.legalName,
    address: env.SELLER_ADDRESS,
    ids: env.SELLER_LEGAL_IDS,
    vatNote: env.SELLER_VAT_NOTE,
  };

  return (
    <div className="space-y-6 print:space-y-0">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between print:hidden">
        <Link
          href={`/account/orders/${view.orderReference}`}
          className="inline-flex min-h-11 items-center gap-2 font-semibold text-brand-text underline-offset-4 hover:underline"
        >
          <ArrowLeft aria-hidden="true" className="size-4" />
          {t("back")}
        </Link>
        <PrintButton label={t("print")} />
      </div>

      <article
        aria-labelledby="invoice-title"
        className="mx-auto max-w-[52rem] rounded-2xl bg-white p-6 text-[#111827] shadow-2xl sm:p-10 print:max-w-none print:rounded-none print:p-0 print:shadow-none"
      >
        <header className="flex flex-col gap-6 border-b border-[#e5e7eb] pb-6 sm:flex-row sm:justify-between">
          <div>
            <p className="font-display text-3xl leading-none font-black tracking-wide uppercase">{seller.name}</p>
            {seller.address ? <p className="mt-2 max-w-72 text-sm text-[#4b5563]">{seller.address}</p> : null}
            {seller.ids ? <p className="mt-1 text-sm text-[#4b5563]">{seller.ids}</p> : null}
          </div>
          <div className="sm:text-end">
            <h1 id="invoice-title" className="font-sans text-2xl font-bold tracking-tight normal-case">
              {title}
            </h1>
            <dl className="mt-3 space-y-1 text-sm">
              <Meta label={t("orderReference")} value={<span className="font-mono">{view.orderReference}</span>} />
              <Meta label={t("date")} value={date(final?.issuedAt ?? view.orderedAt)} />
            </dl>
            {final ? (
              <p className="mt-3 inline-block rounded-md border-2 border-[#15803d] px-3 py-1 text-sm font-extrabold tracking-[0.12em] text-[#15803d] uppercase">
                {t("paidStamp")}
              </p>
            ) : null}
          </div>
        </header>

        <section aria-labelledby="billed-to" className="py-6">
          <h2 id="billed-to" className="font-sans text-xs font-semibold tracking-[0.12em] text-[#6b7280] uppercase">
            {t("billedTo")}
          </h2>
          <p className="mt-2 font-semibold">{view.customerName}</p>
          <p className="text-sm text-[#4b5563]">{view.customerEmail}</p>
        </section>

        <table className="w-full border-collapse text-start text-sm sm:text-base">
          <thead>
            <tr className="border-y border-[#e5e7eb] text-[#6b7280]">
              <th scope="col" className="py-3 text-start font-semibold">
                {t("description")}
              </th>
              <th scope="col" className="py-3 text-end font-semibold">
                {t("amount")}
              </th>
            </tr>
          </thead>
          <tbody>
            <tr className="border-b border-[#e5e7eb]">
              <td className="py-4 pe-4">{line}</td>
              <td className="py-4 text-end tabular-nums">{money(view.subtotalAmount)}</td>
            </tr>
          </tbody>
          <tfoot>
            <tr>
              <th scope="row" className="pt-4 text-end font-normal text-[#4b5563]">
                {t("subtotal")}
              </th>
              <td className="pt-4 text-end tabular-nums">{money(view.subtotalAmount)}</td>
            </tr>
            <tr>
              <th scope="row" className="pt-1 text-end font-normal text-[#4b5563]">
                {t("vat")}
              </th>
              <td className="pt-1 text-end tabular-nums">{money(taxAmount)}</td>
            </tr>
            <tr>
              <th scope="row" className="pt-3 text-end text-lg font-bold">
                {final ? t("totalPaid") : t("totalDue")}
              </th>
              <td className="pt-3 text-end text-lg font-bold tabular-nums">{money(view.totalAmount)}</td>
            </tr>
          </tfoot>
        </table>
        {seller.vatNote ? <p className="mt-3 text-end text-sm text-[#4b5563]">{seller.vatNote}</p> : null}

        {final ? (
          <p className="mt-8 rounded-xl bg-[#f0fdf4] p-4 text-sm text-[#166534]">
            {t("paidNote", { date: date(view.paidAt ?? final.issuedAt) })}
          </p>
        ) : view.orderStatus === "CANCELLED" ? (
          <p className="mt-8 rounded-xl bg-[#f3f4f6] p-4 text-sm text-[#374151]">{t("cancelledNote")}</p>
        ) : (
          <section aria-labelledby="how-to-pay" className="mt-8 rounded-xl bg-[#f9fafb] p-5">
            <h2 id="how-to-pay" className="font-sans text-base font-bold normal-case">
              {t("howToPay")}
            </h2>
            <p className="mt-1 text-sm text-[#4b5563]">
              {t.rich("howToPayText", {
                amount: money(view.totalAmount),
                reference: view.orderReference,
                strong: (chunks: ReactNode) => <strong className="font-mono text-[#111827]">{chunks}</strong>,
              })}
            </p>
            {instructions ? (
              <dl className="mt-4 grid gap-x-6 gap-y-2 text-sm sm:grid-cols-[auto_1fr]">
                <BankRow label={tPay("accountHolder")} value={instructions.accountHolder} />
                <BankRow label={tPay("bankName")} value={instructions.bankName} />
                {instructions.iban ? <BankRow label={tPay("iban")} value={instructions.iban} mono /> : null}
                {instructions.rib ? <BankRow label={tPay("rib")} value={instructions.rib} mono /> : null}
                {instructions.swift ? <BankRow label={tPay("swift")} value={instructions.swift} mono /> : null}
                <BankRow label={tPay("reference")} value={view.orderReference} mono />
              </dl>
            ) : null}
            <p className="mt-4 text-xs text-[#6b7280]">{t("proformaNote")}</p>
          </section>
        )}
      </article>
    </div>
  );
}

function Meta({ label, value }: { label: string; value: ReactNode }) {
  return (
    <div className="flex gap-2 sm:justify-end">
      <dt className="text-[#6b7280]">{label}</dt>
      <dd className="font-semibold">{value}</dd>
    </div>
  );
}

function BankRow({ label, value, mono = false }: { label: string; value: string; mono?: boolean }) {
  return (
    <>
      <dt className="text-[#6b7280]">{label}</dt>
      <dd className={mono ? "font-mono font-semibold break-all" : "font-semibold"}>{value}</dd>
    </>
  );
}
