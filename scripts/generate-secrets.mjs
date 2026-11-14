/**
 * npm run deploy:secrets
 *
 * Prints fresh random values for the secret environment variables of a new
 * environment (production). Copy them into Netlify → Site configuration →
 * Environment variables. Run it once per environment; never reuse local values.
 */
import { randomBytes, randomInt } from "node:crypto";

// Secret admin address: four groups of letters and digits, e.g. k7q2-mx94-vd3a-p8r1
// (no guessable words, which the app refuses).
const alphabet = "abcdefghjkmnpqrstuvwxyz23456789";
const group = () => Array.from({ length: 4 }, () => alphabet[randomInt(alphabet.length)]).join("");

console.log(`BETTER_AUTH_SECRET=${randomBytes(32).toString("base64url")}
ENCRYPTION_KEY=${randomBytes(32).toString("base64")}
CRON_SECRET=${randomBytes(32).toString("base64url")}
ADMIN_PATH=${[group(), group(), group(), group()].join("-")}`);
