import { expect, test } from "@playwright/test";
import { expectLanguage, switchLanguage, path } from "./helpers";

test.describe("the language lives in the address", () => {
  test("a first visit lands on a language", async ({ page }) => {
    await page.goto("/");
    await expect.poll(() => path(page)).toMatch(/^\/(ar|en)$/);
  });

  test("a page with no language gets one", async ({ page }) => {
    await page.goto("/workspace");
    await expect.poll(() => path(page)).toMatch(/^\/(ar|en)\/workspace$/);
  });

  test("an address nobody recognises goes home, not to a dead end", async ({ page }) => {
    await page.goto("/ar/nowhere");
    await expect.poll(() => path(page)).toBe("/ar");
  });

  test("an older link carrying a # still arrives", async ({ page }) => {
    await page.goto("/#/en/trips");
    await expect.poll(() => path(page)).toBe("/en/trips");
    await expect.poll(() => page.evaluate(() => location.hash)).toBe("");
  });

  test("the address decides the language, whatever the reader last chose", async ({ page }) => {
    await page.goto("/en");
    await page.goto("/ar/workspace");
    await expectLanguage(page, "ar");
  });
});

test.describe("switching language", () => {
  test("turns the whole page around, and says so in the address", async ({ page }) => {
    await page.goto("/en/workspace");
    await expectLanguage(page, "en");

    await switchLanguage(page);
    await expect.poll(() => path(page)).toBe("/ar/workspace");
    await expectLanguage(page, "ar");
  });

  // The sample trip once carried a language of its own and sent the reader
  // straight back, so the switch did nothing at all.
  test("works both ways, and sticks", async ({ page }) => {
    await page.goto("/ar");
    await switchLanguage(page);
    await expect.poll(() => path(page)).toBe("/en");

    await page.reload();
    await expectLanguage(page, "en");

    await switchLanguage(page);
    await expect.poll(() => path(page)).toBe("/ar");
    await page.reload();
    await expectLanguage(page, "ar");
  });

  test("keeps the reader where they were, not back at the start", async ({ page }) => {
    await page.goto("/ar/trips");
    await switchLanguage(page);
    await expect.poll(() => path(page)).toBe("/en/trips");
  });
});
