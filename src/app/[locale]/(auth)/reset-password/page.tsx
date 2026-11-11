import type { Metadata } from "next";
import { hasLocale } from "next-intl";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { notFound } from "next/navigation";
import { AuthCard } from "@/components/auth/auth-card";
import { ResetPasswordForm } from "@/components/auth/auth-forms";
import { FormAlert } from "@/components/forms/form-field";
import { buttonVariants } from "@/components/ui/button";
import { Link } from "@/i18n/navigation";
import { routing } from "@/i18n/routing";
import { NO_INDEX } from "@/lib/no-index";
import { cn } from "@/lib/utils";

export async function generateMetadata({ params }: PageProps<"/[locale]/reset-password">): Promise<Metadata> {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) return {};
  const t = await getTranslations({ locale, namespace: "Auth.reset" });
  return { title: t("metaTitle"), robots: NO_INDEX };
}

const first = (value: string | string[] | undefined) => (Array.isArray(value) ? value[0] : value);

/** Reached from the reset email: Better Auth checks the link first and adds ?token= (or ?error=). */
export default async function ResetPasswordPage({ params, searchParams }: PageProps<"/[locale]/reset-password">) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  setRequestLocale(locale);
  const t = await getTranslations("Auth");
  const query = await searchParams;
  const token = first(query.token);
  const usable = Boolean(token) && !first(query.error);

  return (
    <AuthCard title={t("reset.title")} subtitle={usable ? t("reset.subtitle") : undefined}>
      {usable && token ? (
        <ResetPasswordForm locale={locale} token={token} />
      ) : (
        <div className="space-y-6">
          <FormAlert>{t("errors.invalidLink")}</FormAlert>
          <Link href="/forgot-password" className={cn(buttonVariants({ size: "lg" }), "w-full")}>
            {t("reset.newLink")}
          </Link>
        </div>
      )}
    </AuthCard>
  );
}
