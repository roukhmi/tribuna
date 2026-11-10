import "server-only";
import type { Locale } from "@/i18n/config";
import { localize, localizedTextSchema } from "@/lib/localized";
import { db } from "@/server/db";
import { env } from "@/server/env";
import { logger } from "@/server/logger";
import type { PlanView } from "./pricing";
import { planFeaturesSchema } from "./schemas";

/**
 * Active plans for the public site, localized. Example plans (isSample) only
 * appear when SHOW_SAMPLE_CONTENT=true. A plan whose stored content is invalid is
 * skipped and logged rather than breaking the page.
 */
export async function getPublicPlans(
  locale: Locale,
  { includeSamples = env.SHOW_SAMPLE_CONTENT }: { includeSamples?: boolean } = {},
): Promise<PlanView[]> {
  const plans = await db.plan.findMany({
    where: { isActive: true, ...(includeSamples ? {} : { isSample: false }) },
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
    const optional = (value: unknown) => {
      const parsed = localizedTextSchema.safeParse(value);
      return parsed.success ? localize(parsed.data, locale) : undefined;
    };
    return [
      {
        id: plan.id,
        slug: plan.slug,
        name: localize(name.data, locale),
        tagline: optional(plan.tagline),
        description: optional(plan.description),
        maxDevices: plan.maxDevices,
        isRecommended: plan.isRecommended,
        isSample: plan.isSample,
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
