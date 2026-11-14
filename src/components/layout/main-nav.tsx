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
      <ul className="flex items-center gap-6">
        {MAIN_NAV.map((item) => {
          const current = isCurrent(item, pathname);
          return (
            <li key={item.key}>
              <Link
                href={item.href}
                aria-current={current ? "page" : undefined}
                className={cn(
                  // The lime underline slides in on hover and stays under the current page.
                  "relative inline-flex min-h-11 items-center rounded-sm text-[0.9375rem] font-semibold whitespace-nowrap text-muted-foreground transition-colors outline-none hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/60",
                  "after:absolute after:inset-x-0 after:bottom-2 after:h-0.5 after:origin-left after:scale-x-0 after:bg-primary after:transition-transform after:duration-300 after:ease-(--ease-out-soft) hover:after:scale-x-100",
                  current && "text-foreground after:scale-x-100",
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
