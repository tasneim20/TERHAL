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

const saved = (language: "ar" | "en") => planned(language).trips[0];

async function open(page, language: "ar" | "en", at: string) {
  await stubTiles(page);
  await page.addInitScript(([key, library]) =>
    localStorage.setItem(key as string, JSON.stringify(library)), [KEY, planned(language)]);
  await page.goto(at);
}

test.describe("a trip keeps the words it was written in", () => {
  // Opening a trip from the list turns the page to its language: its places
  // and notes cannot be translated without asking for the trip again, and a
  // page was once half Arabic and half English because of it.
  test("opening a trip in another language turns the page to it", async ({ page }) => {
    await stubTiles(page);
    const library = {
      currentId: "english",
      trips: [
        { ...(saved("en") as Record<string, unknown>), id: "english" },
        { ...(saved("ar") as Record<string, unknown>), id: "arabic" },
      ],
    };
    await page.addInitScript(([key, value]) =>
      localStorage.setItem(key as string, JSON.stringify(value)), [KEY, library]);

    await page.goto("/en/trips");
    await expectLanguage(page, "en");

    await page.locator(".trip-cards > li", { hasText: "عمّان" })
      .getByRole("button", { name: /Open trip|افتح الرحلة/ }).click();

    await expect.poll(() => path(page)).toBe("/ar/itinerary");
    await expectLanguage(page, "ar");
    await expect(page.locator("body")).toContainText("عمّان");
  });

  // An address the reader arrived at is a choice of language already. A saved
  // English trip was turning every /ar address back to /en, the home page
  // included, where no trip is even shown.
  test("but an address the reader typed is left alone", async ({ page }) => {
    for (const at of ["/ar", "/ar/trips", "/ar/workspace", "/ar/itinerary"]) {
      await open(page, "en", at);
      await page.waitForTimeout(900);
      expect(await path(page)).toBe(at);
      await expectLanguage(page, "ar");
    }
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
