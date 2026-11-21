import { expect, test, type APIRequestContext, type Page } from "@playwright/test";
import { authStatePath } from "./helpers";
import { E2E_USERS } from "./users";

const MAILPIT = "http://localhost:8025/api/v1";

/**
 * The latest email sent to an address (Mailpit catches every email in tests),
 * optionally the latest one whose subject contains `subject`.
 */
async function latestEmail(request: APIRequestContext, to: string, subject?: string) {
  let found: { Subject: string; Text: string } | undefined;
  await expect
    .poll(
      async () => {
        const search = await request.get(`${MAILPIT}/search?query=${encodeURIComponent(`to:${to}`)}`);
        const { messages } = (await search.json()) as { messages?: Array<{ ID: string; Subject: string }> };
        const match = messages?.find((message) => !subject || message.Subject.includes(subject));
        if (!match) return false;
        found = (await (await request.get(`${MAILPIT}/message/${match.ID}`)).json()) as typeof found;
        return true;
      },
      // Delivery time depends on the mail server (the local Mailpit can take a few seconds to accept a connection).
      { timeout: 30_000 },
    )
    .toBe(true);
  return found!;
}

test.describe("signing up and in", () => {
  test("a new customer confirms their email and lands in their account", async ({ page, request }) => {
    const email = `new-${Date.now()}@example.test`;
    await page.goto("/fr/sign-up");
    await page.getByLabel("Nom complet").fill("Lucía Gómez");
    await page.getByLabel("Adresse e-mail").fill(email);
    await page.getByLabel("Mot de passe", { exact: true }).fill("Correct-Horse-Battery-9");
    await page.getByRole("button", { name: "Créer mon compte" }).click();
    await expect(page.getByRole("heading", { name: "Vérifiez votre boîte mail" })).toBeFocused();

    // The confirmation email is in the language the customer signed up in.
    const message = await latestEmail(request, email);
    expect(message.Subject).toBe("Confirmez votre adresse e-mail");
    const link = message.Text.match(/http:\/\/localhost:3100\/api\/auth\/verify-email\S+/)?.[0];
    expect(link).toBeTruthy();

    await page.goto(link!);
    await expect(page).toHaveURL(/\/fr\/account\?welcome=1$/);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Bonjour, Lucía Gómez");
    await expect(page.getByText("Votre compte est prêt. Bienvenue !")).toBeVisible();
  });

  test("a wrong password is explained without saying which part was wrong", async ({ page }) => {
    await page.goto("/sign-in");
    await page.getByLabel("Email address").fill(E2E_USERS.customer.email);
    await page.getByLabel("Password", { exact: true }).fill("not-the-password");
    await page.getByRole("button", { name: "Sign in" }).click();
    await expect(page.getByRole("main").getByRole("alert")).toHaveText("Incorrect email address or password.");
    await expect(page.getByLabel("Email address")).toHaveValue(E2E_USERS.customer.email);
  });

  test("the password can be shown while typing", async ({ page }) => {
    await page.goto("/sign-in");
    const password = page.getByLabel("Password", { exact: true });
    await expect(password).toHaveAttribute("type", "password");
    await page.getByRole("button", { name: "Show password" }).click();
    await expect(password).toHaveAttribute("type", "text");
  });

  test("the customer area asks visitors to sign in, then brings them back", async ({ page }) => {
    await page.goto("/es/account/orders");
    await expect(page).toHaveURL(/\/es\/sign-in\?next=%2Faccount%2Forders$/);
    await page.getByLabel("Correo electrónico").fill(E2E_USERS.support.email);
    await page.getByLabel("Contraseña", { exact: true }).fill(E2E_USERS.support.password);
    await page.getByRole("button", { name: "Iniciar sesión" }).click();
    await expect(page).toHaveURL(/\/es\/account\/orders$/);
  });
});

