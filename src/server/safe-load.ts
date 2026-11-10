import { logger } from "./logger";

export type Loaded<T> = { ok: true; data: T } | { ok: false };

/**
 * Loads data for a page section without taking the whole page down when the
 * database is unavailable: the failure is logged and the section shows a
 * "temporarily unavailable" state instead.
 */
export async function loadSafely<T>(label: string, load: () => Promise<T>): Promise<Loaded<T>> {
  try {
    return { ok: true, data: await load() };
  } catch (error) {
    logger.error(`data.${label}.unavailable`, { error });
    return { ok: false };
  }
}
