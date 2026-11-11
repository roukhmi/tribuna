import "server-only";
import type { Locale } from "@/i18n/config";
import { localize, localizedTextSchema } from "@/lib/localized";
import { db } from "@/server/db";
import { env } from "@/server/env";
import { logger } from "@/server/logger";
import type { PlanView } from "./pricing";
import { planFeaturesSchema } from "./schemas";

/**
 * Active plans for the public site and checkout, localized, with their active
 * prices in the site currency. A plan whose stored content is invalid is skipped
 * and logged rather than breaking the page.
 */
export async function getPublicPlans(locale: Locale): Promise<PlanView[]> {
  const plans = await db.plan.findMany({
    where: { isActive: true },
    orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }],
    include: {
      prices: {
        where: { isActive: true, currency: env.DEFAULT_CURRENCY },
        orderBy: { durationMonths: "asc" },
      },
    },
  });

  return plans.flatMap((plan): PlanView[] => {
    const name = localizedTextSchema.safeParse(plan.name);
    const features = planFeaturesSchema.safeParse(plan.features);
    if (!name.success || !features.success) {
      logger.error("plans.invalid_content", { planId: plan.id, slug: plan.slug });
      return [];
    }
    return [
      {
        id: plan.id,
        slug: plan.slug,
        name: localize(name.data, locale),
        features: features.data.map((feature) => ({
          key: feature.key,
          label: localize(feature.label, locale),
          value: feature.value ? localize(feature.value, locale) : undefined,
          included: feature.included,
        })),
        prices: plan.prices.map(({ durationMonths, amount, currency }) => ({ durationMonths, amount, currency })),
      },
    ];
  });
}

/** The plan sold on the site: the first active plan that has at least one price. */
export async function getMainPlan(locale: Locale): Promise<PlanView | null> {
  return (await getPublicPlans(locale)).find((plan) => plan.prices.length > 0) ?? null;
}
