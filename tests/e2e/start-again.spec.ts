import { expect, test, type Page } from "@playwright/test";

async function startDemo(page: Page) {
  await page.getByLabel("Your name").first().fill("Maria");
  await page.getByRole("button", { name: "Try the demo" }).click();
  await expect(page.getByRole("heading", { name: "Start with a file" })).toBeVisible();
}

// It used to bounce between the two pages and show nothing until a reload.
test("signing out and starting the demo again opens the app", async ({ page }) => {
  await page.goto("/");
  await startDemo(page);
  await page.getByRole("button", { name: /account/ }).click();
  await page.getByRole("button", { name: "Sign out" }).click();
  await expect(page.getByRole("button", { name: "Try the demo" })).toBeVisible();
  await page.waitForLoadState("networkidle");
  await startDemo(page);
});
