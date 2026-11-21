import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Button, buttonVariants } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { listRecentInvoices, listTransfersToCheck } from "@/features/payments/admin-queries";
import type { PaymentRuleCode } from "@/features/payments/errors";
import { formatMoney } from "@/lib/money";
import { cn } from "@/lib/utils";
import { adminHref } from "@/server/admin/links";
import { getStaffContext } from "@/server/authz/staff";
import { hasPermission } from "@/server/authz/permissions";
import { db } from "@/server/db";
import { confirmTransferAction } from "./actions";

export const metadata: Metadata = { title: "Bank transfers" };

const ERRORS: Record<PaymentRuleCode | "amount_invalid" | "invalid", string> = {
  amount_invalid: "The amount received is not a valid amount.",
  amount_mismatch: "The amount received does not match the order total. Nothing was changed.",
  transfer_reference_already_used: "This bank reference already confirmed another payment.",
  order_not_found: "This order does not exist.",
  order_not_awaiting_payment: "This order is no longer waiting for a payment.",
  order_not_awaiting_verification: "This order is no longer waiting for verification.",
  not_manual_payment: "This order is not paid by bank transfer.",
  invalid: "The confirmation could not be saved. Check the bank reference (3 to 64 characters).",
};

const first = (value: string | string[] | undefined) => (Array.isArray(value) ? value[0] : value);
const dateTime = new Intl.DateTimeFormat("en-GB", {
  dateStyle: "medium",
  timeStyle: "short",
  timeZone: "Europe/Paris",
});

/**
 * Staff screen: transfers to look for on the bank statement. Confirming one marks
 * the order paid and issues the customer's final invoice (audit-logged).
 */
