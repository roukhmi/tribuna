/**
 * The catalogue: one subscription sold for 1, 3, 6 or 12 months, and the starter FAQ.
 *
 *  • Prices are the business's real prices. Until plans are managed in the admin
 *    area (Phase 8), this file is their source of truth: `npm run db:seed` creates
 *    or updates them.
 *  • Plan features and FAQ answers only state how this platform actually works
 *    (no invented channel counts, devices, delays or policies).
 *
 * Used by `npm run db:seed` and the integration and end-to-end tests.
 */
import type { PlanFeatureInput } from "../src/features/plans/schemas";
import type { LocalizedText } from "../src/lib/localized";
import type { DbClient } from "../src/server/create-db";

/** Currency of the prices below. DEFAULT_CURRENCY must match it for them to be shown. */
export const CATALOG_CURRENCY = "EUR";

export const CATALOG_PLAN = {
  slug: "subscription",
  name: { en: "Subscription", fr: "Abonnement", es: "Suscripción" },
  /** months → amount in cents */
  prices: { 1: 999, 3: 1_999, 6: 3_499, 12: 4_999 } as Record<number, number>,
  features: [
    {
      key: "one_payment",
      label: {
        en: "One payment for the whole period",
        fr: "Un seul paiement pour toute la période",
        es: "Un solo pago para todo el periodo",
      },
    },
    {
      key: "no_renewal",
      label: { en: "No automatic renewal", fr: "Aucun renouvellement automatique", es: "Sin renovación automática" },
    },
    {
      key: "verified_activation",
      label: {
        en: "Activated once your payment is verified",
        fr: "Activé dès que votre paiement est vérifié",
        es: "Se activa en cuanto se verifica tu pago",
      },
    },
    {
      key: "order_tracking",
      label: {
        en: "Order tracking in your account",
        fr: "Suivi de commande dans votre compte",
        es: "Seguimiento del pedido en tu cuenta",
      },
    },
    {
      key: "support_languages",
      label: {
        en: "Help in English, French and Spanish",
        fr: "Aide en français, en anglais et en espagnol",
        es: "Ayuda en español, francés e inglés",
      },
    },
  ] satisfies PlanFeatureInput[],
};

type FaqCategory = {
  slug: string;
  name: LocalizedText;
  entries: Array<{ question: LocalizedText; answer: LocalizedText }>;
};

