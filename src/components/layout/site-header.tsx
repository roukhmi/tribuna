import { getSessionCookie } from "better-auth/cookies";
import { CircleUserRound } from "lucide-react";
import { getTranslations } from "next-intl/server";
import { headers } from "next/headers";
import { BrandLogo } from "@/components/brand/brand-logo";
import { LocaleMenu } from "@/components/i18n/locale-controls";
import { ThemeMenu } from "@/components/theme/theme-controls";
import { buttonVariants } from "@/components/ui/button";
import { Link } from "@/i18n/navigation";
import { cn } from "@/lib/utils";
import { AUTH_COOKIE_PREFIX } from "@/server/auth";
import { MainNav } from "./main-nav";
import { MobileNav } from "./mobile-nav";

/**
 * Sticky header. Desktop (≥1024px): navigation, language, theme, account, main CTA.
 * Smaller screens: logo, account, CTA and a menu button. "My account" is shown
 * when a session cookie is present (no database lookup per page); the account
 * pages verify the session itself.
 */
export async function SiteHeader() {
  const t = await getTranslations("Nav");
  const signedIn = Boolean(getSessionCookie(await headers(), { cookiePrefix: AUTH_COOKIE_PREFIX }));

  return (
    <header className="sticky top-0 z-40 border-b bg-background/85 backdrop-blur-md supports-backdrop-filter:bg-background/70">
      <div className="page-container flex h-16 items-center justify-between gap-3 lg:h-18 xl:max-w-[80rem]">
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
          <Link
            href={signedIn ? "/account" : "/sign-in"}
            className={cn(buttonVariants({ variant: "ghost" }), "gap-2 px-3")}
          >
            <CircleUserRound aria-hidden="true" className="size-5" />
            <span className="sr-only whitespace-nowrap xl:not-sr-only">{signedIn ? t("account") : t("signIn")}</span>
          </Link>
          <Link
            href="/plans"
            className={cn(buttonVariants({ size: "sm" }), "ms-1 hidden h-10 px-4 whitespace-nowrap sm:inline-flex")}
          >
            {t("explorePlans")}
          </Link>
          <MobileNav className="lg:hidden" />
        </div>
      </div>
    </header>
  );
}
