import type { Metadata } from "next";
import { hasLocale } from "next-intl";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { notFound } from "next/navigation";
import { LegalDocumentView } from "@/components/legal/legal-document";
import { isLegalDocument } from "@/config/navigation";
import { routing } from "@/i18n/routing";
import { pageMetadata } from "@/lib/page-metadata";

export async function generateMetadata({ params }: PageProps<"/[locale]/legal/[document]">): Promise<Metadata> {
  const { locale, document } = await params;
  if (!hasLocale(routing.locales, locale) || !isLegalDocument(document)) return {};
  const t = await getTranslations({ locale, namespace: "Legal" });
  return pageMetadata({
    locale,
    href: `/legal/${document}`,
    title: t(`${document}.title`),
    description: t(`${document}.intro`),
  });
}

export default async function LegalPage({ params }: PageProps<"/[locale]/legal/[document]">) {
  const { locale, document } = await params;
  if (!hasLocale(routing.locales, locale) || !isLegalDocument(document)) notFound();
  setRequestLocale(locale);
  return <LegalDocumentView document={document} />;
}
