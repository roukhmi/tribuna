import { afterAll, beforeEach, describe, expect, it } from "vitest";
import { seedSampleContent } from "../../../prisma/sample-content";
import { getFaqCategories } from "@/features/faq/queries";
import { getPublicPlans } from "@/features/plans/queries";
import { db } from "@/server/db";
import { resetDatabase } from "../../support/db";

beforeEach(async () => {
  await resetDatabase(db);
  await seedSampleContent(db);
});
afterAll(() => db.$disconnect());

describe("public plans", () => {
  it("returns active plans in order, localized, with their prices", async () => {
    const plans = await getPublicPlans("fr", { includeSamples: true });

    expect(plans.map((plan) => plan.slug)).toEqual(["essential", "plus", "premium"]);
    expect(plans[0]).toMatchObject({ name: "Essentiel", tagline: "Pour un écran", maxDevices: 1, isSample: true });
    expect(plans[0]!.prices.map((price) => price.durationMonths)).toEqual([1, 3, 6, 12]);
    expect(plans[1]!.features.find((feature) => feature.key === "support")).toEqual({
      key: "support",
      label: "Assistance",
      value: "Prioritaire",
      included: true,
    });
  });

  it("never shows example plans unless they are explicitly allowed", async () => {
    expect(await getPublicPlans("en", { includeSamples: false })).toEqual([]);
  });

  it("hides inactive plans and inactive prices", async () => {
    await db.plan.update({ where: { slug: "premium" }, data: { isActive: false } });
    const plus = await db.plan.findUniqueOrThrow({ where: { slug: "plus" } });
    await db.planPrice.updateMany({ where: { planId: plus.id, durationMonths: 6 }, data: { isActive: false } });

    const plans = await getPublicPlans("en", { includeSamples: true });
    expect(plans.map((plan) => plan.slug)).toEqual(["essential", "plus"]);
    expect(plans[1]!.prices.map((price) => price.durationMonths)).toEqual([1, 3, 12]);
  });

  it("skips a plan whose stored content is invalid instead of breaking the page", async () => {
    await db.plan.update({ where: { slug: "plus" }, data: { name: { en: "Only English" } } });
    const plans = await getPublicPlans("ar", { includeSamples: true });
    expect(plans.map((plan) => plan.slug)).toEqual(["essential", "premium"]);
    expect(plans[0]!.name).toBe("أساسي");
  });
});

describe("FAQ", () => {
  it("returns published questions by category, in the requested language", async () => {
    const categories = await getFaqCategories("ar");
    expect(categories.map((category) => category.slug)).toEqual(["plans-and-orders", "payment", "help"]);
    expect(categories[0]!.name).toBe("الباقات والطلبات");
    expect(categories[0]!.entries[0]!.question).toBe("كيف أختار باقة؟");
  });

  it("filters by category and limits entries", async () => {
    const categories = await getFaqCategories("en", { categorySlugs: ["payment"], limitPerCategory: 1 });
    expect(categories).toHaveLength(1);
    expect(categories[0]!.entries).toHaveLength(1);
  });

  it("leaves out unpublished questions and empty categories", async () => {
    const help = await db.faqCategory.findUniqueOrThrow({ where: { slug: "help" } });
    await db.faq.updateMany({ where: { categoryId: help.id }, data: { isPublished: false } });
    const categories = await getFaqCategories("en");
    expect(categories.map((category) => category.slug)).toEqual(["plans-and-orders", "payment"]);
  });
});
