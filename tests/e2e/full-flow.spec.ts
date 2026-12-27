import { readFile } from "node:fs/promises";
import { expect, test, type Page } from "@playwright/test";

async function download(page: Page, name: string) {
  const [file] = await Promise.all([page.waitForEvent("download"), page.getByRole("link", { name }).first().click()]);
  return readFile(await file.path(), "utf8");
}
const noSidewaysScroll = async (page: Page) =>
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);

test("demo, sample file, a decision, week 2, history, exports and undo", async ({ page }) => {
  await page.goto("/");
  await noSidewaysScroll(page);
  await page.getByLabel("Your name").first().fill("Maria");
  await page.getByRole("button", { name: "Try the demo" }).click();

  await page.getByRole("button", { name: /sample file/i }).click();
  await expect(page.getByText("187 rows became 120 houses.")).toBeVisible();
  await noSidewaysScroll(page);
  await page.getByRole("button", { name: "Accept this file" }).click();

  // Pick $341,000 for 4347 Ash Ave.
  await expect(page.getByRole("heading", { name: /House 1 of 15/ })).toBeVisible();
  await page.goto(`/review?house=${encodeURIComponent("4347 ash ave|indianapolis|IN")}`);
  await expect(page.getByRole("heading", { name: "4347 Ash Ave" })).toBeVisible();
  await noSidewaysScroll(page);
  await page.getByRole("radio", { name: /341,000/ }).check();
  await page.getByRole("button", { name: "Use $341,000" }).click();
  await expect(page.getByText(/Saved for 4347 Ash Ave/)).toBeVisible();
  await page.reload();
  await expect(page.getByText("1 decided")).toBeVisible();

  // Week 2 says $322,000 again. Maria's price stays.
  await page.goto("/imports");
  await page.getByRole("button", { name: /week 2/i }).click();
  await expect(page.getByText("Adds 3 new houses to your list.")).toBeVisible();
  await expect(page.getByText("We kept Maria's $341,000.")).toBeVisible();
  await page.getByRole("button", { name: "Accept this file" }).click();
  await page.waitForURL(/review/);
  await page.goto(`/houses/${encodeURIComponent("4347 ash ave|indianapolis|IN")}`);
  await expect(page.getByText("A new file says $322,000 again. We kept Maria's $341,000.")).toBeVisible();
  await expect(page.getByText("week-2.csv").first()).toBeVisible();
  await noSidewaysScroll(page);

  await page.goto("/imports");
  const list = await download(page, "Download clean list");
  expect(list.split("\n").find((line) => line.startsWith("4347 Ash Ave"))).toContain(",341000,");
  expect(await download(page, "Download change log")).toMatch(/4347 Ash Ave,Indianapolis,IN,Price,.*341000,.*Maria/);

  // The same file again is stopped, with a link to the first import.
  await page.locator("input[type=file]").setInputFiles("public/samples/week-2.csv");
  await expect(page.getByText(/This is the same file as "week-2.csv"/)).toBeVisible();
  await expect(page.getByRole("link", { name: "Open the first import" })).toBeVisible();

  // Undo week 2.
  await page.getByRole("link", { name: "week-2.csv" }).click();
  await page.getByRole("button", { name: "Undo this import" }).click();
  await page.getByRole("dialog").getByRole("button", { name: "Undo this import" }).click();
  await expect(page.getByText("Undone")).toBeVisible();
  const after = await download(page, "Download clean list");
  expect(after.trim().split("\n")).toHaveLength(107); // 105 ready on arrival, one decided, and the headings
});
