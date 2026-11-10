import { brand } from "@/config/brand";
import type { Locale } from "./config";

export const BRAND_PLACEHOLDER = "{brand}";

type MessageTree = { [key: string]: string | MessageTree };

/**
 * Replaces the `{brand}` placeholder in every message with the configured brand
 * name, so translations never contain the product name and a rebrand needs no
 * translation edits.
 */
export function injectBrand<T extends MessageTree>(messages: T, brandName: string = brand.name): T {
  const visit = (node: MessageTree): MessageTree =>
    Object.fromEntries(
      Object.entries(node).map(([key, value]) => [
        key,
        typeof value === "string" ? value.replaceAll(BRAND_PLACEHOLDER, brandName) : visit(value),
      ]),
    );
  return visit(messages) as T;
}

export async function loadMessages(locale: Locale) {
  const messages = (await import(`../../messages/${locale}.json`)).default as MessageTree;
  return injectBrand(messages);
}
