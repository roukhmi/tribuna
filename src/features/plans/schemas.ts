import { z } from "zod";
import { localizedTextSchema } from "@/lib/localized";

/**
 * A plan feature as stored in plans.features (JSON). `value` is optional text
 * ("4K", "Priority"); without it the feature is shown as included or not.
 */
export const planFeatureSchema = z.object({
  key: z.string().regex(/^[a-z0-9_]+$/),
  label: localizedTextSchema,
  value: localizedTextSchema.optional(),
  included: z.boolean().default(true),
});

export const planFeaturesSchema = z.array(planFeatureSchema).max(30);

export type PlanFeatureInput = z.input<typeof planFeatureSchema>;
