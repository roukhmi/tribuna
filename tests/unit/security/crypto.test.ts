import { randomBytes } from "node:crypto";
import { describe, expect, it } from "vitest";
import { decryptSecret, DecryptionError, encryptSecret } from "@/server/crypto";

const key = randomBytes(32).toString("base64");
const otherKey = randomBytes(32).toString("base64");

describe("secret encryption (AES-256-GCM)", () => {
  it("round-trips UTF-8 secrets", () => {
    const secret = "user: amina · pass: s3cr3t · العربية";
    expect(decryptSecret(encryptSecret(secret, key, "sub_1"), key, "sub_1")).toBe(secret);
  });

  it("uses a fresh IV for every value", () => {
    expect(encryptSecret("same", key, "ctx")).not.toBe(encryptSecret("same", key, "ctx"));
  });

  it("detects tampering", () => {
    const envelope = encryptSecret("secret", key, "sub_1");
    const parts = envelope.split(".");
    const data = Buffer.from(parts[3]!, "base64url");
    data[0] = data[0]! ^ 0xff;
    const tampered = [parts[0], parts[1], parts[2], data.toString("base64url")].join(".");
    expect(() => decryptSecret(tampered, key, "sub_1")).toThrow(DecryptionError);
  });

  it("refuses a value copied to another row (bound context)", () => {
    const envelope = encryptSecret("secret", key, "sub_1");
    expect(() => decryptSecret(envelope, key, "sub_2")).toThrow(DecryptionError);
  });

  it("refuses the wrong key and malformed envelopes", () => {
    expect(() => decryptSecret(encryptSecret("secret", key, "c"), otherKey, "c")).toThrow(DecryptionError);
    expect(() => decryptSecret("v1.garbage", key, "c")).toThrow(DecryptionError);
    expect(() => decryptSecret("v2.a.b.c", key, "c")).toThrow(DecryptionError);
  });

  it("rejects keys that are not 32 bytes", () => {
    expect(() => encryptSecret("x", randomBytes(16).toString("base64"), "c")).toThrow(/32 bytes/);
  });
});
