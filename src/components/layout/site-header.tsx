import { getSessionCookie } from "better-auth/cookies";
import { CircleUserRound } from "lucide-react";
import { getTranslations } from "next-intl/server";
import { headers } from "next/headers";
import { BrandLogo } from "@/components/brand/brand-logo";
import { LocaleMenu } from "@/components/i18n/locale-controls";
import { buttonVariants } from "@/components/ui/button";
import { Link } from "@/i18n/navigation";
import { cn } from "@/lib/utils";
import { AUTH_COOKIE_PREFIX } from "@/server/auth-cookie";
import { HeaderShell } from "./header-shell";
import { MainNav } from "./main-nav";
import { MobileNav } from "./mobile-nav";

/**
 * Fixed header. Desktop (≥1024px): logo, navigation, language, account, main CTA.
 * Smaller screens: logo, account, CTA and a menu button. "My account" is shown
 * when a session cookie is present (no database lookup per page); the account
 * pages verify the session itself.
 */
export async function SiteHeader() {
  const t = await getTranslations("Nav");
  const signedIn = Boolean(getSessionCookie(await headers(), { cookiePrefix: AUTH_COOKIE_PREFIX }));

  return (
    <HeaderShell>
      <div className="wide-container flex items-center gap-4 lg:gap-9">
        <Link
          href="/"
          className="inline-flex min-h-11 items-center rounded-md outline-none focus-visible:ring-3 focus-visible:ring-ring/60"
        >
          <BrandLogo />
        </Link>

        <MainNav className="hidden flex-1 lg:block" />

        <div className="ms-auto flex items-center gap-1 sm:gap-2 lg:ms-0">
          <LocaleMenu className="hidden lg:inline-flex" />
          <Link
            href={signedIn ? "/account" : "/sign-in"}
            className={cn(buttonVariants({ variant: "ghost" }), "gap-2 px-3")}
          >
            <CircleUserRound aria-hidden="true" className="size-5" />
            <span className="sr-only whitespace-nowrap xl:not-sr-only">{signedIn ? t("account") : t("signIn")}</span>
          </Link>
          <Link href="/plans" className={cn(buttonVariants(), "hidden whitespace-nowrap sm:inline-flex")}>
            {t("explorePlans")}
          </Link>
          <MobileNav className="lg:hidden" />
        </div>
      </div>
    </HeaderShell>
  );
}
