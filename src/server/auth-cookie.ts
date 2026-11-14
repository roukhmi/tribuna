/**
 * Cookie prefix of the session cookies — deliberately neutral (no brand, no hint
 * of roles). In its own module so the proxy can read it without loading the auth
 * server or the database (the proxy runs where the database is out of reach).
 */
export const AUTH_COOKIE_PREFIX = "sp";
