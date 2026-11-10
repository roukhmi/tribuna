import { FileWarning } from "lucide-react";
import { useTranslations } from "next-intl";
import type { LegalDocument as LegalDocumentKey } from "@/config/navigation";

const TERMS = ["who", "service", "orders", "payment", "activation", "withdrawal", "support", "law"] as const;
const PRIVACY = ["controller", "data", "purposes", "cndp", "retention", "recipients", "rights", "cookies"] as const;
const REFUNDS = ["eligibility", "request", "delay", "method"] as const;

type Section = { key: string; title: string; text: string };

function useSections(document: LegalDocumentKey): Section[] {
  const t = useTranslations("Legal");
  switch (document) {
    case "terms":
      return TERMS.map((key) => ({
        key,
        title: t(`terms.sections.${key}.title`),
        text: t(`terms.sections.${key}.text`),
      }));
    case "privacy":
      return PRIVACY.map((key) => ({
        key,
        title: t(`privacy.sections.${key}.title`),
        text: t(`privacy.sections.${key}.text`),
      }));
    case "refunds":
      return REFUNDS.map((key) => ({
        key,
        title: t(`refunds.sections.${key}.title`),
        text: t(`refunds.sections.${key}.text`),
      }));
  }
}

/**
 * Legal page skeleton. Until the business supplies its legal text, each section
 * says what it must contain, and a visible notice marks the page as a draft.
 */
export function LegalDocumentView({ document }: { document: LegalDocumentKey }) {
  const t = useTranslations("Legal");
  const sections = useSections(document);

  return (
    <article className="page-container max-w-3xl py-14 sm:py-20">
      <h1 className="text-4xl font-semibold tracking-tight sm:text-5xl">{t(`${document}.title`)}</h1>
      <p className="mt-4 text-lg text-muted-foreground">{t(`${document}.intro`)}</p>

      <div
        role="note"
        className="mt-8 flex gap-3 rounded-2xl border border-status-warning-fg/30 bg-status-warning-bg p-5 text-status-warning-fg"
      >
        <FileWarning aria-hidden="true" className="mt-0.5 size-5 shrink-0" />
        <p className="font-medium">{t("draftNotice")}</p>
      </div>

      <ol className="mt-12 space-y-10">
        {sections.map((section, index) => (
          <li key={section.key}>
            <h2 className="text-2xl font-semibold tracking-tight">
              <span className="me-2 text-brand-text tabular-nums">{index + 1}.</span>
              {section.title}
            </h2>
            <p className="mt-3 leading-relaxed text-muted-foreground">{section.text}</p>
          </li>
        ))}
      </ol>
    </article>
  );
}
