/**
 * Example catalogue content for development and previews.
 *
 *  • Plans are flagged isSample: they carry an "Example" badge, are hidden unless
 *    SHOW_SAMPLE_CONTENT=true, and must be replaced by the real catalogue.
 *  • FAQ entries only describe how this platform actually works (no invented
 *    policies such as refund delays or activation times); edit them freely.
 *
 * Used by `npm run db:seed` (when SEED_SAMPLE_CONTENT=true) and the end-to-end tests.
 */
import type { PlanFeatureInput } from "../src/features/plans/schemas";
import type { LocalizedText } from "../src/lib/localized";
import type { DbClient } from "../src/server/create-db";

type SamplePlan = {
  slug: string;
  name: LocalizedText;
  tagline: LocalizedText;
  maxDevices: number;
  isRecommended: boolean;
  sortOrder: number;
  /** months → amount in centimes (MAD) */
  prices: Record<number, number>;
  features: PlanFeatureInput[];
};

const feature = {
  quality: (value: LocalizedText): PlanFeatureInput => ({
    key: "video_quality",
    label: { en: "Video quality", fr: "Qualité vidéo", ar: "جودة الفيديو" },
    value,
  }),
  support: (value: LocalizedText): PlanFeatureInput => ({
    key: "support",
    label: { en: "Support", fr: "Assistance", ar: "الدعم" },
    value,
  }),
  setup: (included: boolean): PlanFeatureInput => ({
    key: "setup_help",
    label: { en: "Help with setup", fr: "Aide à la configuration", ar: "مساعدة في الإعداد" },
    included,
  }),
};

export const SAMPLE_PLANS: SamplePlan[] = [
  {
    slug: "essential",
    name: { en: "Essential", fr: "Essentiel", ar: "أساسي" },
    tagline: { en: "For one screen", fr: "Pour un écran", ar: "لشاشة واحدة" },
    maxDevices: 1,
    isRecommended: false,
    sortOrder: 1,
    prices: { 1: 9_900, 3: 27_900, 6: 49_900, 12: 89_900 },
    features: [
      feature.quality({ en: "HD", fr: "HD", ar: "HD" }),
      feature.support({ en: "Standard", fr: "Standard", ar: "عادي" }),
      feature.setup(false),
    ],
  },
  {
    slug: "plus",
    name: { en: "Plus", fr: "Plus", ar: "بلس" },
    tagline: { en: "For two screens", fr: "Pour deux écrans", ar: "لشاشتين" },
    maxDevices: 2,
    isRecommended: true,
    sortOrder: 2,
    prices: { 1: 14_900, 3: 41_900, 6: 77_900, 12: 139_900 },
    features: [
      feature.quality({ en: "Full HD", fr: "Full HD", ar: "Full HD" }),
      feature.support({ en: "Priority", fr: "Prioritaire", ar: "أولوية" }),
      feature.setup(true),
    ],
  },
  {
    slug: "premium",
    name: { en: "Premium", fr: "Premium", ar: "بريميوم" },
    tagline: { en: "For the whole family", fr: "Pour toute la famille", ar: "لكل العائلة" },
    maxDevices: 4,
    isRecommended: false,
    sortOrder: 3,
    prices: { 1: 19_900, 3: 55_900, 6: 104_900, 12: 189_900 },
    features: [
      feature.quality({ en: "Up to 4K", fr: "Jusqu’à 4K", ar: "حتى 4K" }),
      feature.support({ en: "Priority", fr: "Prioritaire", ar: "أولوية" }),
      feature.setup(true),
    ],
  },
];

type SampleFaqCategory = {
  slug: string;
  name: LocalizedText;
  entries: Array<{ question: LocalizedText; answer: LocalizedText }>;
};

