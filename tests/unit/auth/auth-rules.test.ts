import { describe, expect, it } from "vitest";
import {
  authFieldErrors,
  resetPasswordSchema,
  safeNextPath,
  signInSchema,
  signUpSchema,
} from "@/features/auth/schemas";
import { signInRedirectFor } from "@/server/protected-paths";

describe("where sign-in leads", () => {
  it("returns to the customer area or checkout", () => {
    expect(safeNextPath("/account/orders/ORD-7KQ2-M9XA")).toBe("/account/orders/ORD-7KQ2-M9XA");
    expect(safeNextPath("/checkout?duration=12")).toBe("/checkout?duration=12");
    expect(safeNextPath("/account")).toBe("/account");
  });

  it.each([
    ["another site", "https://evil.example/account"],
    ["a protocol-relative URL", "//evil.example/account"],
    ["a backslash trick", "/account\\..\\evil"],
    ["a public page", "/plans"],
    ["a look-alike path", "/accounts-export"],
    ["a non-string", 42],
  ])("ignores %s", (_label, value) => {
    expect(safeNextPath(value)).toBe("/account");
  });
});

describe("protected pages", () => {
  it("sends signed-out visitors to sign-in in their language, with the way back", () => {
    expect(signInRedirectFor("/account/orders", "")).toBe("/sign-in?next=%2Faccount%2Forders");
    expect(signInRedirectFor("/fr/checkout", "?duration=12")).toBe("/fr/sign-in?next=%2Fcheckout%3Fduration%3D12");
    expect(signInRedirectFor("/es/account", "")).toBe("/es/sign-in?next=%2Faccount");
  });

  it("opens checkout without sign-in while no payment method is set up", () => {
    expect(signInRedirectFor("/fr/checkout", "?duration=12", { checkoutOpen: false })).toBeNull();
    expect(signInRedirectFor("/account", "", { checkoutOpen: false })).toBe("/sign-in?next=%2Faccount");
  });

  it("leaves public pages alone", () => {
    for (const path of ["/", "/plans", "/fr/faq", "/es", "/accounting", "/sign-in"]) {
      expect(signInRedirectFor(path, "")).toBeNull();
    }
  });
});

describe("form validation", () => {
  it("normalizes the email address", () => {
    expect(signInSchema.parse({ email: "  Fatima@Example.COM ", password: "x" }).email).toBe("fatima@example.com");
  });

  it("explains each invalid field with its own message", () => {
    const signUp = signUpSchema.safeParse({ name: "A", email: "nope", password: "short" });
    expect(signUp.success).toBe(false);
    if (!signUp.success) {
      expect(authFieldErrors(signUp.error)).toEqual({ name: "name", email: "email", password: "passwordLength" });
    }
    const signIn = signInSchema.safeParse({ email: "a@b.co", password: "" });
    expect(signIn.success).toBe(false);
    if (!signIn.success) expect(authFieldErrors(signIn.error)).toEqual({ password: "password" });
  });

  it("requires the two new passwords to match", () => {
    const reset = resetPasswordSchema.safeParse({
      token: "t",
      password: "Correct-Horse-9",
      confirm: "Correct-Horse-8",
    });
    expect(reset.success).toBe(false);
    if (!reset.success) expect(authFieldErrors(reset.error)).toEqual({ confirm: "passwordMismatch" });
  });
});