test.describe("orders", () => {
  test.use({ storageState: authStatePath("customer") });

  async function placeOrder(page: Page, months: string) {
    await page.goto(`/checkout?duration=${months}`);
    await page.getByRole("button", { name: "Place my order" }).click();
    await expect(page).toHaveURL(/\/account\/orders\/ORD-[0-9A-Z]{4}-[0-9A-Z]{4}\?placed=1$/);
    return new URL(page.url()).pathname.split("/").pop()!;
  }

  test("checkout shows the total of the chosen duration and places the order", async ({ page, request }) => {
    await page.goto("/checkout?duration=6");
    const summary = page.getByRole("complementary", { name: "Summary" });
    await expect(summary).toContainText("€34.99");
    await page.getByRole("radio", { name: /12 months/ }).check();
    await expect(summary).toContainText("€49.99");
    await expect(page.getByRole("radio", { name: "Card payment (Coming soon)" })).toBeDisabled();

    await page.getByRole("button", { name: "Place my order" }).click();
    await expect(page.getByText("Your order is placed. Here is how to pay.")).toBeVisible();
    const reference = new URL(page.url()).pathname.split("/").pop()!;

    await expect(page.getByRole("heading", { level: 1 })).toHaveText(`Order ${reference}`);
    await expect(page.getByRole("main").getByText("Awaiting payment").first()).toBeVisible();
    await expect(page.getByRole("list", { name: "Order progress" }).getByRole("listitem").nth(1)).toHaveAttribute(
      "aria-current",
      "step",
    );
    // Bank details from the payment provider, with the reference to write on the transfer.
    await expect(page.getByText("FR7630006000011234567890189")).toBeVisible();
    await expect(page.getByRole("button", { name: "Copy: Transfer description" })).toBeVisible();

    const email = await latestEmail(request, E2E_USERS.customer.email, reference);
    expect(email.Subject).toBe(`Order ${reference}: how to pay`);
    expect(email.Text).toContain("€49.99");
    expect(email.Text).toContain("FR7630006000011234567890189");
  });

  test("telling us the transfer is made puts the order under review", async ({ page }) => {
    const reference = await placeOrder(page, "3");
    await page.getByLabel("Name of the account holder who paid").fill("Ana Ruiz");
    await page.getByRole("button", { name: "I’ve made the transfer" }).click();

    await expect(page.getByText("Thank you! We are checking your transfer.")).toBeVisible();
    await expect(page.getByRole("heading", { name: "We are checking your payment" })).toBeVisible();
    await expect(page.getByRole("list", { name: "Order progress" }).getByRole("listitem").nth(2)).toHaveAttribute(
      "aria-current",
      "step",
    );
    const history = page.getByRole("region", { name: "History" });
    await expect(history.getByRole("listitem")).toHaveCount(2);
    await expect(history).toContainText("Payment under review");

    await page.goto("/account/orders");
    const row = page.getByRole("link", { name: new RegExp(reference) });
    await expect(row).toContainText("Payment under review");
  });

  test("an unpaid order can be cancelled", async ({ page }) => {
    await placeOrder(page, "1");
    await page.getByText("Cancel this order").click();
    await page.getByRole("button", { name: "Yes, cancel the order" }).click();
    await expect(page.getByText("Your order has been cancelled.")).toBeVisible();
    await expect(page.getByRole("heading", { name: "Order cancelled" })).toBeVisible();
    await expect(page.getByRole("list", { name: "Order progress" })).toHaveCount(0);
  });

  test("an order is visible to its owner only", async ({ page, browser }) => {
    const reference = await placeOrder(page, "1");
    await page.getByText("Cancel this order").click();
    await page.getByRole("button", { name: "Yes, cancel the order" }).click();

    const other = await browser.newContext({ storageState: authStatePath("support") });
    const response = await (await other.newPage()).goto(`/account/orders/${reference}`);
    expect(response?.status()).toBe(404);
    await other.close();
  });

  test("the overview links to orders and to the plans", async ({ page }) => {
    await page.goto("/account");
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(`Hello, ${E2E_USERS.customer.name}`);
    await expect(
      page.getByRole("navigation", { name: "Account sections" }).getByRole("link", { name: "Overview" }),
    ).toHaveAttribute("aria-current", "page");
    await expect(page.getByRole("region", { name: "Your subscription" })).toContainText(
      "You don’t have an active subscription yet.",
    );
  });

  test("signing out ends the session", async ({ browser }) => {
    // A separate session, so the saved customer session stays valid for other tests.
    // An explicit empty state: inside this group, new contexts would inherit the customer session.
    const context = await browser.newContext({ storageState: { cookies: [], origins: [] } });
    const page = await context.newPage();
    await page.goto("/sign-in");
    await page.getByLabel("Email address").fill(E2E_USERS.customer.email);
    await page.getByLabel("Password", { exact: true }).fill(E2E_USERS.customer.password);
    await page.getByRole("button", { name: "Sign in" }).click();
    await expect(page).toHaveURL(/\/account$/);
    await page.getByRole("button", { name: "Sign out" }).click();
    await expect(page).toHaveURL(/localhost:3100\/$/);
    await page.goto("/account");
    await expect(page).toHaveURL(/\/sign-in/);
    await context.close();
  });
});
