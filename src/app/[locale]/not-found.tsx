import { useTranslations } from "next-intl";
import { NotFoundView, notFoundActionClassName } from "@/components/errors/not-found-view";
import { Link } from "@/i18n/navigation";

/**
 * The localized 404. Unknown URLs, /admin, and the secret admin path requested
 * without a staff session all end up here — they are indistinguishable.
 */
export default function LocaleNotFound() {
  const t = useTranslations("NotFound");
  return (
    <NotFoundView
      title={t("title")}
      description={t("description")}
      action={
        <Link href="/" className={notFoundActionClassName}>
          {t("backHome")}
        </Link>
      }
    />
  );
}
