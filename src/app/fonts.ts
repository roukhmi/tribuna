import { Figtree, Readex_Pro } from "next/font/google";

/**
 * Self-hosted at build time by next/font (no request to Google at runtime, so the
 * CSP keeps font-src 'self'). Figtree covers Latin (EN/FR), Readex Pro covers
 * Arabic; Readex Pro is not preloaded because only Arabic pages need it.
 */
const figtree = Figtree({
  subsets: ["latin", "latin-ext"],
  variable: "--font-figtree",
  display: "swap",
});

const readexPro = Readex_Pro({
  subsets: ["arabic"],
  variable: "--font-readex",
  display: "swap",
  preload: false,
});

export const fontVariables = `${figtree.variable} ${readexPro.variable}`;
