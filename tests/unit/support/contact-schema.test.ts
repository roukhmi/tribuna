import { describe, expect, it } from "vitest";
import { contactFieldErrors, contactRequestSchema } from "@/features/support/contact-schema";

const valid = {
  name: "Amina El Idrissi",
  email: " Amina@Example.MA ",
  phone: "",
  topic: "ORDER",
  orderReference: "",
  message: "Bonjour, je voudrais commander une offre.",
  locale: "fr",
};

const errorsFor = (input: Record<string, unknown>) => {
  const result = contactRequestSchema.safeParse(input);
  return result.success ? {} : contactFieldErrors(result.error);
};

describe("contact form validation", () => {
  it("accepts a valid request and normalizes it", () => {
    const parsed = contactRequestSchema.parse({
      ...valid,
      orderReference: "ord 7kq2 m9xa",
      phone: "+212 6 12 34 56 78",
    });
    expect(parsed.email).toBe("amina@example.ma");
    expect(parsed.orderReference).toBe("ORD-7KQ2-M9XA");
    expect(parsed.phone).toBe("+212 6 12 34 56 78");
  });

  it("treats empty optional fields as absent", () => {
    const parsed = contactRequestSchema.parse(valid);
    expect(parsed.phone).toBeUndefined();
    expect(parsed.orderReference).toBeUndefined();
  });

  it("reports each invalid field by name, so the form can translate the message", () => {
    expect(errorsFor({ ...valid, name: "A" })).toEqual({ name: "name" });
    expect(errorsFor({ ...valid, email: "not-an-email" })).toEqual({ email: "email" });
    expect(errorsFor({ ...valid, phone: "call me" })).toEqual({ phone: "phone" });
    expect(errorsFor({ ...valid, topic: "" })).toEqual({ topic: "topic" });
    expect(errorsFor({ ...valid, orderReference: "12345" })).toEqual({ orderReference: "orderReference" });
    expect(errorsFor({ ...valid, message: "Hi" })).toEqual({ message: "message" });
  });

  it("reports every invalid field at once", () => {
    expect(Object.keys(errorsFor({ ...valid, name: "", email: "x", message: "" })).sort()).toEqual([
      "email",
      "message",
      "name",
    ]);
  });

  it("rejects unsupported languages and over-long messages", () => {
    expect(contactRequestSchema.safeParse({ ...valid, locale: "de" }).success).toBe(false);
    expect(contactRequestSchema.safeParse({ ...valid, message: "x".repeat(4001) }).success).toBe(false);
  });
});
