import type { Metadata } from "next";
import { hasLocale } from "next-intl";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { notFound } from "next/navigation";
import { AuthCard } from "@/components/auth/auth-card";
import { ForgotPasswordForm } from "@/components/auth/auth-forms";
import { buttonVariants } from "@/components/ui/button";
import { Link } from "@/i18n/navigation";
import { routing } from "@/i18n/routing";
import { NO_INDEX } from "@/lib/no-index";
import { cn } from "@/lib/utils";
import { env } from "@/server/env";
import { emailDeliveryEnabled } from "@/server/env-schema";

export async function generateMetadata({ params }: PageProps<"/[locale]/forgot-password">): Promise<Metadata> {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) return {};
  const t = await getTranslations({ locale, namespace: "Auth.forgot" });
  return { title: t("metaTitle"), robots: NO_INDEX };
}

export default async function ForgotPasswordPage({ params }: PageProps<"/[locale]/forgot-password">) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  setRequestLocale(locale);
  const t = await getTranslations("Auth.forgot");
  // Without an email service, password reset goes through support (staff set a new password).
  const withEmail = emailDeliveryEnabled(env);

  return (
    <AuthCard
      title={t("title")}
      subtitle={withEmail ? t("subtitle") : undefined}
      footer={
        <Link href="/sign-in" className="font-semibold text-brand-text underline-offset-4 hover:underline">
          {t("back")}
        </Link>
      }
    >
      {withEmail ? (
        <ForgotPasswordForm locale={locale} />
      ) : (
        <div className="space-y-6">
          <p className="text-lg leading-relaxed text-muted-foreground">{t("noEmailText")}</p>
          <Link href="/contact" className={cn(buttonVariants({ size: "lg" }), "w-full")}>
            {t("contact")}
          </Link>
        </div>
      )}
    </AuthCard>
  );
}
