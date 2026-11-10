import { randomBytes } from "node:crypto";

/**
 * Content Security Policy, built per request in src/proxy.ts.
 *
 * Scripts: strict. Only scripts carrying this request's nonce (Next.js adds it to
 * its own scripts automatically) and scripts they load ('strict-dynamic') run.
 * Inline event handlers and injected <script> tags are blocked.
 *
 * Styles: 'unsafe-inline' is allowed on purpose. Server-rendered style attributes
 * (used by UI primitives for positioning) cannot carry a nonce, and blocking them
 * breaks layout; style injection is far less dangerous than script injection.
 *
 * Trade-off: nonces require dynamic rendering, so pages are rendered per request
 * (no static prerendering / Cache Components). See docs/ARCHITECTURE.md.
 */
export function createNonce(): string {
  return randomBytes(18).toString("base64");
}

export type CspOptions = {
  nonce: string;
  isDev: boolean;
  /** Only when the site is served over HTTPS (it would break plain-http localhost). */
  upgradeInsecureRequests: boolean;
  /** Extra origins allowed as form targets, e.g. a hosted payment page. */
  formActionOrigins?: readonly string[];
  /** Extra origins the browser may connect to. */
  connectOrigins?: readonly string[];
};

export function buildContentSecurityPolicy(options: CspOptions): string {
  const directives: Array<[string, string[]]> = [
    ["default-src", ["'self'"]],
    [
      "script-src",
      ["'self'", `'nonce-${options.nonce}'`, "'strict-dynamic'", ...(options.isDev ? ["'unsafe-eval'"] : [])],
    ],
    ["style-src", ["'self'", "'unsafe-inline'"]],
    ["img-src", ["'self'", "blob:", "data:"]],
    ["font-src", ["'self'"]],
    ["connect-src", ["'self'", ...(options.isDev ? ["ws:"] : []), ...(options.connectOrigins ?? [])]],
    ["media-src", ["'self'"]],
    ["object-src", ["'none'"]],
    ["base-uri", ["'self'"]],
    ["form-action", ["'self'", ...(options.formActionOrigins ?? [])]],
    ["frame-ancestors", ["'none'"]],
    ["frame-src", ["'none'"]],
    ["worker-src", ["'self'", "blob:"]],
    ["manifest-src", ["'self'"]],
  ];
  const policy = directives.map(([name, values]) => `${name} ${values.join(" ")}`);
  if (options.upgradeInsecureRequests) policy.push("upgrade-insecure-requests");
  return policy.join("; ");
}
