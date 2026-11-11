-- The catalogue is now real (prices given by the business), so the example-plan
-- flag is no longer needed.
ALTER TABLE "plans" DROP COLUMN "isSample";

-- Idempotent checkout: the same form submitted twice yields one order.
ALTER TABLE "orders" ADD COLUMN "checkoutToken" TEXT;
CREATE UNIQUE INDEX "orders_checkoutToken_key" ON "orders"("checkoutToken");
