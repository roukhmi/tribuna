/**
 * Structured data for search engines. Carries the request's CSP nonce (every
 * <script> on the page must) and escapes "<" so the JSON can never close the tag.
 */
export function JsonLd({ data, nonce }: { data: Record<string, unknown>; nonce?: string }) {
  return (
    <script
      type="application/ld+json"
      nonce={nonce}
      dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replace(/</g, "\\u003c") }}
    />
  );
}
