import { getTranslations } from "next-intl/server";
import { BrandLogo } from "@/components/brand/brand-logo";
import { LocaleMenu } from "@/components/i18n/locale-controls";
import { ThemeMenu } from "@/components/theme/theme-controls";
import { buttonVariants } from "@/components/ui/button";
import { Link } from "@/i18n/navigation";
import { cn } from "@/lib/utils";
import { MainNav } from "./main-nav";
import { MobileNav } from "./mobile-nav";

/**
 * Sticky header. Desktop (≥1024px): navigation, language, theme, main CTA.
 * Smaller screens: logo, CTA and a menu button. Account links arrive with
 * sign-in (Phase 4) — no link points to a page that does not exist yet.
 */
export async function SiteHeader() {
  const t = await getTranslations("Nav");

  return (
    <header className="sticky top-0 z-40 border-b bg-background/85 backdrop-blur-md supports-backdrop-filter:bg-background/70">
      <div className="page-container flex h-16 items-center justify-between gap-3 lg:h-18">
        <Link
          href="/"
          className="-ms-1 inline-flex min-h-11 items-center rounded-lg px-1 outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
        >
          <BrandLogo />
        </Link>

        <MainNav className="hidden lg:block" />

        <div className="flex items-center gap-1">
          <LocaleMenu className="hidden lg:inline-flex" />
          <ThemeMenu className="hidden lg:inline-flex" />
          <Link href="/plans" className={cn(buttonVariants({ size: "sm" }), "ms-1 hidden h-10 px-4 sm:inline-flex")}>
            {t("explorePlans")}
          </Link>
          <MobileNav className="lg:hidden" />
        </div>
      </div>
    </header>
  );
}
