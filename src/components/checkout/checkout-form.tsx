"use client";

import { Check, CreditCard, Landmark, LoaderCircle } from "lucide-react";
import { useTranslations } from "next-intl";
import { useActionState, useEffect, useRef, useState } from "react";
import { useFormStatus } from "react-dom";
import { placeOrderAction, type CheckoutFormState } from "@/app/[locale]/checkout/actions";
import { FormAlert } from "@/components/forms/form-field";
import { Button } from "@/components/ui/button";
import type { Locale } from "@/i18n/config";
import { Link } from "@/i18n/navigation";
import { cn } from "@/lib/utils";

export type CheckoutOption = {
  months: number;
  durationLabel: string;
  price: string;
  monthly: string;
  saving: string | null;
};

type CheckoutFormProps = {
  locale: Locale;
  planName: string;
  options: readonly CheckoutOption[];
  initialMonths: number;
  /** One-time token: the same form submitted twice creates one order. */
  checkoutToken: string;
  bankTransferEnabled: boolean;
  customer: { name: string; email: string };
};

function SubmitButton({ disabled }: { disabled: boolean }) {
  const t = useTranslations("Checkout");
  const { pending } = useFormStatus();
  return (
    <Button type="submit" size="xl" className="w-full" disabled={disabled} aria-disabled={pending || undefined}>
      {pending ? <LoaderCircle aria-hidden="true" className="size-5 animate-spin" /> : null}
      {pending ? t("submitting") : t("submit")}
    </Button>
  );
}

const radioCard =
  "relative flex cursor-pointer items-start gap-4 rounded-2xl border bg-card p-4 transition-[border-color,box-shadow] duration-200 has-checked:border-primary has-checked:ring-1 has-checked:ring-primary has-focus-visible:ring-3 has-focus-visible:ring-ring/50";

/**
 * Checkout: duration, payment method and confirmation in one form that works
 * without JavaScript. The summary follows the chosen duration; the amount
 * charged is always recomputed on the server.
 */
export function CheckoutForm({
  locale,
  planName,
  options,
  initialMonths,
  checkoutToken,
  bankTransferEnabled,
  customer,
}: CheckoutFormProps) {
  const t = useTranslations("Checkout");
  const tErrors = useTranslations("Checkout.errors");
  const [state, action] = useActionState<CheckoutFormState, FormData>(placeOrderAction, { status: "idle" });
  const [months, setMonths] = useState(initialMonths);
  const alertRef = useRef<HTMLDivElement>(null);
  const selected = options.find((option) => option.months === months) ?? options[0]!;

  useEffect(() => {
    if (state.status === "error") alertRef.current?.querySelector<HTMLElement>("[role='alert']")?.focus();
  }, [state]);

  return (
    <form action={action} className="grid gap-8 lg:grid-cols-[1.5fr_1fr] lg:items-start lg:gap-10">
      <input type="hidden" name="locale" value={locale} />
      <input type="hidden" name="checkoutToken" value={checkoutToken} />

      <div className="space-y-8">
        <fieldset>
          <legend className="text-xl font-semibold">{t("durationTitle")}</legend>
          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            {options.map((option) => (
              <label key={option.months} className={radioCard}>
                <input
                  type="radio"
                  name="duration"
                  value={option.months}
                  checked={option.months === months}
                  onChange={() => setMonths(option.months)}
                  className="mt-1 size-5 shrink-0 accent-(--primary)"
                />
                <span className="min-w-0 flex-1">
                  <span className="flex flex-wrap items-baseline justify-between gap-x-3">
                    <span className="font-semibold">{option.durationLabel}</span>
                    <span className="text-lg font-bold tabular-nums">{option.price}</span>
                  </span>
                  <span className="mt-1 block text-sm text-muted-foreground">{option.monthly}</span>
                  {option.saving ? (
                    <span className="mt-1 block text-sm font-semibold text-status-success-fg">{option.saving}</span>
                  ) : null}
                </span>
              </label>
            ))}
          </div>
        </fieldset>

        <fieldset>
          <legend className="text-xl font-semibold">{t("paymentTitle")}</legend>
          <div className="mt-4 grid gap-3">
            <label className={cn(radioCard, !bankTransferEnabled && "cursor-not-allowed opacity-60")}>
              <input
                type="radio"
                name="paymentMethod"
                value="bank_transfer"
                defaultChecked={bankTransferEnabled}
                disabled={!bankTransferEnabled}
                className="mt-1 size-5 shrink-0 accent-(--primary)"
              />
              <Landmark aria-hidden="true" className="mt-0.5 size-5 shrink-0 text-brand-text" />
              <span>
                <span className="block font-semibold">{t("bankTransfer")}</span>
                <span className="mt-1 block text-sm text-muted-foreground">{t("bankTransferText")}</span>
              </span>
            </label>
            {/* Planned integration (CMI): shown, clearly not selectable yet. */}
            <div className="flex items-start gap-4 rounded-2xl border border-dashed bg-muted/40 p-4 text-muted-foreground">
              <input
                type="radio"
                name="paymentMethod"
                value="cmi"
                disabled
                aria-label={`${t("card")} (${t("cardText")})`}
                className="mt-1 size-5 shrink-0"
              />
              <CreditCard aria-hidden="true" className="mt-0.5 size-5 shrink-0" />
              <span>
                <span className="block font-semibold">{t("card")}</span>
                <span className="mt-1 block text-sm">{t("cardText")}</span>
              </span>
            </div>
          </div>
        </fieldset>

        <section aria-labelledby="checkout-account-title">
          <h2 id="checkout-account-title" className="text-xl font-semibold">
            {t("accountTitle")}
          </h2>
          <p className="mt-3 font-medium">{customer.name}</p>
          <p className="text-muted-foreground">{customer.email}</p>
        </section>
      </div>

      <aside
        aria-labelledby="checkout-summary-title"
        className="rounded-3xl border bg-card shade p-6 [--shade-at:100%_0%] [--shade-strength:var(--shade-strength-strong)] sm:p-7 lg:sticky lg:top-24"
      >
        <h2 id="checkout-summary-title" className="text-xl font-semibold">
          {t("summaryTitle")}
        </h2>
        <dl className="mt-5 space-y-3">
          <div className="flex justify-between gap-4">
            <dt className="text-muted-foreground">{planName}</dt>
            <dd className="font-medium">{selected.durationLabel}</dd>
          </div>
          <div className="flex items-baseline justify-between gap-4 border-t pt-4">
            <dt className="font-semibold">{t("total")}</dt>
            <dd className="text-3xl font-bold tracking-tight tabular-nums" aria-live="polite">
              {selected.price}
            </dd>
          </div>
        </dl>
        <p className="mt-2 flex items-start gap-2 text-sm text-muted-foreground">
          <Check aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-brand-text" />
          {t("oneTime")}
        </p>

        <div ref={alertRef} className="mt-6 space-y-4">
          {state.status === "error" ? <FormAlert>{tErrors(state.error)}</FormAlert> : null}
          <SubmitButton disabled={!bankTransferEnabled} />
        </div>
        <p className="mt-4 text-sm text-muted-foreground">
          {t.rich("terms", {
            terms: (chunks) => (
              <Link href="/legal/terms" className="font-semibold text-brand-text underline underline-offset-3">
                {chunks}
              </Link>
            ),
            refunds: (chunks) => (
              <Link href="/legal/refunds" className="font-semibold text-brand-text underline underline-offset-3">
                {chunks}
              </Link>
            ),
          })}
        </p>
        <p className="mt-3 text-sm text-muted-foreground">{t("verifiedNote")}</p>
      </aside>
    </form>
  );
}
