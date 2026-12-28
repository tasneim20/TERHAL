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

// A trip is read a day at a time as often as it is read a layer at a time:
// "what am I doing on Tuesday?" is the question the layers alone cannot answer.
test("narrows the stops to one day of the trip", async ({ page, isMobile }) => {
  await openDrawer(page, isMobile);
  const days = page.locator(".day-tabs button");
  await expect(days).toHaveCount(4);

  const everyDay = await page.locator(".route-list button").count();
  const marked = await page.locator(".map-marker").count();

  await days.nth(2).click();
  await expect(page.locator(".route-list button")).not.toHaveCount(everyDay);
  for (const line of await page.locator(".route-list button p").allTextContents()) {
    expect(line).toContain("اليوم 2");
  }
  await expect.poll(() => page.locator(".map-marker").count()).not.toBe(marked);

  // Every day again, and the trip reads as it did.
  await days.first().click();
  await expect(page.locator(".route-list button")).toHaveCount(everyDay);
});

test("leaves no layer tab promising stops the open day does not hold", async ({ page, isMobile }) => {
  await openDrawer(page, isMobile);
  await page.locator(".day-tabs button").nth(2).click();
  for (const tab of await page.locator(".layer-tabs button").all()) {
    const empty = (await tab.textContent())?.includes("لا محطات")
      || /\b0\b/.test(await tab.textContent() ?? "");
    if (empty) await expect(tab).toBeDisabled();
  }
  // Whatever the day holds, something is open and drawn.
  await expect(page.locator(".map-marker").first()).toBeVisible();
  await expect(page.locator(".spot-card")).toBeVisible();
});

test("changes what the ground is made of, and says where it came from", async ({ page }) => {
  await stubTiles(page);
  await page.goto("/en/workspace");
  const credit = page.locator(".leaflet-control-attribution");
  await expect(credit).toContainText("OpenStreetMap");

  await page.getByRole("button", { name: "Satellite" }).click();
  await expect(credit).toContainText("Esri");
  // The source that is no longer being shown is no longer named.
  await expect(credit).not.toContainText("OpenStreetMap");
  await expect(page.getByRole("button", { name: "Satellite" })).toHaveAttribute("aria-pressed", "true");
  // One ground at a time, with the stops still drawn on it.
  expect(await page.locator(".leaflet-tile-pane > *").count()).toBe(1);
  expect(await page.locator(".map-marker").count()).toBeGreaterThan(0);

  await page.getByRole("button", { name: "Streets" }).click();
  await expect(credit).toContainText("OpenStreetMap");
  await expect(credit).not.toContainText("Esri");
});

test("keeps the reader where they were when the ground changes under them", async ({ page }) => {
  await stubTiles(page);
  await page.goto("/en/workspace");
  // Read off what the reader is shown: the tiles themselves are numbered one
  // way by the street map and another by the satellite one.
  const shown = page.locator(".map-controls span");
  await page.getByRole("button", { name: /^(تكبير|Zoom in)$/ }).click();
  await page.waitForTimeout(400);
  const zoomed = await shown.innerText();

  await page.getByRole("button", { name: "Satellite" }).click();
  await page.waitForTimeout(400);
  await expect(shown).toHaveText(zoomed);
});

test("opens the stop on Google's own maps, by name and by where it stands", async ({ page }) => {
  await stubTiles(page);
  await page.goto("/en/workspace");
  const maps = page.getByRole("link", { name: "Google Maps" });
  const earth = page.getByRole("link", { name: "Google Earth" });
  const mapsHref = await maps.getAttribute("href");
  expect(mapsHref).toContain("google.com/maps/search/");
  expect(mapsHref).toMatch(/@\d+\.\d+,\d+\.\d+,17z$/);
  expect(await earth.getAttribute("href")).toMatch(/^https:\/\/earth\.google\.com\/web\/@\d+\.\d+,/);
  // Both leave the trip where it is rather than taking the reader out of it.
  await expect(maps).toHaveAttribute("target", "_blank");
  await expect(earth).toHaveAttribute("target", "_blank");
});
