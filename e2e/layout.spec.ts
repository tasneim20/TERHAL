import { expect, test } from "@playwright/test";
import { stubTiles } from "./helpers";

const pages = ["/ar", "/ar/trips", "/ar/workspace", "/ar/itinerary", "/en", "/en/workspace"];

// Adding the language switch once pushed the header 15px past the screen,
// and nothing but a measurement would have caught it.
test.describe("nothing spills off the side of the screen", () => {
  for (const at of pages) {
    test(`on ${at}`, async ({ page }) => {
      await stubTiles(page);
      await page.goto(at);
      await page.waitForTimeout(500);
      const { scrollWidth, clientWidth } = await page.evaluate(() => ({
        scrollWidth: document.documentElement.scrollWidth,
        clientWidth: document.documentElement.clientWidth,
      }));
      expect(scrollWidth).toBeLessThanOrEqual(clientWidth);
    });
  }
});

test("the map leaves room for its pins on a small screen", async ({ page, isMobile }) => {
  test.skip(!isMobile, "about small screens only");
  await stubTiles(page);
  await page.goto("/ar/workspace");
  const first = page.locator(".map-marker").first();
  await expect(first).toBeVisible();

  const map = await page.locator(".map-surface").boundingBox();
  const pin = await first.boundingBox();
  expect(pin && map).toBeTruthy();
  expect(pin!.y).toBeGreaterThanOrEqual(map!.y);
  expect(pin!.y + pin!.height).toBeLessThanOrEqual(map!.y + map!.height);
});

// Arabic would otherwise read "AM 9:00", and the plan's order with it.
test.describe("a clock time keeps its own direction inside Arabic", () => {
  test("in the plan", async ({ page }) => {
    await stubTiles(page);
    await page.goto("/ar/itinerary");
    const time = page.locator(".stop-time").first();
    await expect(time).toBeVisible();
    await expect(time).toHaveAttribute("dir", "ltr");
    await expect(time).toHaveText(/^\d{1,2}:\d{2}\s?(AM|PM)$/);
  });

  test("beside the map", async ({ page, isMobile }) => {
    await stubTiles(page);
    await page.goto("/ar/workspace");
    // On a phone the stops sit in a drawer, closed until it is asked for.
    if (isMobile) await page.locator(".workspace-layer-toggle").click();
    const time = page.locator('.trip-sidebar span[dir="ltr"]').first();
    await expect(time).toBeVisible();
    await expect(time).toHaveText(/^\d{1,2}:\d{2}\s?(AM|PM)$/);
  });
});
