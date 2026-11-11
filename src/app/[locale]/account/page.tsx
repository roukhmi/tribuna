import { ArrowRight } from "lucide-react";
import type { Metadata } from "next";
import { hasLocale } from "next-intl";
import { getFormatter, getTranslations, setRequestLocale } from "next-intl/server";
import { notFound } from "next/navigation";
import type { ReactNode } from "react";
import { FormNotice } from "@/components/forms/form-field";
import { SectionHeading } from "@/components/marketing/section-heading";
import { OrderList } from "@/components/orders/order-list";
import { buttonVariants } from "@/components/ui/button";
import { getActiveSubscription, listCustomerOrders } from "@/features/orders/queries";
import { Link } from "@/i18n/navigation";
import { routing } from "@/i18n/routing";
import { NO_INDEX } from "@/lib/no-index";
import { cn } from "@/lib/utils";
import { db } from "@/server/db";
import { requireSession } from "@/server/session";

export async function generateMetadata({ params }: PageProps<"/[locale]/account">): Promise<Metadata> {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) return {};
  const t = await getTranslations({ locale, namespace: "Account" });
  return { title: t("metaTitle"), robots: NO_INDEX };
}

const strong = (chunks: ReactNode) => <strong className="font-mono font-semibold">{chunks}</strong>;

export default async function AccountPage({ params, searchParams }: PageProps<"/[locale]/account">) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  setRequestLocale(locale);
  const session = await requireSession(locale, "/account");
  const { welcome } = await searchParams;
  const t = await getTranslations("Account.overview");
  const format = await getFormatter();

  const [orders, subscription] = await Promise.all([
    listCustomerOrders(db, session.user.id, locale),
    getActiveSubscription(db, session.user.id, locale),
  ]);
  const awaitingPayment = orders.filter((order) => order.status === "PENDING_PAYMENT");

  return (
    <div className="space-y-10">
      <SectionHeading as="h1" title={t("title", { name: session.user.name })} description={t("subtitle")} />
      {welcome === "1" ? <FormNotice className="max-w-2xl">{t("welcome")}</FormNotice> : null}

      {awaitingPayment.length > 0 ? (
        <section aria-labelledby="todo-title" className="space-y-3">
          <h2 id="todo-title" className="text-xl font-semibold">
            {t("todoTitle")}
          </h2>
          <ul className="space-y-3">
            {awaitingPayment.map((order) => (
              <li
                key={order.id}
                className="flex flex-col gap-4 rounded-2xl border bg-card shade p-5 [--shade-at:0%_50%] sm:flex-row sm:items-center sm:justify-between"
              >
                <p>{t.rich("todoPayment", { reference: order.reference, ref: strong })}</p>
                <Link
                  href={`/account/orders/${order.reference}`}
                  className={cn(buttonVariants({ size: "default" }), "shrink-0")}
                >
                  {t("todoCta")}
                  <ArrowRight aria-hidden="true" className="size-4" />
                </Link>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      <section
        aria-labelledby="subscription-title"
        className={cn(
          "rounded-3xl border bg-card shade p-6 [--shade-at:100%_0%] sm:p-8",
          subscription
            ? "[--shade:var(--light-pitch)]"
            : "[--shade-strength:var(--shade-strength-soft)] [--shade:var(--light-court)]",
        )}
      >
        <h2 id="subscription-title" className="text-xl font-semibold">
          {t("subscriptionTitle")}
        </h2>
        {subscription ? (
          <div className="mt-3 space-y-1">
            <p className="text-2xl font-bold tracking-tight">{subscription.planName}</p>
            {subscription.endsAt ? (
              <p className="text-muted-foreground">
                {t("subscriptionActive", { date: format.dateTime(subscription.endsAt, { dateStyle: "long" }) })}
              </p>
            ) : null}
          </div>
        ) : (
          <div className="mt-3 flex flex-col items-start gap-4 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-muted-foreground">{t("noSubscription")}</p>
            <Link href="/plans" className={cn(buttonVariants({ size: "lg" }), "shrink-0")}>
              {t("choose")}
            </Link>
          </div>
        )}
      </section>

      {orders.length > 0 ? (
        <section aria-labelledby="recent-title" className="space-y-4">
          <div className="flex items-end justify-between gap-4">
            <h2 id="recent-title" className="text-xl font-semibold">
              {t("recentTitle")}
            </h2>
            <Link
              href="/account/orders"
              className="text-[0.9375rem] font-semibold text-brand-text underline-offset-4 hover:underline"
            >
              {t("seeAll")}
            </Link>
          </div>
          <OrderList orders={orders.slice(0, 3)} locale={locale} />
        </section>
      ) : null}
    </div>
  );
}
