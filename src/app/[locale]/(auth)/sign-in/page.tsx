import type { Metadata } from "next";
import { hasLocale } from "next-intl";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { notFound } from "next/navigation";
import { AuthCard } from "@/components/auth/auth-card";
import { SignInForm } from "@/components/auth/auth-forms";
import { FormNotice } from "@/components/forms/form-field";
import { safeNextPath } from "@/features/auth/schemas";
import { Link, redirect } from "@/i18n/navigation";
import { routing } from "@/i18n/routing";
import { NO_INDEX } from "@/lib/no-index";
import { getSession } from "@/server/session";

export async function generateMetadata({ params }: PageProps<"/[locale]/sign-in">): Promise<Metadata> {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) return {};
  const t = await getTranslations({ locale, namespace: "Auth.signIn" });
  return { title: t("metaTitle"), robots: NO_INDEX };
}

const first = (value: string | string[] | undefined) => (Array.isArray(value) ? value[0] : value);

export default async function SignInPage({ params, searchParams }: PageProps<"/[locale]/sign-in">) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  setRequestLocale(locale);
  const query = await searchParams;
  const requestedNext = first(query.next);
  const next = requestedNext ? safeNextPath(requestedNext) : undefined;

  if (await getSession()) redirect({ href: next ?? "/account", locale });
  const t = await getTranslations("Auth.signIn");

  const notice =
    first(query.reset) === "1" ? (
      <FormNotice>{t("passwordChanged")}</FormNotice>
    ) : next ? (
      <p className="rounded-xl border bg-muted/60 p-4 font-medium">{t("continue")}</p>
    ) : null;

  return (
    <AuthCard
      title={t("title")}
      subtitle={t("subtitle")}
      footer={
        <>
          {t("noAccount")}{" "}
          <Link href="/sign-up" className="font-semibold text-brand-text underline-offset-4 hover:underline">
            {t("createAccount")}
          </Link>
        </>
      }
    >
      <SignInForm locale={locale} next={next} notice={notice} />
    </AuthCard>
  );
}
