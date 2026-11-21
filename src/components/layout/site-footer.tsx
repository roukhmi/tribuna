import { getTranslations } from "next-intl/server";
import { BrandLogo } from "@/components/brand/brand-logo";
import { LocaleLinks } from "@/components/i18n/locale-controls";
import { brand } from "@/config/brand";
import { enabledPaymentMethods } from "@/features/payments/server";
import { Link } from "@/i18n/navigation";

const linkClass =
  "inline-flex min-h-10 items-center rounded-sm text-[0.9375rem] text-subtle transition-colors outline-none hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/60";

export async function SiteFooter() {
  const t = await getTranslations("Footer");
  const tNav = await getTranslations("Nav");
  // Say how payment works today: bank transfer, or "ordering opens soon" while none is set up.
  const paymentNote = enabledPaymentMethods().includes("bank_transfer") ? t("payment") : t("paymentSoon");

  const columns = [
    {
      title: t("service"),
      links: [
        { href: "/plans", label: tNav("plans") },
        { href: { pathname: "/", hash: "how-it-works" }, label: tNav("howItWorks") },
        { href: "/faq", label: tNav("faq") },
      ],
    },
    {
      title: t("company"),
      links: [
        { href: "/about", label: tNav("about") },
        { href: "/contact", label: tNav("contact") },
      ],
    },
    {
      title: t("legal"),
      links: [
        { href: "/legal/terms", label: t("terms") },
        { href: "/legal/privacy", label: t("privacy") },
        { href: "/legal/refunds", label: t("refunds") },
      ],
    },
  ] as const;

  return (
    <footer className="mt-auto border-t print:hidden">
      <div className="wide-container grid gap-10 pt-14 pb-8 sm:grid-cols-2 md:grid-cols-[1.6fr_repeat(3,1fr)]">
        <div className="space-y-4 sm:col-span-2 md:col-span-1">
          <BrandLogo />
          <p className="max-w-80 text-[0.9375rem] text-subtle">{t("tagline")}</p>
          <p className="flex items-center gap-2.5 text-sm text-subtle">
            <span aria-hidden="true" className="size-2 shrink-0 rounded-full bg-gold" />
            {paymentNote}
          </p>
        </div>
        {columns.map((column) => (
          <nav key={column.title} aria-label={column.title}>
            <h2 className="mb-3 font-sans text-xs font-semibold tracking-[0.12em] text-muted-foreground uppercase">
              {column.title}
            </h2>
            <ul>
              {column.links.map((link) => (
                <li key={link.label}>
                  <Link href={link.href} className={linkClass}>
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        ))}
      </div>
      <div className="wide-container flex flex-col gap-4 border-t py-6 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-sm text-subtle">
          {t("rights", { year: new Date().getFullYear(), legalName: brand.legalName })}
        </p>
        <LocaleLinks />
      </div>
    </footer>
  );
}
