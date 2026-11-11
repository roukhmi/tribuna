import type { Metadata } from "next";

/** Personal and transactional pages (sign-in, account, checkout) stay out of search engines. */
export const NO_INDEX: Metadata["robots"] = { index: false, follow: false };
