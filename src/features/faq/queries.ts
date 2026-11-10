import "server-only";
import type { Locale } from "@/i18n/config";
import { localize, localizedTextSchema } from "@/lib/localized";
import { db } from "@/server/db";

export type FaqEntryView = { id: string; question: string; answer: string };
export type FaqCategoryView = { slug: string; name: string; entries: FaqEntryView[] };

/** Published questions grouped by category, localized; empty categories are left out. */
export async function getFaqCategories(
  locale: Locale,
  options: { categorySlugs?: string[]; limitPerCategory?: number } = {},
): Promise<FaqCategoryView[]> {
  const categories = await db.faqCategory.findMany({
    where: options.categorySlugs ? { slug: { in: options.categorySlugs } } : undefined,
    orderBy: { sortOrder: "asc" },
    include: {
      faqs: {
        where: { isPublished: true },
        orderBy: { sortOrder: "asc" },
        take: options.limitPerCategory,
      },
    },
  });

  return categories
    .map((category) => {
      const name = localizedTextSchema.safeParse(category.name);
      const entries = category.faqs.flatMap((faq): FaqEntryView[] => {
        const question = localizedTextSchema.safeParse(faq.question);
        const answer = localizedTextSchema.safeParse(faq.answer);
        return question.success && answer.success
          ? [{ id: faq.id, question: localize(question.data, locale), answer: localize(answer.data, locale) }]
          : [];
      });
      return name.success ? { slug: category.slug, name: localize(name.data, locale), entries } : null;
    })
    .filter((category): category is FaqCategoryView => category !== null && category.entries.length > 0);
}
