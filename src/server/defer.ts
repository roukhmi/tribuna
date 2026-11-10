import { after } from "next/server";
import { logger } from "./logger";

/**
 * Runs a task after the response is sent (emails, notifications), so slow work
 * neither delays the user nor leaks timing information (e.g. whether an email
 * address exists). Falls back to fire-and-forget outside a request scope.
 */
export function runAfterResponse(name: string, task: () => Promise<unknown>): void {
  const safeTask = async () => {
    try {
      await task();
    } catch (error) {
      logger.error(`${name} failed`, { error });
    }
  };
  try {
    after(safeTask);
  } catch {
    void safeTask();
  }
}
