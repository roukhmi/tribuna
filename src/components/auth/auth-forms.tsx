"use client";

import { Eye, EyeOff, LoaderCircle, MailCheck } from "lucide-react";
import { useTranslations } from "next-intl";
import { useActionState, useEffect, useRef, useState, type ComponentProps, type ReactNode } from "react";
import { useFormStatus } from "react-dom";
import {
  forgotPasswordAction,
  resetPasswordAction,
  signInAction,
  signUpAction,
  type AuthFormState,
} from "@/app/[locale]/(auth)/actions";
import { describedBy, FormAlert, FormField } from "@/components/forms/form-field";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import type { AuthErrorKey, AuthField } from "@/features/auth/schemas";
import type { Locale } from "@/i18n/config";
import { Link } from "@/i18n/navigation";

const idle: AuthFormState = { status: "idle" };

function SubmitButton({ label, pendingLabel }: { label: string; pendingLabel: string }) {
  const { pending } = useFormStatus();
  return (
    <Button type="submit" size="lg" className="w-full" aria-disabled={pending || undefined}>
      {pending ? <LoaderCircle aria-hidden="true" className="size-5 animate-spin" /> : null}
      {pending ? pendingLabel : label}
    </Button>
  );
}

function PasswordInput(props: ComponentProps<typeof Input>) {
  const t = useTranslations("Auth.fields");
  const [visible, setVisible] = useState(false);
  return (
    <div className="relative">
      <Input {...props} type={visible ? "text" : "password"} className="pe-12" />
      <button
        type="button"
        onClick={() => setVisible((value) => !value)}
        aria-label={visible ? t("hidePassword") : t("showPassword")}
        aria-controls={props.id}
        className="absolute end-0.5 top-1/2 grid size-10 -translate-y-1/2 place-items-center rounded-lg text-muted-foreground outline-none hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50"
      >
        {visible ? <EyeOff aria-hidden="true" className="size-5" /> : <Eye aria-hidden="true" className="size-5" />}
      </button>
    </div>
  );
}

/** Shared behaviour: error lookup, and focus on the first invalid field (or the alert). */
function useAuthForm(state: AuthFormState) {
  const t = useTranslations("Auth.errors");
  const formRef = useRef<HTMLFormElement>(null);
  useEffect(() => {
    if (state.status !== "invalid" && state.status !== "error") return;
    const target =
      formRef.current?.querySelector<HTMLElement>("[aria-invalid='true']") ??
      formRef.current?.querySelector<HTMLElement>("[role='alert']");
    target?.focus();
  }, [state]);

  const fieldError = (field: AuthField) =>
    state.status === "invalid" && state.fieldErrors[field] ? t(state.fieldErrors[field]) : undefined;
  const alert = state.status === "error" ? t(state.error) : undefined;
  return { formRef, fieldError, alert };
}

function errorProps(id: string, error?: string, hint?: string) {
  return { "aria-invalid": error ? true : undefined, "aria-describedby": describedBy(id, { error, hint }) };
}

function SentPanel({ title, children }: { title: string; children: ReactNode }) {
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => heading.current?.focus(), []);
  return (
    <div role="status" className="space-y-4">
      <MailCheck aria-hidden="true" className="size-10 text-status-success-fg" />
      <h2 ref={heading} tabIndex={-1} className="text-2xl font-bold tracking-tight outline-none">
        {title}
      </h2>
      {children}
    </div>
  );
}

const strong = (chunks: ReactNode) => <strong className="font-semibold text-foreground">{chunks}</strong>;

export function SignInForm({ locale, next, notice }: { locale: Locale; next?: string; notice?: ReactNode }) {
  const t = useTranslations("Auth");
  const [state, action] = useActionState(signInAction, idle);
  const { formRef, fieldError, alert } = useAuthForm(state);
  const [email, setEmail] = useState(
    state.status === "idle" || state.status === "sent" ? "" : (state.values.email ?? ""),
  );
  const emailError = fieldError("email");
  const passwordError = fieldError("password");

  return (
    <form ref={formRef} action={action} noValidate className="space-y-6">
      <input type="hidden" name="locale" value={locale} />
      {next ? <input type="hidden" name="next" value={next} /> : null}
      {notice}
      {alert ? <FormAlert>{alert}</FormAlert> : null}
      <FormField id="sign-in-email" label={t("fields.email")} error={emailError}>
        <Input
          id="sign-in-email"
          name="email"
          type="email"
          autoComplete="email"
          inputMode="email"
          required
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          {...errorProps("sign-in-email", emailError)}
        />
      </FormField>
      <FormField id="sign-in-password" label={t("fields.password")} error={passwordError}>
        <PasswordInput
          id="sign-in-password"
          name="password"
          autoComplete="current-password"
          required
          {...errorProps("sign-in-password", passwordError)}
        />
      </FormField>
      <div className="-mt-2 text-end">
        <Link
          href="/forgot-password"
          className="text-[0.9375rem] font-semibold text-brand-text underline-offset-4 hover:underline"
        >
          {t("signIn.forgot")}
        </Link>
      </div>
      <SubmitButton label={t("signIn.submit")} pendingLabel={t("signIn.submitting")} />
    </form>
  );
}

