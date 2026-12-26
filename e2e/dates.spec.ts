import { expect, test } from "@playwright/test";
import { stubTiles } from "./helpers";

// "14 مايو–16" was reaching the screen: a month with a stray number after it.
test("a date range reads as a range in Arabic", async ({ page }) => {
  await stubTiles(page);
  await page.goto("/ar/itinerary");
  const header = page.locator("header").first();
  await expect(header).toContainText(/\d{1,2}[–-]\d{1,2}\s+\S+/);
  await expect(header).not.toContainText(/\d{1,2}\s+\S+[–-]\d{1,2}/);
});

test("and as a range in English", async ({ page }) => {
  await stubTiles(page);
  await page.goto("/en/itinerary");
  await expect(page.locator("header").first()).toContainText(/[A-Za-z]{3}\s*\d{1,2}\s*[–-]\s*\d{1,2}/);
});
