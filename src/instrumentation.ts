/**
 * Runs once when the server starts. Validates the environment and the enabled
 * payment providers so a misconfigured deployment fails immediately with a clear
 * message, instead of on the first customer request.
 */
export async function register() {
  if (process.env.NEXT_RUNTIME === "nodejs") {
    await import("./server/env");
    const { getPaymentRegistry } = await import("./features/payments/server");
    getPaymentRegistry();
  }
}