export function SignUpForm({ locale, defaultEmail = "" }: { locale: Locale; defaultEmail?: string }) {
  const t = useTranslations("Auth");
  const [state, action] = useActionState(signUpAction, idle);
  const { formRef, fieldError, alert } = useAuthForm(state);
  const initial = state.status === "invalid" || state.status === "error" ? state.values : {};
  const [values, setValues] = useState({ name: initial.name ?? "", email: initial.email ?? defaultEmail });

  if (state.status === "sent") {
    return (
      <SentPanel title={t("signUp.checkTitle")}>
        <p className="text-lg leading-relaxed text-muted-foreground">
          {t.rich("signUp.checkText", { email: state.email, mail: strong })}
        </p>
        <p className="text-muted-foreground">{t("signUp.checkHint")}</p>
      </SentPanel>
    );
  }

  const nameError = fieldError("name");
  const emailError = fieldError("email");
  const passwordError = fieldError("password");
  const hint = t("fields.passwordHint");

  return (
    <form ref={formRef} action={action} noValidate className="space-y-6">
      <input type="hidden" name="locale" value={locale} />
      {alert ? <FormAlert>{alert}</FormAlert> : null}
      <FormField id="sign-up-name" label={t("fields.name")} error={nameError}>
        <Input
          id="sign-up-name"
          name="name"
          autoComplete="name"
          required
          value={values.name}
          onChange={(event) => setValues((current) => ({ ...current, name: event.target.value }))}
          {...errorProps("sign-up-name", nameError)}
        />
      </FormField>
      <FormField id="sign-up-email" label={t("fields.email")} error={emailError}>
        <Input
          id="sign-up-email"
          name="email"
          type="email"
          autoComplete="email"
          inputMode="email"
          required
          value={values.email}
          onChange={(event) => setValues((current) => ({ ...current, email: event.target.value }))}
          {...errorProps("sign-up-email", emailError)}
        />
      </FormField>
      <FormField id="sign-up-password" label={t("fields.password")} hint={hint} error={passwordError}>
        <PasswordInput
          id="sign-up-password"
          name="password"
          autoComplete="new-password"
          required
          minLength={10}
          {...errorProps("sign-up-password", passwordError, hint)}
        />
      </FormField>
      <p className="text-[0.9375rem] text-muted-foreground">
        {t.rich("signUp.terms", {
          terms: (chunks) => (
            <Link href="/legal/terms" className="font-semibold text-brand-text underline underline-offset-3">
              {chunks}
            </Link>
          ),
          privacy: (chunks) => (
            <Link href="/legal/privacy" className="font-semibold text-brand-text underline underline-offset-3">
              {chunks}
            </Link>
          ),
        })}
      </p>
      <SubmitButton label={t("signUp.submit")} pendingLabel={t("signUp.submitting")} />
    </form>
  );
}

export function ForgotPasswordForm({ locale }: { locale: Locale }) {
  const t = useTranslations("Auth");
  const [state, action] = useActionState(forgotPasswordAction, idle);
  const { formRef, fieldError, alert } = useAuthForm(state);
  const [email, setEmail] = useState("");

  if (state.status === "sent") {
    return (
      <SentPanel title={t("forgot.sentTitle")}>
        <p className="text-lg leading-relaxed text-muted-foreground">
          {t.rich("forgot.sentText", { email: state.email, mail: strong })}
        </p>
        <Link href="/sign-in" className="inline-flex font-semibold text-brand-text underline-offset-4 hover:underline">
          {t("forgot.back")}
        </Link>
      </SentPanel>
    );
  }

  const emailError = fieldError("email");
  return (
    <form ref={formRef} action={action} noValidate className="space-y-6">
      <input type="hidden" name="locale" value={locale} />
      {alert ? <FormAlert>{alert}</FormAlert> : null}
      <FormField id="forgot-email" label={t("fields.email")} error={emailError}>
        <Input
          id="forgot-email"
          name="email"
          type="email"
          autoComplete="email"
          inputMode="email"
          required
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          {...errorProps("forgot-email", emailError)}
        />
      </FormField>
      <SubmitButton label={t("forgot.submit")} pendingLabel={t("forgot.submitting")} />
    </form>
  );
}

export function ResetPasswordForm({ locale, token }: { locale: Locale; token: string }) {
  const t = useTranslations("Auth");
  const [state, action] = useActionState(resetPasswordAction, idle);
  const { formRef, fieldError, alert } = useAuthForm(state);
  const passwordError = fieldError("password");
  const confirmError = fieldError("confirm");
  const hint = t("fields.passwordHint");
  const linkInvalid = state.status === "error" && state.error === ("invalidLink" satisfies AuthErrorKey);

  return (
    <form ref={formRef} action={action} noValidate className="space-y-6">
      <input type="hidden" name="locale" value={locale} />
      <input type="hidden" name="token" value={token} />
      {alert ? (
        <FormAlert>
          {alert}
          {linkInvalid ? (
            <>
              {" "}
              <Link href="/forgot-password" className="underline underline-offset-3">
                {t("reset.newLink")}
              </Link>
            </>
          ) : null}
        </FormAlert>
      ) : null}
      <FormField id="reset-password" label={t("fields.newPassword")} hint={hint} error={passwordError}>
        <PasswordInput
          id="reset-password"
          name="password"
          autoComplete="new-password"
          required
          minLength={10}
          {...errorProps("reset-password", passwordError, hint)}
        />
      </FormField>
      <FormField id="reset-confirm" label={t("fields.confirmPassword")} error={confirmError}>
        <PasswordInput
          id="reset-confirm"
          name="confirm"
          autoComplete="new-password"
          required
          {...errorProps("reset-confirm", confirmError)}
        />
      </FormField>
      <SubmitButton label={t("reset.submit")} pendingLabel={t("reset.submitting")} />
    </form>
  );
}
