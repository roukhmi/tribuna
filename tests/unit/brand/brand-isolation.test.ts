import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { brand } from "@/config/brand";

const ROOT = path.resolve(import.meta.dirname, "../../..");
const SCANNED_DIRS = ["src", "messages", "public"];
const ALLOWED_FILE = path.join("src", "config", "brand.ts");
const SKIPPED_DIRS = new Set([path.join("src", "generated")]);
const TEXT_FILE = /\.(tsx?|json|css|svg|md|txt)$/;

function* walk(dir: string): Generator<string> {
  for (const entry of readdirSync(path.join(ROOT, dir), { withFileTypes: true })) {
    const relative = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      if (!SKIPPED_DIRS.has(relative)) yield* walk(relative);
    } else if (TEXT_FILE.test(entry.name)) {
      yield relative;
    }
  }
}

describe("brand isolation", () => {
  it("writes the product name only in src/config/brand.ts, so a rebrand is a one-file change", () => {
    // Whole words only: a name can also be part of ordinary words (e.g. a name inside "tribunal").
    const needle = new RegExp(String.raw`\b${brand.name}\b`, "i");
    expect(needle.test(`Welcome to ${brand.name.toUpperCase()}.`)).toBe(true);
    expect(needle.test(`${brand.name}x`)).toBe(false);
    const offenders = SCANNED_DIRS.flatMap((dir) => [...walk(dir)]).filter(
      (file) => file !== ALLOWED_FILE && needle.test(readFileSync(path.join(ROOT, file), "utf8")),
    );
    expect(offenders).toEqual([]);
  });
});
