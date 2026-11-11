"use client";

import { LoaderCircle } from "lucide-react";
import { useTranslations } from "next-intl";
import { useActionState, useEffect, useRef } from "react";
import { useFormStatus } from "react-dom";
import { cancelOrderAction, declareTransferAction, type OrderActionState } from "@/app/[locale]/account/actions";
import { describedBy, FormAlert, FormField } from "@/components/forms/form-field";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import type { Locale } from "@/i18n/config";

const idle: OrderActionState = { status: "idle" };

function Submit({ label, pendingLabel, variant }: { label: string; pendingLabel: string; variant?: "destructive" }) {
  const { pending } = useFormStatus();
  return (
    <Button type="submit" size="lg" variant={variant} className="w-full sm:w-auto" aria-disabled={pending || undefined}>
      {pending ? <LoaderCircle aria-hidden="true" className="size-5 animate-spin" /> : null}
      {pending ? pendingLabel : label}
    </Button>
  );
}

function useErrorFocus(state: OrderActionState) {
  const ref = useRef<HTMLFormElement>(null);
  useEffect(() => {
    if (state.status !== "error") return;
    const target =
      ref.current?.querySelector<HTMLElement>("[aria-invalid='true']") ??
      ref.current?.querySelector<HTMLElement>("[role='alert']");
    target?.focus();
  }, [state]);
  return ref;
}

/** "I've made the transfer", with the optional name of the payer. */
export function DeclareTransferForm({ locale, reference }: { locale: Locale; reference: string }) {
  const t = useTranslations("Account.order");
  const [state, action] = useActionState(declareTransferAction, idle);
  const formRef = useErrorFocus(state);
  const fieldError = state.status === "error" && state.error === "payerName" ? t("errors.payerName") : undefined;
  const alert = state.status === "error" && state.error !== "payerName" ? t(`errors.${state.error}`) : undefined;
  const hint = t("declare.payerNameHint");

  return (
    <form ref={formRef} action={action} noValidate className="space-y-5">
      <input type="hidden" name="locale" value={locale} />
      <input type="hidden" name="reference" value={reference} />
      {alert ? <FormAlert>{alert}</FormAlert> : null}
      <FormField id="declare-payer" label={t("declare.payerName")} hint={hint} error={fieldError}>
        <Input
          id="declare-payer"
          name="payerName"
          autoComplete="name"
          maxLength={100}
          aria-invalid={fieldError ? true : undefined}
          aria-describedby={describedBy("declare-payer", { error: fieldError, hint })}
        />
      </FormField>
      <Submit label={t("declare.submit")} pendingLabel={t("declare.submitting")} />
    </form>
  );
}

/** Cancel an unpaid order, behind a disclosure so it is never clicked by accident. */
export function CancelOrderForm({ locale, reference }: { locale: Locale; reference: string }) {
  const t = useTranslations("Account.order");
  const [state, action] = useActionState(cancelOrderAction, idle);
  const formRef = useErrorFocus(state);

  return (
    <details className="group rounded-2xl border bg-card" open={state.status === "error" || undefined}>
      <summary className="flex min-h-12 cursor-pointer items-center rounded-2xl px-5 font-semibold text-muted-foreground outline-none hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50">
        {t("cancel.summary")}
      </summary>
      <form ref={formRef} action={action} className="space-y-4 px-5 pb-5">
        <input type="hidden" name="locale" value={locale} />
        <input type="hidden" name="reference" value={reference} />
        {state.status === "error" ? (
          <FormAlert>{t(`errors.${state.error === "payerName" ? "failed" : state.error}`)}</FormAlert>
        ) : null}
        <p className="text-muted-foreground">{t("cancel.text")}</p>
        <Submit label={t("cancel.submit")} pendingLabel={t("cancel.submitting")} variant="destructive" />
      </form>
    </details>
  );
}
