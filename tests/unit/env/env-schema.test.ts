import { describe, expect, it } from "vitest";
import { emailDeliveryEnabled, EnvValidationError, parseServerEnv } from "@/server/env-schema";

const valid = {
  APP_URL: "https://shop.example.ma/",
  DATABASE_URL: "postgresql://user:pass@localhost:5432/db",
  BETTER_AUTH_SECRET: "x".repeat(32),
  ADMIN_PATH: "k7q2-mx94-vd3a-p8r1",
  ENCRYPTION_KEY: Buffer.alloc(32, 7).toString("base64"),
  SMTP_HOST: "smtp.example.ma",
  SMTP_PORT: "587",
};

describe("environment validation", () => {
  it("parses a valid environment and applies defaults", () => {
    const env = parseServerEnv(valid);
    expect(env.APP_URL).toBe("https://shop.example.ma");
    expect(env.SMTP_PORT).toBe(587);
    expect(env.SMTP_SECURE).toBe(false);
    expect(env.DEFAULT_CURRENCY).toBe("EUR");
    expect(env.PAYMENT_PROVIDERS).toEqual([]);
  });

  it("splits the payment provider list", () => {
    expect(parseServerEnv({ ...valid, PAYMENT_PROVIDERS: "bank_transfer, cmi" }).PAYMENT_PROVIDERS).toEqual([
      "bank_transfer",
      "cmi",
    ]);
  });

  it.each([
    ["too short", "k7q2-mx94"],
    ["uppercase", "K7Q2-MX94-VD3A-P8R1"],
    ["a locale", "fr"],
    ["guessable 'admin'", "my-admin-area-2026"],
    ["guessable 'panel'", "control-panel-xyz9"],
    ["guessable 'dashboard'", "dashboard-k7q2-mx94"],
    ["starting with 'api'", "apix-7k2m-9qx4-vd3a"],
    ["a double dash", "k7q2--mx94-vd3a-p8r1"],
    ["a slash", "k7q2/mx94-vd3a-p8r1"],
  ])("rejects an ADMIN_PATH that is %s", (_label, adminPath) => {
    expect(() => parseServerEnv({ ...valid, ADMIN_PATH: adminPath })).toThrow(EnvValidationError);
  });

  it("rejects an encryption key that is not 32 bytes", () => {
    expect(() => parseServerEnv({ ...valid, ENCRYPTION_KEY: Buffer.alloc(16).toString("base64") })).toThrow(
      /ENCRYPTION_KEY/,
    );
  });

  it("treats empty values as missing", () => {
    expect(parseServerEnv({ ...valid, OPENAI_API_KEY: "" }).OPENAI_API_KEY).toBeUndefined();
    expect(() => parseServerEnv({ ...valid, ADMIN_PATH: "" })).toThrow(/ADMIN_PATH/);
  });

  it("runs without an email service: no SMTP settings needed", () => {
    const env = parseServerEnv({ ...valid, SMTP_HOST: "", SMTP_PORT: "" });
    expect(env.SMTP_HOST).toBeUndefined();
    expect(emailDeliveryEnabled(env)).toBe(false);
    expect(emailDeliveryEnabled(parseServerEnv(valid))).toBe(true);
  });

  it("takes the Search Console code alone or inside the whole tag, and never blocks start-up", () => {
    const code = "AbCdEf123_-xyzAbCdEf123_-xyzAbCdEf123_-x";
    const read = (value: string) =>
      parseServerEnv({ ...valid, GOOGLE_SITE_VERIFICATION: value }).GOOGLE_SITE_VERIFICATION;
    expect(read(code)).toBe(code);
    expect(read(`<meta name="google-site-verification" content="${code}" />`)).toBe(code);
    expect(read("not a code")).toBeUndefined();
    expect(parseServerEnv(valid).GOOGLE_SITE_VERIFICATION).toBeUndefined();
  });

  it("requires SMTP_PORT when SMTP_HOST is set", () => {
    expect(() => parseServerEnv({ ...valid, SMTP_PORT: "" })).toThrow(/SMTP_PORT/);
  });

  it("requires SMTP_PASSWORD when SMTP_USER is set", () => {
    expect(() => parseServerEnv({ ...valid, SMTP_USER: "mailer" })).toThrow(/SMTP_PASSWORD/);
  });

  it("reports every problem at once", () => {
    try {
      parseServerEnv({});
      expect.unreachable();
    } catch (error) {
      expect(error).toBeInstanceOf(EnvValidationError);
      expect((error as EnvValidationError).issues.length).toBeGreaterThanOrEqual(5);
    }
  });
});
