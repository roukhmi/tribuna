"use server";

import { headers } from "next/headers";
import { submitContactRequest, type ContactResult } from "@/features/support/contact";
import { db } from "@/server/db";
import { env } from "@/server/env";
import { logger } from "@/server/logger";
import { requestContextFrom } from "@/server/request-context";

export type ContactFormState = ContactResult | { status: "idle" } | { status: "failed" };

/** Server action behind the contact form (progressively enhanced: works without JavaScript). */
export async function sendContactMessage(_previous: ContactFormState, formData: FormData): Promise<ContactFormState> {
  const fields = Object.fromEntries(
    [...formData.entries()].filter((entry): entry is [string, string] => typeof entry[1] === "string"),
  );
  try {
    return await submitContactRequest(db, fields, requestContextFrom(await headers()), {
      staffEmail: env.SUPPORT_EMAIL,
    });
  } catch (error) {
    logger.error("support.contact.failed", { error });
    return { status: "failed" };
  }
}
