"use client";

import { useTranslations } from "next-intl";
import { Link, usePathname } from "@/i18n/navigation";
import { cn } from "@/lib/utils";

const SECTIONS = [
  { key: "overview", href: "/account" },
  { key: "orders", href: "/account/orders" },
] as const;

/** Tabs of the customer area; "My orders" stays current on an order's own page. */
export function AccountNav() {
  const t = useTranslations("Account.nav");
  const pathname = usePathname();

  return (
    <nav aria-label={t("label")}>
      <ul className="flex gap-1 rounded-2xl border bg-card p-1">
        {SECTIONS.map((section) => {
          const current = section.href === "/account" ? pathname === "/account" : pathname.startsWith(section.href);
          return (
            <li key={section.key}>
              <Link
                href={section.href}
                aria-current={current ? "page" : undefined}
                className={cn(
                  "inline-flex min-h-11 items-center rounded-xl px-4 text-[0.9375rem] font-semibold transition-colors outline-none focus-visible:ring-3 focus-visible:ring-ring/50",
                  current
                    ? "bg-primary text-primary-foreground"
                    : "text-muted-foreground hover:bg-muted hover:text-foreground",
                )}
              >
                {t(section.key)}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
