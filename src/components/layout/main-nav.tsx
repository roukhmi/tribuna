"use client";

import { useTranslations } from "next-intl";
import { MAIN_NAV, type MainNavItem } from "@/config/navigation";
import { Link, usePathname } from "@/i18n/navigation";
import { cn } from "@/lib/utils";

function isCurrent(item: MainNavItem, pathname: string) {
  return typeof item.href === "string" && (pathname === item.href || pathname.startsWith(`${item.href}/`));
}

/** Desktop navigation; the current page is marked for screen readers and visually. */
export function MainNav({ className }: { className?: string }) {
  const t = useTranslations("Nav");
  const pathname = usePathname();

  return (
    <nav aria-label={t("main")} className={className}>
      <ul className="flex items-center gap-1">
        {MAIN_NAV.map((item) => {
          const current = isCurrent(item, pathname);
          return (
            <li key={item.key}>
              <Link
                href={item.href}
                aria-current={current ? "page" : undefined}
                className={cn(
                  "relative inline-flex min-h-11 items-center rounded-lg px-3 text-[0.9375rem] font-semibold whitespace-nowrap text-muted-foreground transition-colors outline-none hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50",
                  current &&
                    "text-foreground after:absolute after:inset-x-3 after:bottom-1.5 after:h-0.5 after:rounded-full after:bg-primary",
                )}
              >
                {t(item.key)}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

export { isCurrent as isNavItemCurrent };
