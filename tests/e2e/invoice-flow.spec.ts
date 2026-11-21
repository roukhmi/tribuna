import { expect, test } from "@playwright/test";
import { ADMIN_PATH, authStatePath } from "./helpers";

/**
 * Bank transfer from start to finish, with two people: the customer orders and
 * gets a pro-forma with the bank details, says the transfer is sent; staff find it
 * and confirm it; the customer then has a paid invoice with a sequential number.
 */
test("a bank transfer goes from pro-forma to paid invoice", async ({ browser }) => {
  const customer = await browser.newContext({ storageState: authStatePath("buyer") });
  const page = await customer.newPage();

  // 1. Order
  await page.goto("/checkout?duration=3");
  await page.getByRole("button", { name: "Place my order" }).click();
  await expect(page).toHaveURL(/\/account\/orders\/ORD-[0-9A-Z]{4}-[0-9A-Z]{4}\?placed=1$/);
  const reference = new URL(page.url()).pathname.split("/").pop()!;

  // 2. Pro-forma: seller, customer, amount, bank details and the reference to write
  await page.getByRole("link", { name: "Pro-forma invoice" }).click();
  await expect(page).toHaveURL(new RegExp(`/account/orders/${reference}/invoice$`));
  const sheet = page.getByRole("article", { name: "Pro-forma invoice" });
  await expect(sheet.getByText("Example Seller SARL")).toBeVisible();
  await expect(sheet.getByText("ICE 000000000000000 · IF 00000000 · RC 000000")).toBeVisible();
  await expect(sheet.getByText("Nadia Benali")).toBeVisible();
  await expect(sheet.getByRole("cell", { name: "Subscription, 3 months" })).toBeVisible();
  await expect(sheet.getByText("€19.99").first()).toBeVisible();
  await expect(sheet.getByText("FR7630006000011234567890189")).toBeVisible();
  await expect(sheet.getByText(reference).first()).toBeVisible();
  await expect(sheet.getByText("Paid", { exact: true })).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Print or save as PDF" })).toBeVisible();

  // 3. "I've made the transfer"
  await page.goto(`/account/orders/${reference}`);
  await page.getByRole("button", { name: "I’ve made the transfer" }).click();
  await expect(page.getByText("Thank you! We are checking your transfer.")).toBeVisible();

  // 4. Staff confirm it from the admin screen
  const staff = await browser.newContext({ storageState: authStatePath("admin") });
  const admin = await staff.newPage();
  await admin.goto(`/${ADMIN_PATH}/payments`);
  const row = admin.getByRole("listitem", { name: reference });
  await expect(row.getByText("Customer says it is sent")).toBeVisible();
  await expect(row.getByLabel("Amount received (EUR)")).toHaveValue("19.99");
  await row.getByLabel("Bank statement reference").fill(`VIR ${reference}`);
  await row.getByRole("button", { name: "Confirm payment" }).click();
  await expect(admin.getByRole("status")).toHaveText(`Payment confirmed for ${reference}. The invoice was issued.`);
  await expect(admin.getByRole("listitem", { name: reference })).toHaveCount(0);
  const invoiceRow = admin.getByRole("row").filter({ hasText: reference });
  await expect(invoiceRow).toContainText(/INV-\d{4}-\d{6}/);
  const invoiceNumber = (await invoiceRow.getByRole("cell").first().textContent())!.trim();

  // 5. The customer now sees a paid order and the final invoice with that number
  await page.goto(`/account/orders/${reference}`);
  await expect(page.getByRole("heading", { name: "Payment verified" })).toBeVisible();
  await page.getByRole("link", { name: "Invoice", exact: true }).click();
  const invoice = page.getByRole("article", { name: `Invoice ${invoiceNumber}` });
  await expect(invoice.getByRole("heading", { level: 1 })).toHaveText(`Invoice ${invoiceNumber}`);
  await expect(invoice.getByText("Paid", { exact: true })).toBeVisible();
  await expect(invoice.getByText("Total paid")).toBeVisible();
  await expect(invoice.getByText(/^Paid on /)).toBeVisible();
  await expect(invoice.getByText("FR7630006000011234567890189")).toHaveCount(0);

  await customer.close();
  await staff.close();
});

test("an invoice is visible to its owner only", async ({ browser }) => {
  const owner = await browser.newContext({ storageState: authStatePath("demo") });
  const page = await owner.newPage();
  await page.goto("/account/orders");
  const href = await page.getByRole("link", { name: /ORD-/ }).first().getAttribute("href");
  const reference = href!.split("/").pop()!;
  const own = await page.goto(`/account/orders/${reference}/invoice`);
  expect(own?.status()).toBe(200);

  const other = await browser.newContext({ storageState: authStatePath("customer") });
  const response = await (await other.newPage()).goto(`/account/orders/${reference}/invoice`);
  expect(response?.status()).toBe(404);
  await owner.close();
  await other.close();
});
