import { afterAll, beforeEach, describe, expect, it } from "vitest";
import { CATALOG_PLAN, seedCatalog } from "../../../prisma/catalog";
import { getFaqCategories } from "@/features/faq/queries";
import { getMainPlan, getPublicPlans } from "@/features/plans/queries";
import { db } from "@/server/db";
import { resetDatabase } from "../../support/db";

beforeEach(async () => {
  await resetDatabase(db);
  await seedCatalog(db);
});
afterAll(() => db.$disconnect());

describe("catalogue", () => {
  it("sells one subscription for 1, 3, 6 or 12 months at the business's prices", async () => {
    const plan = await getMainPlan("fr");
    expect(plan).toMatchObject({ slug: CATALOG_PLAN.slug, name: "Abonnement" });
    expect(plan!.prices).toEqual([
      { durationMonths: 1, amount: 999, currency: "EUR" },
      { durationMonths: 3, amount: 1_999, currency: "EUR" },
      { durationMonths: 6, amount: 3_499, currency: "EUR" },
      { durationMonths: 12, amount: 4_999, currency: "EUR" },
    ]);
  });

  it("is localized, features included", async () => {
    const plan = await getMainPlan("es");
    expect(plan!.name).toBe("Suscripción");
    expect(plan!.features.find((feature) => feature.key === "no_renewal")).toEqual({
      key: "no_renewal",
      label: "Sin renovación automática",
      value: undefined,
      included: true,
    });
  });

  it("can be seeded again without duplicates", async () => {
    await seedCatalog(db);
    expect(await db.plan.count()).toBe(1);
    expect(await db.planPrice.count()).toBe(4);
  });

  it("hides inactive prices, inactive plans and prices in another currency", async () => {
    const plan = await db.plan.findUniqueOrThrow({ where: { slug: CATALOG_PLAN.slug } });
    await db.planPrice.updateMany({ where: { planId: plan.id, durationMonths: 6 }, data: { isActive: false } });
    await db.planPrice.create({ data: { planId: plan.id, durationMonths: 24, amount: 50_000, currency: "MAD" } });
    expect((await getMainPlan("en"))!.prices.map((price) => price.durationMonths)).toEqual([1, 3, 12]);

    await db.plan.update({ where: { id: plan.id }, data: { isActive: false } });
    expect(await getMainPlan("en")).toBeNull();
  });

  it("skips a plan whose stored content is invalid instead of breaking the page", async () => {
    await db.plan.update({ where: { slug: CATALOG_PLAN.slug }, data: { name: { en: "Only English" } } });
    expect(await getPublicPlans("en")).toEqual([]);
  });
});

describe("FAQ", () => {
  it("returns published questions by category, in the requested language", async () => {
    const categories = await getFaqCategories("es");
    expect(categories.map((category) => category.slug)).toEqual(["plans-and-orders", "payment", "help"]);
    expect(categories[0]!.name).toBe("Planes y pedidos");
    expect(categories[0]!.entries[0]!.question).toBe("¿Cómo elijo una duración?");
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
