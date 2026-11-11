"use client";

import { Menu } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { useState } from "react";
import { LocaleLinks } from "@/components/i18n/locale-controls";
import { ThemeOptions } from "@/components/theme/theme-controls";
import { Button, buttonVariants } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { MOBILE_NAV } from "@/config/navigation";
import { getDirection, type Locale } from "@/i18n/config";
import { Link, usePathname } from "@/i18n/navigation";
import { cn } from "@/lib/utils";
import { isNavItemCurrent } from "./main-nav";

/**
 * Phone/tablet menu: a panel sliding in from the end side (right in English and
 * French, left in Arabic) with large links, the language list and theme choice.
 */
export function MobileNav({ className }: { className?: string }) {
  const t = useTranslations("Nav");
  const tCommon = useTranslations("Common");
  const locale = useLocale() as Locale;
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const close = () => setOpen(false);

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger
        render={<Button variant="ghost" size="icon" className={className} aria-label={tCommon("openMenu")} />}
      >
        <Menu aria-hidden="true" className="size-6" />
      </SheetTrigger>
      <SheetContent
        side={getDirection(locale) === "rtl" ? "left" : "right"}
        closeLabel={tCommon("closeMenu")}
        className="w-[min(22rem,100vw)] gap-0 overflow-y-auto"
      >
        <SheetHeader className="px-5 pt-5 pb-2">
          <SheetTitle className="text-lg font-semibold">{tCommon("menu")}</SheetTitle>
          <SheetDescription className="sr-only">{t("main")}</SheetDescription>
        </SheetHeader>
        <nav aria-label={t("main")} className="px-3">
          <ul className="flex flex-col">
            {MOBILE_NAV.map((item) => {
              const current = isNavItemCurrent(item, pathname);
              return (
                <li key={item.key}>
                  <Link
                    href={item.href}
                    onClick={close}
                    aria-current={current ? "page" : undefined}
                    className={cn(
                      "flex min-h-13 items-center rounded-xl px-3 text-lg font-semibold outline-none hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50",
                      current && "bg-muted",
                    )}
                  >
                    {t(item.key)}
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>
        <div className="px-5 py-4">
          <Link href="/plans" onClick={close} className={cn(buttonVariants({ size: "lg" }), "w-full")}>
            {t("explorePlans")}
          </Link>
        </div>
        <Separator />
        <div className="flex flex-col gap-6 px-5 py-6">
          <div>
            <p className="mb-2 text-sm font-semibold text-muted-foreground">{tCommon("language")}</p>
            <LocaleLinks onNavigate={close} />
          </div>
          <ThemeOptions />
        </div>
      </SheetContent>
    </Sheet>
  );
}
