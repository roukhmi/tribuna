import "server-only";
import { parseServerEnv } from "./env-schema";

/**
 * Validated server environment. Importing this module fails fast with a clear
 * message when a variable is missing or malformed. Never import it from client code.
 */
export const env = parseServerEnv(process.env);
