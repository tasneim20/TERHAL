import { expect, test } from "@playwright/test";
import { expectLanguage, path, stubTiles, switchLanguage } from "./helpers";

const KEY = "terhal.trips.v1";

/** A trip as the planner would have saved it, in the language given. */
const planned = (language: "ar" | "en") => ({
  currentId: "saved",
  trips: [{
    id: "saved", savedAt: 1, selectedId: "s1", plan: [["s1"]],
    trip: {
      source: "ai", language,
      city: language === "ar" ? "عمّان" : "Amman",
      country: language === "ar" ? "الأردن" : "Jordan",
      note: "", days: [{ title: language === "ar" ? "اليوم الأول" : "Day one", spotIds: ["s1"] }],
      spots: [{
        id: "s1", layer: "food", time: "9:00 AM", duration: 90,
        name: language === "ar" ? "مطعم هاشم (Hashem)" : "Hashem Restaurant",
        area: language === "ar" ? "وسط البلد" : "Downtown",
        description: "x", reason: "y", lat: 31.9515, lng: 35.9239,
      }],
    },
  }],
});

async function open(page, language: "ar" | "en", at: string) {
  await stubTiles(page);
  await page.addInitScript(([key, library]) =>
    localStorage.setItem(key as string, JSON.stringify(library)), [KEY, planned(language)]);
  await page.goto(at);
}

test.describe("a trip keeps the words it was written in", () => {
  // A page was once half Arabic and half English: the reader's language on
  // the headings, the trip's own language on everything inside them.
  test("an Arabic trip turns the page around, even for an English reader", async ({ page }) => {
    await open(page, "ar", "/en/workspace");
    await expectLanguage(page, "ar");
    await expect(page.locator("body")).toContainText("عمّان");
  });

  // Following the trip at every moment left a language button that did
  // nothing: it moved the reader, and the trip moved them straight back.
  test("but the reader can still change the language afterwards", async ({ page }) => {
    await open(page, "ar", "/ar/workspace");
    await expectLanguage(page, "ar");

    await switchLanguage(page);
    await expect.poll(() => path(page)).toBe("/en/workspace");
    await expectLanguage(page, "en");

    // And it stays: nothing pulls the reader back a moment later.
    await page.waitForTimeout(1200);
    expect(await path(page)).toBe("/en/workspace");

    await switchLanguage(page);
    await expect.poll(() => path(page)).toBe("/ar/workspace");
  });

  test("an English trip leaves an English reader alone", async ({ page }) => {
    await open(page, "en", "/en/workspace");
    await expectLanguage(page, "en");
  });

  // The sample is written in whichever language is being read, so it must
  // never impose one; it once blocked the switch entirely.
  test("the sample trip never blocks the switch", async ({ page }) => {
    await stubTiles(page);
    await page.goto("/ar/workspace");
    await switchLanguage(page);
    await expectLanguage(page, "en");
    await switchLanguage(page);
    await expectLanguage(page, "ar");
  });
});

test.describe("saved trips", () => {
  test("survive a reload", async ({ page }) => {
    await open(page, "ar", "/ar/trips");
    await expect(page.locator("body")).toContainText("عمّان");
    await page.reload();
    await expect(page.locator("body")).toContainText("عمّان");
  });

  // Requiring a field that older saves lacked once deleted every trip.
  test("survive even when saved before trips carried a language", async ({ page }) => {
    const older = planned("ar");
    delete (older.trips[0].trip as Record<string, unknown>).language;
    await stubTiles(page);
    await page.addInitScript(([key, library]) =>
      localStorage.setItem(key as string, JSON.stringify(library)), [KEY, older]);
    await page.goto("/ar/trips");
    await expect(page.locator("body")).toContainText("عمّان");
  });

  test("read their visit lengths in the language being read", async ({ page }) => {
    await open(page, "ar", "/ar/workspace");
    await expect(page.locator("body")).toContainText("ساعة ونصف");
  });
});
