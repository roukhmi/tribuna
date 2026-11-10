"use client";

import { Search } from "lucide-react";
import { useTranslations } from "next-intl";
import { useId, useMemo, useState } from "react";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { Input } from "@/components/ui/input";
import type { FaqCategoryView } from "@/features/faq/queries";
import { normalizeForSearch } from "@/lib/search";

function Answer({ text }: { text: string }) {
  return (
    <>
      {text.split(/\n{2,}/).map((paragraph, index) => (
        <p key={index}>{paragraph}</p>
      ))}
    </>
  );
}

/** All questions by category, with an instant search that works in EN, FR and AR. */
export function FaqBrowser({ categories }: { categories: readonly FaqCategoryView[] }) {
  const t = useTranslations("Faq");
  const searchId = useId();
  const [query, setQuery] = useState("");
  const needle = normalizeForSearch(query);

  const visible = useMemo(() => {
    if (!needle) return categories;
    return categories
      .map((category) => ({
        ...category,
        entries: category.entries.filter((entry) =>
          normalizeForSearch(`${entry.question} ${entry.answer}`).includes(needle),
        ),
      }))
      .filter((category) => category.entries.length > 0);
  }, [categories, needle]);

  const resultCount = visible.reduce((total, category) => total + category.entries.length, 0);

  return (
    <div className="grid gap-10 lg:grid-cols-[17rem_1fr] lg:gap-14">
      <div className="space-y-6 lg:sticky lg:top-28 lg:self-start">
        <div role="search">
          <label htmlFor={searchId} className="mb-2 block text-[0.9375rem] font-semibold">
            {t("searchLabel")}
          </label>
          <div className="relative">
            <Search
              aria-hidden="true"
              className="pointer-events-none absolute start-3.5 top-1/2 size-5 -translate-y-1/2 text-muted-foreground"
            />
            <Input
              id={searchId}
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder={t("searchPlaceholder")}
              className="ps-11"
            />
          </div>
          <p role="status" className="sr-only">
            {needle ? t("resultCount", { count: resultCount }) : ""}
          </p>
        </div>
        {!needle && categories.length > 1 ? (
          <nav aria-label={t("categories")} className="hidden lg:block">
            <ul className="space-y-1">
              {categories.map((category) => (
                <li key={category.slug}>
                  <a
                    href={`#faq-${category.slug}`}
                    className="inline-flex min-h-10 items-center rounded-lg text-[0.9375rem] text-muted-foreground outline-none hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50"
                  >
                    {category.name}
                  </a>
                </li>
              ))}
            </ul>
          </nav>
        ) : null}
      </div>

      <div className="min-w-0 space-y-12">
        {visible.length === 0 ? (
          <p className="rounded-2xl border border-dashed p-6 text-muted-foreground">{t("noResults")}</p>
        ) : (
          visible.map((category) => (
            <section key={category.slug} id={`faq-${category.slug}`} aria-labelledby={`faq-${category.slug}-title`}>
              <h2 id={`faq-${category.slug}-title`} className="mb-2 text-2xl font-semibold tracking-tight">
                {category.name}
              </h2>
              <Accordion className="rounded-2xl border bg-card px-5 sm:px-6">
                {category.entries.map((entry) => (
                  <AccordionItem key={entry.id} value={entry.id}>
                    <AccordionTrigger>{entry.question}</AccordionTrigger>
                    <AccordionContent>
                      <Answer text={entry.answer} />
                    </AccordionContent>
                  </AccordionItem>
                ))}
              </Accordion>
            </section>
          ))
        )}
      </div>
    </div>
  );
}
