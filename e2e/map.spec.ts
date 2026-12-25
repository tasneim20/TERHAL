import { expect, test } from "@playwright/test";
import { stubTiles, zoomLevel } from "./helpers";

test.beforeEach(async ({ page }) => {
  await stubTiles(page);
  await page.goto("/ar/workspace");
  await expect(page.locator(".map-marker").first()).toBeVisible();
});

/** On a phone the layers and stops sit in a drawer, closed until asked for. */
async function openDrawer(page, isMobile: boolean) {
  if (!isMobile) return;
  const toggle = page.locator(".workspace-layer-toggle");
  if ((await toggle.getAttribute("aria-expanded")) !== "true") await toggle.click();
}

test("draws a pin for every stop, numbered in the order they are visited", async ({ page }) => {
  const numbers = await page.locator(".map-marker .pin i").allTextContents();
  expect(numbers.length).toBeGreaterThan(1);
  expect(numbers).toEqual(numbers.map((_, i) => String(i + 1)));
});

test("joins the stops with a route", async ({ page }) => {
  await expect(page.locator("path.leaflet-interactive").first()).toBeVisible();
});

test("opens a stop when its pin is clicked", async ({ page }) => {
  const second = page.locator(".map-marker").nth(1);
  const name = await second.getAttribute("title") ?? "";
  await second.click();
  await expect(page.locator(".spot-card")).toContainText(name.slice(0, 8));
});

test("redraws when another kind of place is chosen", async ({ page, isMobile }) => {
  await openDrawer(page, isMobile);
  const before = await page.locator(".map-marker .pin i").allTextContents();
  await page.locator(".layer-tabs button", { hasText: "التاريخ" }).click();
  await expect.poll(async () =>
    (await page.locator(".map-marker").first().getAttribute("title")) ?? "",
  ).not.toBe(await page.locator(".map-marker").first().getAttribute("title"));
  expect((await page.locator(".map-marker .pin i").allTextContents()).length).toBeGreaterThan(0);
  expect(before.length).toBeGreaterThan(0);
});

// Rebuilding the list of stops on every render once threw the reader's
// zoom away, so the map snapped back while they were still looking.
test("keeps the reader's zoom while they read a stop", async ({ page }) => {
  const framed = await zoomLevel(page);
  expect(framed).toBeGreaterThan(0);

  await page.getByRole("button", { name: /^(تكبير|Zoom in)$/ }).click();
  await expect.poll(() => zoomLevel(page)).toBe(framed + 1);

  // Opening a stop re-renders the page around the map. Take the last pin:
  // on a short screen the top bar sits over the first ones.
  await page.locator(".map-marker").last().click();
  await expect(page.locator(".spot-card")).toBeVisible();
  await page.waitForTimeout(700);
  expect(await zoomLevel(page)).toBe(framed + 1);
});

test("frames the stops again when the reader asks", async ({ page }) => {
  const framed = await zoomLevel(page);
  await page.getByRole("button", { name: /^(تكبير|Zoom in)$/ }).click();
  await expect.poll(() => zoomLevel(page)).toBe(framed + 1);

  await page.locator(".map-reset").click();
  await expect.poll(() => zoomLevel(page)).toBe(framed);
});

test("shows where the map came from", async ({ page }) => {
  await expect(page.locator(".leaflet-control-attribution")).toContainText(/OpenStreetMap/i);
});
