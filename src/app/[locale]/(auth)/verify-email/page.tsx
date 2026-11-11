import type { Metadata } from "next";
import { hasLocale } from "next-intl";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { notFound } from "next/navigation";
import { AuthCard } from "@/components/auth/auth-card";
import { buttonVariants } from "@/components/ui/button";
import { Link, redirect } from "@/i18n/navigation";
import { routing } from "@/i18n/routing";
import { NO_INDEX } from "@/lib/no-index";
import { cn } from "@/lib/utils";
import { getSession } from "@/server/session";

export async function generateMetadata({ params }: PageProps<"/[locale]/verify-email">): Promise<Metadata> {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) return {};
  const t = await getTranslations({ locale, namespace: "Auth.verify" });
  return { title: t("metaTitle"), robots: NO_INDEX };
}

/**
 * Where the confirmation link lands after Better Auth has checked it. Success signs
 * the customer in (autoSignInAfterVerification) and opens the account; an expired or
 * invalid link arrives with ?error= and explains how to get a new one.
 */
export default async function VerifyEmailPage({ params, searchParams }: PageProps<"/[locale]/verify-email">) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  setRequestLocale(locale);
  const { error } = await searchParams;

  if (!error) {
    const session = await getSession();
    redirect({ href: session ? { pathname: "/account", query: { welcome: "1" } } : "/sign-in", locale });
  }

  const t = await getTranslations("Auth.verify");
  return (
    <AuthCard title={t("title")} subtitle={t("text")}>
      <Link href="/sign-in" className={cn(buttonVariants({ size: "lg" }), "w-full")}>
        {t("signIn")}
      </Link>
    </AuthCard>
  );
}
