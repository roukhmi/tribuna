import { LogOut } from "lucide-react";
import { getTranslations } from "next-intl/server";
import { notFound } from "next/navigation";
import { hasLocale } from "next-intl";
import { signOutAction } from "@/app/[locale]/(auth)/actions";
import { AccountNav } from "@/components/account/account-nav";
import { Button } from "@/components/ui/button";
import { routing } from "@/i18n/routing";
import { requireSession } from "@/server/session";

/**
 * The customer area. The proxy already sends visitors without a session cookie to
 * sign-in; this check also covers expired or revoked sessions.
 */
export default async function AccountLayout({ children, params }: LayoutProps<"/[locale]/account">) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  const session = await requireSession(locale, "/account");
  const t = await getTranslations("Account");

  return (
    <div className="page-container py-10 sm:py-14 print:max-w-none print:p-0">
      <div className="flex flex-col gap-4 border-b pb-6 sm:flex-row sm:items-center sm:justify-between print:hidden">
        <AccountNav />
        <div className="flex items-center justify-between gap-3 sm:justify-end">
          <span className="truncate text-[0.9375rem] text-muted-foreground">{session.user.email}</span>
          <form action={signOutAction}>
            <input type="hidden" name="locale" value={locale} />
            <Button type="submit" variant="outline" size="sm" className="h-10">
              <LogOut aria-hidden="true" className="size-4" />
              {t("signOut")}
            </Button>
          </form>
        </div>
      </div>
      <div className="pt-8 sm:pt-10 print:pt-0">{children}</div>
    </div>
  );
}