export const SAMPLE_FAQ: SampleFaqCategory[] = [
  {
    slug: "plans-and-orders",
    name: { en: "Plans and orders", fr: "Offres et commandes", ar: "الباقات والطلبات" },
    entries: [
      {
        question: { en: "How do I choose a plan?", fr: "Comment choisir une offre ?", ar: "كيف أختار باقة؟" },
        answer: {
          en: "Compare the plans on the plans page: each one shows the total price for the duration you choose, the number of devices included and what is included. If you are not sure, contact us and we will help you choose.",
          fr: "Comparez les offres sur la page des offres : chacune affiche le prix total pour la durée choisie, le nombre d’appareils inclus et ce qu’elle comprend. En cas de doute, contactez-nous et nous vous aiderons à choisir.",
          ar: "قارن بين الباقات في صفحة الباقات: تعرض كل باقة السعر الإجمالي للمدة التي تختارها، وعدد الأجهزة المشمولة، وما تتضمنه. إذا لم تكن متأكدًا، تواصل معنا وسنساعدك على الاختيار.",
        },
      },
      {
        question: {
          en: "Is the price shown the total I will pay?",
          fr: "Le prix affiché est-il le total à payer ?",
          ar: "هل السعر المعروض هو المبلغ الإجمالي الذي سأدفعه؟",
        },
        answer: {
          en: "Yes. The price shown is the total for the whole duration, and the full amount is always shown before you confirm your order. There are no hidden fees.",
          fr: "Oui. Le prix affiché est le total pour toute la durée, et le montant complet est toujours affiché avant de confirmer votre commande. Il n’y a aucun frais caché.",
          ar: "نعم. السعر المعروض هو المبلغ الإجمالي للمدة كاملة، ويُعرض المبلغ الكامل دائمًا قبل تأكيد طلبك. لا توجد أي رسوم خفية.",
        },
      },
      {
        question: {
          en: "Does my subscription renew automatically?",
          fr: "Mon abonnement se renouvelle-t-il automatiquement ?",
          ar: "هل يتجدد اشتراكي تلقائيًا؟",
        },
        answer: {
          en: "No. Your subscription stops at the end of the period you paid for. You can renew it whenever you want.",
          fr: "Non. Votre abonnement s’arrête à la fin de la période payée. Vous pouvez le renouveler quand vous le souhaitez.",
          ar: "لا. يتوقف اشتراكك عند نهاية المدة التي دفعت ثمنها، ويمكنك تجديده متى شئت.",
        },
      },
    ],
  },
  {
    slug: "payment",
    name: { en: "Payment", fr: "Paiement", ar: "الدفع" },
    entries: [
      {
        question: {
          en: "Which payment methods can I use?",
          fr: "Quels moyens de paiement puis-je utiliser ?",
          ar: "ما وسائل الدفع المتاحة؟",
        },
        answer: {
          en: "You can pay by bank transfer. Card payment will be added soon.",
          fr: "Vous pouvez payer par virement bancaire. Le paiement par carte sera bientôt ajouté.",
          ar: "يمكنك الدفع عبر التحويل البنكي. سيُضاف الدفع بالبطاقة قريبًا.",
        },
      },
      {
        question: {
          en: "How does payment by bank transfer work?",
          fr: "Comment fonctionne le paiement par virement ?",
          ar: "كيف يتم الدفع عبر التحويل البنكي؟",
        },
        answer: {
          en: "After your order, you receive our bank details and your order reference. Make the transfer with this reference in the description. Our team checks the payment and confirms it, and your order is updated at each step.",
          fr: "Après votre commande, vous recevez nos coordonnées bancaires et la référence de votre commande. Faites le virement en indiquant cette référence dans le libellé. Notre équipe vérifie le paiement et le confirme, et votre commande est mise à jour à chaque étape.",
          ar: "بعد طلبك، تتوصل بمعلوماتنا البنكية وبمرجع طلبك. أجرِ التحويل مع ذكر هذا المرجع في وصف التحويل. يتحقق فريقنا من الدفعة ويؤكدها، ويتم تحديث طلبك في كل خطوة.",
        },
      },
      {
        question: {
          en: "Is my payment checked?",
          fr: "Mon paiement est-il vérifié ?",
          ar: "هل يتم التحقق من دفعتي؟",
        },
        answer: {
          en: "Yes. Every payment is verified by our team before your order is confirmed.",
          fr: "Oui. Chaque paiement est vérifié par notre équipe avant la confirmation de votre commande.",
          ar: "نعم. يتحقق فريقنا من كل دفعة قبل تأكيد طلبك.",
        },
      },
    ],
  },
  {
    slug: "help",
    name: { en: "Help and support", fr: "Aide et assistance", ar: "المساعدة والدعم" },
    entries: [
      {
        question: {
          en: "In which languages can I get help?",
          fr: "Dans quelles langues puis-je obtenir de l’aide ?",
          ar: "بأي لغات يمكنني الحصول على المساعدة؟",
        },
        answer: {
          en: "You can write to us in English, French or Arabic.",
          fr: "Vous pouvez nous écrire en français, en anglais ou en arabe.",
          ar: "يمكنك مراسلتنا بالعربية أو الفرنسية أو الإنجليزية.",
        },
      },
      {
        question: {
          en: "How do I contact support?",
          fr: "Comment contacter l’assistance ?",
          ar: "كيف أتواصل مع الدعم؟",
        },
        answer: {
          en: "Use the contact form: you get a request reference straight away, and we reply by email.",
          fr: "Utilisez le formulaire de contact : vous recevez immédiatement une référence de demande, et nous vous répondons par e-mail.",
          ar: "استخدم نموذج الاتصال: تحصل فورًا على مرجع لطلبك، ونرد عليك عبر البريد الإلكتروني.",
        },
      },
    ],
  },
];

export async function seedSampleContent(db: DbClient, currency = "MAD") {
  for (const plan of SAMPLE_PLANS) {
    const data = {
      name: plan.name,
      tagline: plan.tagline,
      features: plan.features,
      maxDevices: plan.maxDevices,
      isRecommended: plan.isRecommended,
      sortOrder: plan.sortOrder,
      isActive: true,
      isSample: true,
    };
    const saved = await db.plan.upsert({
      where: { slug: plan.slug },
      create: { slug: plan.slug, ...data },
      update: data,
    });
    for (const [months, amount] of Object.entries(plan.prices)) {
      const durationMonths = Number(months);
      await db.planPrice.upsert({
        where: { planId_durationMonths_currency: { planId: saved.id, durationMonths, currency } },
        create: { planId: saved.id, durationMonths, amount, currency },
        update: { amount, isActive: true },
      });
    }
  }

  for (const [categoryIndex, category] of SAMPLE_FAQ.entries()) {
    const saved = await db.faqCategory.upsert({
      where: { slug: category.slug },
      create: { slug: category.slug, name: category.name, sortOrder: categoryIndex },
      update: { name: category.name, sortOrder: categoryIndex },
    });
    await db.faq.deleteMany({ where: { categoryId: saved.id } });
    await db.faq.createMany({
      data: category.entries.map((entry, index) => ({
        categoryId: saved.id,
        question: entry.question,
        answer: entry.answer,
        sortOrder: index,
        isPublished: true,
      })),
    });
  }
}