export const STARTER_FAQ: FaqCategory[] = [
  {
    slug: "plans-and-orders",
    name: { en: "Plans and orders", fr: "Offres et commandes", es: "Planes y pedidos" },
    entries: [
      {
        question: {
          en: "How do I choose a duration?",
          fr: "Comment choisir une durée ?",
          es: "¿Cómo elijo una duración?",
        },
        answer: {
          en: "Every duration gives you the same subscription: only its length and its price change. The longer the duration, the less you pay per month. If you are not sure, contact us and we will help you choose.",
          fr: "Chaque durée vous donne le même abonnement : seuls sa durée et son prix changent. Plus la durée est longue, moins vous payez par mois. En cas de doute, contactez-nous et nous vous aiderons à choisir.",
          es: "Todas las duraciones te dan la misma suscripción: solo cambian su duración y su precio. Cuanto más larga es la duración, menos pagas al mes. Si tienes dudas, contáctanos y te ayudaremos a elegir.",
        },
      },
      {
        question: {
          en: "Is the price shown the total I will pay?",
          fr: "Le prix affiché est-il le total à payer ?",
          es: "¿El precio que se muestra es el total que pagaré?",
        },
        answer: {
          en: "Yes. The price shown is the total for the whole duration, and the full amount is shown again before you place your order. There are no hidden fees.",
          fr: "Oui. Le prix affiché est le total pour toute la durée, et le montant complet est affiché à nouveau avant de passer commande. Il n’y a aucun frais caché.",
          es: "Sí. El precio que se muestra es el total de toda la duración, y el importe completo se muestra de nuevo antes de hacer el pedido. No hay costes ocultos.",
        },
      },
      {
        question: {
          en: "Does my subscription renew automatically?",
          fr: "Mon abonnement se renouvelle-t-il automatiquement ?",
          es: "¿Mi suscripción se renueva automáticamente?",
        },
        answer: {
          en: "No. Your subscription stops at the end of the period you paid for. You can order a new period whenever you want.",
          fr: "Non. Votre abonnement s’arrête à la fin de la période payée. Vous pouvez commander une nouvelle période quand vous le souhaitez.",
          es: "No. Tu suscripción termina al final del periodo que has pagado. Puedes pedir un nuevo periodo cuando quieras.",
        },
      },
      {
        question: {
          en: "How do I follow my order?",
          fr: "Comment suivre ma commande ?",
          es: "¿Cómo sigo mi pedido?",
        },
        answer: {
          en: "Sign in and open My orders. Each order shows where it stands, from payment to activation, with the date of every step.",
          fr: "Connectez-vous et ouvrez Mes commandes. Chaque commande indique où elle en est, du paiement à l’activation, avec la date de chaque étape.",
          es: "Inicia sesión y abre Mis pedidos. Cada pedido muestra en qué punto está, del pago a la activación, con la fecha de cada paso.",
        },
      },
    ],
  },
  {
    slug: "payment",
    name: { en: "Payment", fr: "Paiement", es: "Pago" },
    entries: [
      {
        question: {
          en: "Which payment methods can I use?",
          fr: "Quels moyens de paiement puis-je utiliser ?",
          es: "¿Qué métodos de pago puedo usar?",
        },
        answer: {
          en: "You can pay by bank transfer. Card payment will be added soon.",
          fr: "Vous pouvez payer par virement bancaire. Le paiement par carte sera bientôt ajouté.",
          es: "Puedes pagar por transferencia bancaria. El pago con tarjeta llegará pronto.",
        },
      },
      {
        question: {
          en: "How does payment by bank transfer work?",
          fr: "Comment fonctionne le paiement par virement ?",
          es: "¿Cómo funciona el pago por transferencia?",
        },
        answer: {
          en: "Once your order is placed, your order page shows our bank details and your order reference. Make the transfer with this reference in the description, then tell us on the same page that it is done. Our team checks the payment, and your order is updated at each step.",
          fr: "Une fois votre commande passée, la page de la commande affiche nos coordonnées bancaires et la référence de votre commande. Faites le virement en indiquant cette référence dans le libellé, puis prévenez-nous sur la même page. Notre équipe vérifie le paiement, et votre commande est mise à jour à chaque étape.",
          es: "Cuando haces el pedido, la página del pedido muestra nuestros datos bancarios y la referencia de tu pedido. Haz la transferencia con esa referencia en el concepto y avísanos en la misma página. Nuestro equipo comprueba el pago y tu pedido se actualiza en cada paso.",
        },
      },
      {
        question: {
          en: "Is my payment checked?",
          fr: "Mon paiement est-il vérifié ?",
          es: "¿Se comprueba mi pago?",
        },
        answer: {
          en: "Yes. Every payment is verified by our team before your subscription is activated.",
          fr: "Oui. Chaque paiement est vérifié par notre équipe avant l’activation de votre abonnement.",
          es: "Sí. Nuestro equipo verifica cada pago antes de activar tu suscripción.",
        },
      },
    ],
  },
  {
    slug: "help",
    name: { en: "Help and support", fr: "Aide et assistance", es: "Ayuda y asistencia" },
    entries: [
      {
        question: {
          en: "In which languages can I get help?",
          fr: "Dans quelles langues puis-je obtenir de l’aide ?",
          es: "¿En qué idiomas puedo recibir ayuda?",
        },
        answer: {
          en: "You can write to us in English, French or Spanish.",
          fr: "Vous pouvez nous écrire en français, en anglais ou en espagnol.",
          es: "Puedes escribirnos en español, francés o inglés.",
        },
      },
      {
        question: {
          en: "How do I contact support?",
          fr: "Comment contacter l’assistance ?",
          es: "¿Cómo contacto con asistencia?",
        },
        answer: {
          en: "Use the contact form: you get a request reference straight away, and we reply by email.",
          fr: "Utilisez le formulaire de contact : vous recevez immédiatement une référence de demande, et nous vous répondons par e-mail.",
          es: "Usa el formulario de contacto: recibes al momento una referencia de solicitud y te respondemos por correo electrónico.",
        },
      },
    ],
  },
];

/** Creates or updates the plan, its prices and the starter FAQ. Safe to run repeatedly. */
export async function seedCatalog(db: DbClient) {
  const data = {
    name: CATALOG_PLAN.name,
    features: CATALOG_PLAN.features,
    sortOrder: 1,
    isActive: true,
  };
  const plan = await db.plan.upsert({
    where: { slug: CATALOG_PLAN.slug },
    create: { slug: CATALOG_PLAN.slug, ...data },
    update: data,
  });
  for (const [months, amount] of Object.entries(CATALOG_PLAN.prices)) {
    const durationMonths = Number(months);
    await db.planPrice.upsert({
      where: { planId_durationMonths_currency: { planId: plan.id, durationMonths, currency: CATALOG_CURRENCY } },
      create: { planId: plan.id, durationMonths, amount, currency: CATALOG_CURRENCY },
      update: { amount, isActive: true },
    });
  }

  for (const [categoryIndex, category] of STARTER_FAQ.entries()) {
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
  return plan;
}
