import type { Metadata } from "next";
import { hasLocale } from "next-intl";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { notFound } from "next/navigation";
import { SectionHeading } from "@/components/marketing/section-heading";
import { OrderList } from "@/components/orders/order-list";
import { buttonVariants } from "@/components/ui/button";
import { listCustomerOrders } from "@/features/orders/queries";
import { Link } from "@/i18n/navigation";
import { routing } from "@/i18n/routing";
import { NO_INDEX } from "@/lib/no-index";
import { db } from "@/server/db";
import { requireSession } from "@/server/session";

export async function generateMetadata({ params }: PageProps<"/[locale]/account/orders">): Promise<Metadata> {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) return {};
  const t = await getTranslations({ locale, namespace: "Account.orders" });
  return { title: t("metaTitle"), robots: NO_INDEX };
}

export default async function OrdersPage({ params }: PageProps<"/[locale]/account/orders">) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  setRequestLocale(locale);
  const session = await requireSession(locale, "/account/orders");
  const t = await getTranslations("Account.orders");
  const orders = await listCustomerOrders(db, session.user.id, locale);

  return (
    <div className="space-y-8">
      <SectionHeading as="h1" title={t("title")} description={t("subtitle")} />
      {orders.length === 0 ? (
        <div className="flex flex-col items-start gap-4 rounded-3xl border border-dashed p-6 sm:p-8">
          <p className="text-lg text-muted-foreground">{t("empty")}</p>
          <Link href="/plans" className={buttonVariants({ size: "lg" })}>
            {t("emptyCta")}
          </Link>
        </div>
      ) : (
        <OrderList orders={orders} locale={locale} />
      )}
    </div>
  );
}