export default async function AdminPaymentsPage({ searchParams }: PageProps<"/admin/payments">) {
  const staff = await getStaffContext();
  if (!staff || !hasPermission(staff.permissions, "orders:read")) notFound();
  const canConfirm = hasPermission(staff.permissions, "payments:confirm");

  const [transfers, invoices, query] = await Promise.all([
    listTransfersToCheck(db),
    listRecentInvoices(db),
    searchParams,
  ]);
  const confirmed = first(query.confirmed);
  const error = first(query.error) as keyof typeof ERRORS | undefined;
  const errorOrder = first(query.order);

  return (
    <main id="main" className="mx-auto max-w-5xl space-y-10 px-4 py-10 sm:px-6">
      <header className="space-y-2">
        <a href={adminHref()} className="text-sm font-semibold text-brand-text underline-offset-4 hover:underline">
          ← Admin console
        </a>
        <h1 className="font-sans text-3xl font-bold tracking-tight normal-case">Bank transfers to check</h1>
        <p className="text-muted-foreground">
          Find each transfer on the bank statement (the order reference is in its description), then confirm it. The
          order becomes paid and the customer gets their invoice.
        </p>
      </header>

      {confirmed ? (
        <p role="status" className="rounded-xl border border-primary/40 bg-brand-soft p-4 font-semibold">
          Payment confirmed for {confirmed}. The invoice was issued.
        </p>
      ) : null}
      {error ? (
        <p role="alert" className="rounded-xl border border-destructive/50 bg-destructive/10 p-4 font-semibold">
          {errorOrder ? `${errorOrder}: ` : ""}
          {ERRORS[error] ?? ERRORS.invalid}
        </p>
      ) : null}

      <section aria-labelledby="to-check" className="space-y-4">
        <h2 id="to-check" className="font-sans text-xl font-semibold normal-case">
          Waiting ({transfers.length})
        </h2>
        {transfers.length === 0 ? (
          <p className="rounded-xl border border-dashed p-6 text-muted-foreground">No transfer is waiting.</p>
        ) : (
          <ul className="space-y-4">
            {transfers.map((transfer) => {
              const declared = transfer.status === "PAYMENT_PROCESSING";
              const amount = formatMoney(transfer.totalAmount, transfer.currency, "en");
              const id = transfer.reference.toLowerCase();
              return (
                <li
                  key={transfer.reference}
                  aria-label={transfer.reference}
                  className="space-y-4 rounded-2xl border bg-card p-5"
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <p className="font-mono text-lg font-bold">{transfer.reference}</p>
                      <p className="text-sm text-muted-foreground">
                        {transfer.customerName} · {transfer.customerEmail} · ordered{" "}
                        {dateTime.format(transfer.createdAt)}
                      </p>
                      {transfer.payerName ? (
                        <p className="text-sm">
                          Paid by: <span className="font-semibold">{transfer.payerName}</span>
                        </p>
                      ) : null}
                    </div>
                    <div className="text-end">
                      <p className="text-2xl font-bold tabular-nums">{amount}</p>
                      <p
                        className={cn(
                          "mt-1 inline-block rounded-full px-2.5 py-0.5 text-xs font-semibold",
                          declared
                            ? "bg-status-info-bg text-status-info-fg"
                            : "bg-status-neutral-bg text-status-neutral-fg",
                        )}
                      >
                        {declared ? "Customer says it is sent" : "Not declared yet"}
                      </p>
                    </div>
                  </div>
                  {canConfirm ? (
                    <form
                      action={confirmTransferAction}
                      className="grid gap-3 sm:grid-cols-[1fr_10rem_auto] sm:items-end"
                    >
                      <input type="hidden" name="orderReference" value={transfer.reference} />
                      <input type="hidden" name="currency" value={transfer.currency} />
                      <div className="space-y-1.5">
                        <Label htmlFor={`${id}-ref`}>Bank statement reference</Label>
                        <Input
                          id={`${id}-ref`}
                          name="transferReference"
                          required
                          minLength={3}
                          maxLength={64}
                          placeholder="e.g. VIR 2026-11-21 0042"
                        />
                      </div>
                      <div className="space-y-1.5">
                        <Label htmlFor={`${id}-amount`}>Amount received ({transfer.currency})</Label>
                        <Input
                          id={`${id}-amount`}
                          name="amountReceived"
                          required
                          inputMode="decimal"
                          defaultValue={(transfer.totalAmount / 100).toFixed(2)}
                        />
                      </div>
                      <Button type="submit" size="lg">
                        Confirm payment
                      </Button>
                    </form>
                  ) : null}
                </li>
              );
            })}
          </ul>
        )}
      </section>

      <section aria-labelledby="invoices" className="space-y-4">
        <h2 id="invoices" className="font-sans text-xl font-semibold normal-case">
          Latest invoices
        </h2>
        {invoices.length === 0 ? (
          <p className="text-muted-foreground">No invoice issued yet.</p>
        ) : (
          <div className="overflow-x-auto rounded-2xl border">
            <table className="w-full text-sm">
              <thead className="bg-card text-start text-muted-foreground">
                <tr>
                  <th scope="col" className="p-3 text-start font-semibold">
                    Number
                  </th>
                  <th scope="col" className="p-3 text-start font-semibold">
                    Order
                  </th>
                  <th scope="col" className="p-3 text-start font-semibold">
                    Customer
                  </th>
                  <th scope="col" className="p-3 text-start font-semibold">
                    Issued
                  </th>
                  <th scope="col" className="p-3 text-end font-semibold">
                    Total
                  </th>
                </tr>
              </thead>
              <tbody>
                {invoices.map((invoice) => (
                  <tr key={invoice.number} className="border-t">
                    <td className="p-3 font-mono font-semibold">{invoice.number}</td>
                    <td className="p-3 font-mono">{invoice.order.reference}</td>
                    <td className="p-3">{invoice.billingName}</td>
                    <td className="p-3">{dateTime.format(invoice.issuedAt)}</td>
                    <td className="p-3 text-end tabular-nums">
                      {formatMoney(invoice.totalAmount, invoice.currency, "en")}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <a href={adminHref()} className={cn(buttonVariants({ variant: "outline" }), "print:hidden")}>
        Back to the admin console
      </a>
    </main>
  );
}
