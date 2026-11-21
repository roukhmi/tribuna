import { ArrowLeft, FileText } from "lucide-react";
import type { Metadata } from "next";
import { hasLocale } from "next-intl";
import { getFormatter, getTranslations, setRequestLocale } from "next-intl/server";
import { notFound } from "next/navigation";
import type { ReactNode } from "react";
import { FormAlert, FormNotice } from "@/components/forms/form-field";
import { CopyButton } from "@/components/orders/copy-button";
import { CancelOrderForm, DeclareTransferForm } from "@/components/orders/order-actions";
import { OrderStatusBadge } from "@/components/orders/order-status-badge";
import { OrderTracker } from "@/components/orders/order-tracker";
import { buttonVariants } from "@/components/ui/button";
import { getCustomerOrder, type CustomerOrderDetail } from "@/features/orders/queries";
import { AWAITING_PAYMENT_STATUSES, type OrderStatusValue } from "@/features/orders/status";
import { getManualPaymentInstructions } from "@/features/payments/server";
import type { ManualPaymentInstructions } from "@/features/payments/types";
import type { Locale } from "@/i18n/config";
import { Link } from "@/i18n/navigation";
import { routing } from "@/i18n/routing";
import { formatMoney } from "@/lib/money";
import { NO_INDEX } from "@/lib/no-index";
import { cn } from "@/lib/utils";
import { db } from "@/server/db";
import { requireSession } from "@/server/session";

export async function generateMetadata({
  params,
}: PageProps<"/[locale]/account/orders/[reference]">): Promise<Metadata> {
  const { locale, reference } = await params;
  if (!hasLocale(routing.locales, locale)) return {};
  const t = await getTranslations({ locale, namespace: "Account.order" });
  return { title: t("metaTitle", { reference: reference.toUpperCase() }), robots: NO_INDEX };
}

/** The light of the "what happens now" panel: amber when the customer has to act. */
const PANEL_LIGHT: Record<OrderStatusValue, string> = {
  PENDING_PAYMENT: "[--shade:var(--light-amber)]",
  PAYMENT_PROCESSING: "[--shade:var(--light-court)]",
  PAID: "[--shade:var(--light-pitch)]",
  PROCESSING: "[--shade:var(--light-pitch)]",
  ACTIVE: "[--shade:var(--light-pitch)]",
  EXPIRED: "[--shade-strength:var(--shade-strength-soft)] [--shade:var(--light-court)]",
  CANCELLED: "[--shade:var(--light-cinema)]",
  REFUNDED: "[--shade-strength:var(--shade-strength-soft)] [--shade:var(--light-court)]",
};

const first = (value: string | string[] | undefined) => (Array.isArray(value) ? value[0] : value);

