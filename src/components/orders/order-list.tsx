import { ChevronRight } from "lucide-react";
import { getFormatter, getTranslations } from "next-intl/server";
import { OrderStatusBadge } from "@/components/orders/order-status-badge";
import type { CustomerOrderSummary } from "@/features/orders/queries";
import type { Locale } from "@/i18n/config";
import { Link } from "@/i18n/navigation";
import { formatMoney } from "@/lib/money";

/** The customer's orders: each row opens the order page (one link per row). */
export async function OrderList({ orders, locale }: { orders: CustomerOrderSummary[]; locale: Locale }) {
  const t = await getTranslations("Account.orders");
  const tPlans = await getTranslations("Plans");
  const format = await getFormatter();

  return (
    <ul className="divide-y overflow-hidden rounded-3xl border bg-card">
      {orders.map((order) => (
        <li key={order.id}>
          <Link
            href={`/account/orders/${order.reference}`}
            className="group flex flex-col gap-3 p-5 transition-colors outline-none hover:bg-muted/60 focus-visible:bg-muted/60 focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:ring-inset sm:flex-row sm:items-center sm:gap-6 sm:p-6"
          >
            <span className="min-w-0 flex-1">
              <span className="block font-mono text-base font-semibold tracking-wide">{order.reference}</span>
              <span className="mt-1 block text-[0.9375rem] text-muted-foreground">
                {order.planName}
                {order.durationMonths ? ` · ${tPlans("months", { count: order.durationMonths })}` : null}
                {" · "}
                {t("placedOn", { date: format.dateTime(order.createdAt, { dateStyle: "medium" }) })}
              </span>
            </span>
            <span className="flex items-center justify-between gap-4 sm:justify-end">
              <OrderStatusBadge status={order.status} />
              <span className="text-lg font-bold tabular-nums">
                {formatMoney(order.totalAmount, order.currency, locale)}
              </span>
              <ChevronRight
                aria-hidden="true"
                className="hidden size-5 text-muted-foreground transition-transform group-hover:translate-x-0.5 sm:block"
              />
            </span>
          </Link>
        </li>
      ))}
    </ul>
  );
}
