import { getTranslations } from "next-intl/server";
import { BrandLogo } from "@/components/brand/brand-logo";
import { LocaleLinks } from "@/components/i18n/locale-controls";
import { brand } from "@/config/brand";
import { Link } from "@/i18n/navigation";

const linkClass =
  "inline-flex min-h-10 items-center rounded-md text-[0.9375rem] text-muted-foreground outline-none hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50";

export async function SiteFooter() {
  const t = await getTranslations("Footer");
  const tNav = await getTranslations("Nav");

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
    <footer className="mt-auto border-t bg-card">
      <div className="page-container grid gap-10 py-12 md:grid-cols-[1.4fr_repeat(3,1fr)] md:gap-8 lg:py-16">
        <div className="space-y-4">
          <BrandLogo />
          <p className="max-w-xs text-[0.9375rem] text-muted-foreground">{t("tagline")}</p>
          <p className="text-sm text-muted-foreground">{t("payment")}</p>
        </div>
        {columns.map((column) => (
          <nav key={column.title} aria-label={column.title}>
            <h2 className="mb-3 text-sm font-semibold tracking-wide">{column.title}</h2>
            <ul className="space-y-1">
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
      <div className="border-t">
        <div className="page-container flex flex-col gap-4 py-6 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-sm text-muted-foreground">
            {t("rights", { year: new Date().getFullYear(), legalName: brand.legalName })}
          </p>
          <LocaleLinks />
        </div>
      </div>
    </footer>
  );
}
