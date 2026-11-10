/**
 * Minimal structured logger: JSON lines in production (for the hosting provider's
 * log drain), readable lines in development. Sensitive keys are redacted.
 * Swap the sink for Sentry/OpenTelemetry later without touching call sites.
 */
type Level = "debug" | "info" | "warn" | "error";
type Fields = Record<string, unknown>;

const SENSITIVE_KEY =
  /(password|passwd|secret|token|authorization|cookie|api[-_]?key|store[-_]?key|card[-_]?number|^pan$|^cvv$|^cvc$|^hash$)/i;

function serialize(value: unknown, depth = 0): unknown {
  if (value instanceof Error) {
    return {
      name: value.name,
      message: value.message,
      ...(process.env.NODE_ENV !== "production" ? { stack: value.stack } : {}),
    };
  }
  if (depth < 3 && value && typeof value === "object" && !Array.isArray(value)) {
    return Object.fromEntries(
      Object.entries(value).map(([key, inner]) => [
        key,
        SENSITIVE_KEY.test(key) ? "[redacted]" : serialize(inner, depth + 1),
      ]),
    );
  }
  return value;
}

function write(level: Level, message: string, fields?: Fields) {
  const data = fields ? (serialize(fields) as Fields) : undefined;
  const line =
    process.env.NODE_ENV === "production"
      ? JSON.stringify({ level, time: new Date().toISOString(), msg: message, ...data })
      : `[${level}] ${message}${data ? ` ${JSON.stringify(data)}` : ""}`;
  const sink = level === "error" ? console.error : level === "warn" ? console.warn : console.log;
  sink(line);
}

export const logger = {
  debug: (message: string, fields?: Fields) => {
    if (process.env.NODE_ENV !== "production") write("debug", message, fields);
  },
  info: (message: string, fields?: Fields) => write("info", message, fields),
  warn: (message: string, fields?: Fields) => write("warn", message, fields),
  error: (message: string, fields?: Fields) => write("error", message, fields),
};

export { serialize as serializeLogFields };