export default async function OrderPage({ params, searchParams }: PageProps<"/[locale]/account/orders/[reference]">) {
  const { locale, reference } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  setRequestLocale(locale);
  const session = await requireSession(locale, `/account/orders/${reference}`);
  const order = await getCustomerOrder(db, session.user.id, reference, locale);
  // Someone else's order and an unknown reference look exactly the same.
  if (!order) notFound();

  const query = await searchParams;
  const t = await getTranslations("Account.order");
  const tStatus = await getTranslations("OrderStatus");
  const tPlans = await getTranslations("Plans");
  const format = await getFormatter();
  const instructions =
    order.status === "PENDING_PAYMENT"
      ? await getManualPaymentInstructions({
          id: order.id,
          reference: order.reference,
          totalAmount: order.totalAmount,
          currency: order.currency,
          customerName: session.user.name,
          customerEmail: session.user.email,
          locale,
          paymentMethod: order.paymentMethod,
        })
      : null;

  const notice = (["placed", "declared", "cancelled"] as const).find((key) => first(query[key]) === "1");
  const methodKey =
    order.paymentMethod === "bank_transfer" || order.paymentMethod === "cmi" ? order.paymentMethod : "other";

  return (
    <div className="space-y-8">
      <Link
        href="/account/orders"
        className="inline-flex min-h-11 items-center gap-2 font-semibold text-brand-text underline-offset-4 hover:underline"
      >
        <ArrowLeft aria-hidden="true" className="size-4" />
        {t("back")}
      </Link>

      <header className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">
            {t("title", { reference: order.reference })}
          </h1>
          <p className="mt-1 text-muted-foreground">
            {t("placedOn", { date: format.dateTime(order.createdAt, { dateStyle: "long", timeStyle: "short" }) })}
          </p>
        </div>
        <OrderStatusBadge status={order.status} className="self-start px-4 py-1.5 text-base sm:self-auto" />
      </header>

      {notice ? <FormNotice>{t(`notices.${notice}`)}</FormNotice> : null}
      {first(query.changed) === "1" ? <FormAlert>{t("errors.changed")}</FormAlert> : null}

      {order.status !== "CANCELLED" && order.status !== "REFUNDED" ? (
        <div className="rounded-3xl border bg-card p-6 sm:p-8">
          <OrderTracker status={order.status} />
        </div>
      ) : null}

      <div className="grid gap-6 lg:grid-cols-[1.6fr_1fr] lg:items-start">
        <section
          aria-labelledby="next-step-title"
          className={cn("rounded-3xl border bg-card shade p-6 [--shade-at:100%_0%] sm:p-8", PANEL_LIGHT[order.status])}
        >
          <NextStep order={order} locale={locale} instructions={instructions} />
        </section>

        <aside className="space-y-6">
          <section aria-labelledby="summary-title" className="rounded-3xl border bg-card p-6">
            <h2 id="summary-title" className="text-lg font-semibold">
              {t("summaryTitle")}
            </h2>
            <dl className="mt-4 space-y-3 text-[0.9375rem]">
              <SummaryRow label={t("item")} value={order.planName} />
              {order.durationMonths ? (
                <SummaryRow label={t("duration")} value={tPlans("months", { count: order.durationMonths })} />
              ) : null}
              <SummaryRow label={t("paymentMethod")} value={t(`methods.${methodKey}`)} />
              <div className="flex items-baseline justify-between gap-4 border-t pt-3">
                <dt className="font-semibold">{t("total")}</dt>
                <dd className="text-2xl font-bold tabular-nums">
                  {formatMoney(order.totalAmount, order.currency, locale)}
                </dd>
              </div>
            </dl>
            {order.status !== "CANCELLED" ? (
              <Link
                href={`/account/orders/${order.reference}/invoice`}
                className={cn(buttonVariants({ variant: "outline" }), "mt-5 w-full")}
              >
                <FileText aria-hidden="true" />
                {AWAITING_PAYMENT_STATUSES.includes(order.status) ? t("invoiceLink.proforma") : t("invoiceLink.final")}
              </Link>
            ) : null}
          </section>

          <section aria-labelledby="help-title" className="rounded-3xl border bg-card p-6">
            <h2 id="help-title" className="text-lg font-semibold">
              {t("helpTitle")}
            </h2>
            <Link
              href={{ pathname: "/contact", query: { order: order.reference } }}
              className={cn(buttonVariants({ variant: "outline" }), "mt-4 w-full")}
            >
              {t("helpCta")}
            </Link>
          </section>
        </aside>
      </div>

      <section aria-labelledby="history-title" className="rounded-3xl border bg-card p-6 sm:p-8">
        <h2 id="history-title" className="text-lg font-semibold">
          {t("historyTitle")}
        </h2>
        <ol className="mt-5 space-y-4">
          {[...order.events].reverse().map((event) => (
            <li
              key={event.id}
              className="flex flex-col gap-0.5 border-s-2 border-border ps-4 sm:flex-row sm:justify-between sm:gap-6"
            >
              <div>
                <p className="font-semibold">{event.fromStatus ? tStatus(event.toStatus) : t("created")}</p>
                {event.note ? <p className="text-muted-foreground">{event.note}</p> : null}
              </div>
              <time
                dateTime={event.createdAt.toISOString()}
                className="shrink-0 text-[0.9375rem] text-muted-foreground tabular-nums"
              >
                {format.dateTime(event.createdAt, { dateStyle: "medium", timeStyle: "short" })}
              </time>
            </li>
          ))}
        </ol>
      </section>
    </div>
  );
}

function SummaryRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between gap-4">
      <dt className="text-muted-foreground">{label}</dt>
      <dd className="text-end font-medium">{value}</dd>
    </div>
  );
}

type BankRowKey = "accountHolder" | "bankName" | "iban" | "rib" | "swift" | "amount" | "reference";

/** The rows of the bank-details card, in the order a banking app asks for them. */
function bankRows(instructions: ManualPaymentInstructions, amount: string) {
  const rows: Array<{ key: BankRowKey; value: string; copyable: boolean }> = [];
  const add = (key: BankRowKey, value: string | undefined, copyable: boolean) => {
    if (value) rows.push({ key, value, copyable });
  };
  add("accountHolder", instructions.accountHolder, false);
  add("bankName", instructions.bankName, false);
  add("iban", instructions.iban, true);
  add("rib", instructions.rib, true);
  add("swift", instructions.swift, true);
  add("amount", amount, true);
  add("reference", instructions.reference, true);
  return rows;
}

async function NextStep({
  order,
  locale,
  instructions,
}: {
  order: CustomerOrderDetail;
  locale: Locale;
  instructions: ManualPaymentInstructions | null;
}) {
  const t = await getTranslations("Account.order");
  const format = await getFormatter();
  const amount = formatMoney(order.totalAmount, order.currency, locale);

  if (order.status === "PENDING_PAYMENT") {
    const strong = (chunks: ReactNode) => <strong className="font-semibold text-foreground">{chunks}</strong>;
    const code = (chunks: ReactNode) => <strong className="font-mono font-semibold text-foreground">{chunks}</strong>;
    return (
      <div className="space-y-6">
        <div>
          <h2 id="next-step-title" className="text-2xl font-bold tracking-tight">
            {t("pay.title")}
          </h2>
          <p className="mt-2 text-lg leading-relaxed text-muted-foreground">
            {t.rich("pay.text", { amount, reference: order.reference, strong, ref: code })}
          </p>
        </div>
        {instructions ? (
          <dl className="divide-y rounded-2xl border bg-background/60">
            {bankRows(instructions, amount).map(({ key, value, copyable }) => (
              <div key={key} className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 px-4 py-3">
                <dt className="text-[0.9375rem] text-muted-foreground">{t(`pay.${key}`)}</dt>
                <dd className="flex min-w-0 items-center gap-1">
                  <span className={cn("font-semibold break-all", copyable && "font-mono tracking-wide")}>{value}</span>
                  {copyable ? <CopyButton value={value} label={t(`pay.${key}`)} /> : null}
                </dd>
              </div>
            ))}
          </dl>
        ) : (
          <FormAlert>{t("pay.unavailable")}</FormAlert>
        )}
        {instructions ? (
          <div className="space-y-4 border-t pt-6">
            <div>
              <h3 className="text-xl font-semibold">{t("declare.title")}</h3>
              <p className="mt-1 text-muted-foreground">{t("declare.text")}</p>
            </div>
            <DeclareTransferForm locale={locale} reference={order.reference} />
          </div>
        ) : null}
        <CancelOrderForm locale={locale} reference={order.reference} />
      </div>
    );
  }

  const status = order.status;
  return (
    <div className="space-y-3">
      <h2 id="next-step-title" className="text-2xl font-bold tracking-tight">
        {t(`states.${status}.title`)}
      </h2>
      <p className="text-lg leading-relaxed text-muted-foreground">{t(`states.${status}.text`)}</p>
      {status === "ACTIVE" && order.subscription?.endsAt ? (
        <p className="font-semibold">
          {t("activeUntil", { date: format.dateTime(order.subscription.endsAt, { dateStyle: "long" }) })}
        </p>
      ) : null}
      {status === "EXPIRED" || status === "CANCELLED" || status === "REFUNDED" ? (
        <Link href="/plans" className={cn(buttonVariants({ size: "lg" }), "mt-3")}>
          {t("orderAgain")}
        </Link>
      ) : null}
    </div>
  );
}
