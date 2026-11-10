"use client";

import { ChevronDown, CircleCheck, LoaderCircle } from "lucide-react";
import { useTranslations } from "next-intl";
import { useActionState, useEffect, useRef, useState, type ReactNode } from "react";
import { sendContactMessage, type ContactFormState } from "@/app/[locale]/contact/actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { CONTACT_TOPICS, type ContactField, type ContactTopic } from "@/features/support/contact-schema";
import type { Locale } from "@/i18n/config";

type Defaults = { topic?: ContactTopic; message?: string };

type ContactFormProps = {
  locale: Locale;
  defaults?: Defaults;
};

const selectClass =
  "h-11 w-full appearance-none rounded-xl border border-input bg-card px-3.5 text-base outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/40 aria-invalid:border-destructive aria-invalid:ring-3 aria-invalid:ring-destructive/20";

function Field({
  id,
  label,
  optional,
  hint,
  error,
  children,
}: {
  id: string;
  label: string;
  optional?: string;
  hint?: string;
  error?: string;
  children: ReactNode;
}) {
  return (
    <div className="space-y-2">
      <Label htmlFor={id}>
        {label}
        {optional ? <span className="font-normal text-muted-foreground">{optional}</span> : null}
      </Label>
      {children}
      {hint && !error ? (
        <p id={`${id}-hint`} className="text-sm text-muted-foreground">
          {hint}
        </p>
      ) : null}
      {error ? (
        <p id={`${id}-error`} className="text-sm font-medium text-destructive">
          {error}
        </p>
      ) : null}
    </div>
  );
}

function Form({ locale, defaults, onSent }: ContactFormProps & { onSent: (state: ContactFormState) => void }) {
  const t = useTranslations("Contact");
  const [state, action, pending] = useActionState(sendContactMessage, { status: "idle" } as ContactFormState);
  const formRef = useRef<HTMLFormElement>(null);
  const [values, setValues] = useState({
    name: "",
    email: "",
    phone: "",
    topic: defaults?.topic ?? "",
    orderReference: "",
    message: defaults?.message ?? "",
  });

  const errors: Partial<Record<ContactField, string>> = state.status === "invalid" ? state.fieldErrors : {};

  useEffect(() => {
    if (state.status === "sent") onSent(state);
    if (state.status === "invalid") formRef.current?.querySelector<HTMLElement>("[aria-invalid='true']")?.focus();
  }, [state, onSent]);

  const bind = (field: keyof typeof values) => ({
    id: `contact-${field}`,
    name: field,
    value: values[field],
    onChange: (event: { target: { value: string } }) =>
      setValues((current) => ({ ...current, [field]: event.target.value })),
    "aria-invalid": errors[field as ContactField] ? true : undefined,
    "aria-describedby": errors[field as ContactField] ? `contact-${field}-error` : undefined,
  });
  const errorText = (field: ContactField) => (errors[field] ? t(`errors.${field}`) : undefined);

  return (
    <form ref={formRef} action={action} noValidate className="space-y-6">
      <input type="hidden" name="locale" value={locale} />
      {/* Honeypot: invisible to people, filled by bots. */}
      <div aria-hidden="true" className="absolute -start-[9999px] size-px overflow-hidden">
        <label htmlFor="contact-website">Website</label>
        <input id="contact-website" type="text" name="website" tabIndex={-1} autoComplete="off" defaultValue="" />
      </div>

      {state.status === "rate_limited" || state.status === "failed" ? (
        <p
          role="alert"
          className="rounded-xl border border-destructive/40 bg-destructive/5 p-4 font-medium text-destructive"
        >
          {t(state.status === "rate_limited" ? "errors.rateLimited" : "errors.failed")}
        </p>
      ) : null}

      <div className="grid gap-6 sm:grid-cols-2">
        <Field id="contact-name" label={t("form.name")} error={errorText("name")}>
          <Input {...bind("name")} autoComplete="name" required />
        </Field>
        <Field id="contact-email" label={t("form.email")} error={errorText("email")}>
          <Input {...bind("email")} type="email" autoComplete="email" inputMode="email" dir="ltr" required />
        </Field>
        <Field id="contact-phone" label={t("form.phone")} optional={t("form.optional")} error={errorText("phone")}>
          <Input {...bind("phone")} type="tel" autoComplete="tel" inputMode="tel" dir="ltr" />
        </Field>
        <Field id="contact-topic" label={t("form.topic")} error={errorText("topic")}>
          {/* A visible arrow, so the field reads as a list to choose from. */}
          <div className="relative">
            <select {...bind("topic")} className={`${selectClass} pe-11`} required>
              <option value="" disabled>
                {t("form.topicPlaceholder")}
              </option>
              {CONTACT_TOPICS.map((topic) => (
                <option key={topic} value={topic}>
                  {t(`topics.${topic}`)}
                </option>
              ))}
            </select>
            <ChevronDown
              aria-hidden="true"
              className="pointer-events-none absolute end-3.5 top-1/2 size-5 -translate-y-1/2 text-muted-foreground"
            />
          </div>
        </Field>
      </div>

      <Field
        id="contact-orderReference"
        label={t("form.orderReference")}
        optional={t("form.optional")}
        hint={t("form.orderReferenceHint")}
        error={errorText("orderReference")}
      >
        <Input
          {...bind("orderReference")}
          dir="ltr"
          autoCapitalize="characters"
          spellCheck={false}
          aria-describedby={errors.orderReference ? "contact-orderReference-error" : "contact-orderReference-hint"}
        />
      </Field>

      <Field id="contact-message" label={t("form.message")} error={errorText("message")}>
        <Textarea {...bind("message")} rows={6} required />
      </Field>

      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-sm text-muted-foreground">{t("form.privacy")}</p>
        <Button type="submit" size="lg" disabled={pending} className="sm:min-w-48">
          {pending ? <LoaderCircle aria-hidden="true" className="animate-spin" /> : null}
          {pending ? t("form.submitting") : t("form.submit")}
        </Button>
      </div>
    </form>
  );
}

/** Contact form with a success panel; "send another" starts a fresh form. */
export function ContactForm(props: ContactFormProps) {
  const t = useTranslations("Contact");
  const [sent, setSent] = useState<Extract<ContactFormState, { status: "sent" }> | null>(null);
  const [formKey, setFormKey] = useState(0);
  const headingRef = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    if (sent) headingRef.current?.focus();
  }, [sent]);

  if (sent) {
    return (
      <div role="status" className="rounded-3xl border bg-card p-8 text-center sm:p-10">
        <CircleCheck aria-hidden="true" className="mx-auto size-12 text-status-success-fg" />
        <h2 ref={headingRef} tabIndex={-1} className="mt-4 text-2xl font-semibold outline-none">
          {t("success.title")}
        </h2>
        <p className="mt-3 text-lg text-muted-foreground">
          {t.rich("success.text", {
            reference: sent.reference,
            email: sent.email,
            ref: (chunks) => (
              <strong dir="ltr" className="font-semibold text-foreground">
                {chunks}
              </strong>
            ),
            mail: (chunks) => (
              <span dir="ltr" className="font-medium text-foreground">
                {chunks}
              </span>
            ),
          })}
        </p>
        <Button
          variant="outline"
          size="lg"
          className="mt-8"
          onClick={() => {
            setSent(null);
            setFormKey((key) => key + 1);
          }}
        >
          {t("success.another")}
        </Button>
      </div>
    );
  }

  return (
    <div className="relative">
      <Form
        key={formKey}
        {...props}
        onSent={(state) => {
          if (state.status === "sent") setSent(state);
        }}
      />
    </div>
  );
}
