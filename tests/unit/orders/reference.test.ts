import { describe, expect, it } from "vitest";
import { generateReference, normalizeReference, REFERENCE_PATTERN } from "@/features/orders/reference";

describe("order and ticket references", () => {
  it("uses the PREFIX-XXXX-XXXX format with an unambiguous alphabet", () => {
    for (let i = 0; i < 500; i += 1) {
      const reference = generateReference("ORD");
      expect(reference).toMatch(REFERENCE_PATTERN);
      expect(reference.slice(4)).not.toMatch(/[ILOU]/);
    }
    expect(generateReference("TKT")).toMatch(/^TKT-/);
  });

  it("is random, not sequential", () => {
    const references = new Set(Array.from({ length: 5000 }, () => generateReference("ORD")));
    expect(references.size).toBe(5000);
  });

  it("normalizes what customers type", () => {
    expect(normalizeReference("ord 7kq2 m9xa")).toBe("ORD-7KQ2-M9XA");
    expect(normalizeReference(" ORD-7KQ2-M9XA ")).toBe("ORD-7KQ2-M9XA");
    expect(normalizeReference("ord7kq2m9xa")).toBe("ORD-7KQ2-M9XA");
    expect(normalizeReference("nonsense")).toBe("NONSENSE");
  });
});
