import type { Metadata } from "next";
import { hasLocale } from "next-intl";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { notFound } from "next/navigation";
import { AuthCard } from "@/components/auth/auth-card";
import { SignUpForm } from "@/components/auth/auth-forms";
import { Link, redirect } from "@/i18n/navigation";
import { routing } from "@/i18n/routing";
import { NO_INDEX } from "@/lib/no-index";
import { getSession } from "@/server/session";

export async function generateMetadata({ params }: PageProps<"/[locale]/sign-up">): Promise<Metadata> {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) return {};
  const t = await getTranslations({ locale, namespace: "Auth.signUp" });
  return { title: t("metaTitle"), robots: NO_INDEX };
}

export default async function SignUpPage({ params, searchParams }: PageProps<"/[locale]/sign-up">) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  setRequestLocale(locale);
  if (await getSession()) redirect({ href: "/account", locale });
  const t = await getTranslations("Auth.signUp");
  // Arriving from the home page's email field (?email=…): only used to pre-fill the form.
  const { email } = await searchParams;
  const defaultEmail = typeof email === "string" ? email.trim().slice(0, 254) : "";

  return (
    <AuthCard
      title={t("title")}
      subtitle={t("subtitle")}
      footer={
        <>
          {t("haveAccount")}{" "}
          <Link href="/sign-in" className="font-semibold text-brand-text underline-offset-4 hover:underline">
            {t("signIn")}
          </Link>
        </>
      }
    >
      <SignUpForm locale={locale} defaultEmail={defaultEmail} />
    </AuthCard>
  );
}
