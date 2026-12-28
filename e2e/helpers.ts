import { expect, type Page } from "@playwright/test";

/**
 * Map tiles come from a public server. Tests should fail when our own code
 * breaks, not when that server is slow, so serve the tiles ourselves.
 */
const TILE = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII=",
  "base64",
);

export async function stubTiles(page: Page) {
  // Both grounds the map can be drawn on: streets and satellite.
  for (const host of ["**://*.openstreetmap.org/**", "**://*.arcgisonline.com/**"]) {
    await page.route(host, (route) =>
      route.fulfill({ status: 200, contentType: "image/png", body: TILE }));
  }
}

export const path = (page: Page) => page.evaluate(() => location.pathname);

/**
 * The page turns around in an effect, a tick after the address changes, so
 * these wait for the attribute rather than reading it the moment we arrive.
 */
export async function expectLanguage(page: Page, language: "ar" | "en") {
  const html = page.locator("html");
  await expect(html).toHaveAttribute("lang", language);
  await expect(html).toHaveAttribute("dir", language === "ar" ? "rtl" : "ltr");
}

/** The switch is named for what it does, not for the language it moves to. */
export const languageSwitch = (page: Page) =>
  page.getByRole("button", { name: /^(Language|اللغة)$/ }).first();

/**
 * Clicks it wherever this screen keeps it: on a phone the landing page folds
 * its header away, and the switch sits inside the menu.
 */
export async function switchLanguage(page: Page) {
  const menu = page.locator(".mobile-menu");
  if (await menu.isVisible().catch(() => false)) {
    if ((await menu.getAttribute("aria-expanded")) !== "true") await menu.click();
  }
  await languageSwitch(page).click();
}

/** The zoom level, read off the tiles the map asked for. */
export const zoomLevel = (page: Page) =>
  page.evaluate(() => {
    const tile = document.querySelector<HTMLImageElement>("img.leaflet-tile");
    const [, z] = /\/(\d+)\/\d+\/\d+\.png/.exec(tile?.src ?? "") ?? [];
    return z ? Number(z) : NaN;
  });
