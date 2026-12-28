import { expect, test, type Page } from "@playwright/test";
import { stubTiles } from "./helpers";

/** A one pixel picture, standing in for a photograph of the place. */
const PICTURE = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII=",
  "base64",
);

/** Stands in for both lookups: the function, and the photographs it points at. */
async function stubPhotos(page: Page, photo: unknown, alternate: unknown = null) {
  const asked: { name: string; lat: number; lng: number; language: string; width: number }[] = [];
  await page.route("**/api/places/photo", async (route) => {
    asked.push(route.request().postDataJSON());
    await route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({ photo, alternate }),
    });
  });
  await page.route("https://photos.test/**", (route) =>
    route.fulfill({ status: 200, contentType: "image/png", body: PICTURE }));
  return asked;
}

const found = {
  url: "https://photos.test/stop.png",
  credit: "Sara Ahmad · CC BY-SA 4.0",
  creditUrl: "https://commons.example/file",
  source: "wikimedia",
};

test("shows a photograph of the place, and says who took it", async ({ page }) => {
  await stubTiles(page);
  const asked = await stubPhotos(page, found);
  await page.goto("/en/workspace");

  const photo = page.locator(".spot-card .spot-photo img");
  await expect(photo).toHaveAttribute("src", found.url);
  await expect(photo).toHaveAttribute("alt", /^Photograph of /);
  const credit = page.locator(".spot-card .photo-credit");
  await expect(credit).toHaveText(found.credit);
  await expect(credit.locator("a")).toHaveAttribute("href", found.creditUrl);

  // Asked for by name and by where it stands, so a chain's other branch in
  // another city is not what comes back.
  expect(asked[0]!.name.length).toBeGreaterThan(2);
  expect(Math.round(asked[0]!.lat)).toBe(49);
  expect(asked[0]!.language).toBe("en");
});

test("keeps its artwork where no photograph is found", async ({ page }) => {
  await stubTiles(page);
  await stubPhotos(page, null);
  await page.goto("/en/workspace");
  await expect(page.locator(".spot-card")).toBeVisible();
  await expect(page.locator(".spot-card .photo-credit")).toHaveCount(0);
  // Either the sample's own picture or the layer artwork, and never a credit
  // for a photograph that is not there.
  await expect(page.locator(".spot-card .spot-photo")).toBeVisible();
});

test("asks about a stop once per size, and the page starts from the card's", async ({ page }) => {
  await stubTiles(page);
  const asked = await stubPhotos(page, found);
  await page.goto("/en/workspace");
  await expect(page.locator(".spot-card .photo-credit")).toBeVisible();
  // The card is 132 pixels across; it asks for the smallest size there is.
  expect(asked).toHaveLength(1);
  expect(asked[0]!.width).toBe(400);

  await page.getByRole("button", { name: /Explore details/ }).click();
  // The page fills far more of the screen, so it asks for more — but it is
  // not blank while that arrives: the card's photograph is already up.
  await expect(page.locator(".destination-hero .photo-credit")).toBeVisible();
  await expect.poll(() => asked.length).toBe(2);
  expect(asked[1]!.width).toBeGreaterThan(400);
  expect(asked[1]!.name).toBe(asked[0]!.name);

  await page.getByRole("button", { name: /Back to map|العودة/ }).click();
  await expect(page.locator(".spot-card .photo-credit")).toBeVisible();
  // Going back asks nothing: that size is already known.
  expect(asked).toHaveLength(2);
});

test("puts the other source up when the first photograph will not load", async ({ page }) => {
  // A signed address can expire between being found and being handed over.
  const gone = { ...found, url: "https://photos.test/expired.png", credit: "Google", source: "google" };
  const asked = await stubPhotos(page, gone, found);
  await stubTiles(page);
  await page.route("https://photos.test/expired.png", (route) => route.fulfill({ status: 403 }));
  await page.goto("/en/workspace");

  await expect(page.locator(".spot-card .spot-photo img")).toHaveAttribute("src", found.url);
  await expect(page.locator(".spot-card .photo-credit")).toHaveText(found.credit);
  // The other one came back with the first, so nothing is asked a second time.
  expect(asked).toHaveLength(1);
});

test("keeps the artwork when neither photograph will load", async ({ page }) => {
  await stubTiles(page);
  await stubPhotos(page, { ...found, url: "https://photos.test/gone.png" });
  await page.route("https://photos.test/gone.png", (route) => route.fulfill({ status: 404 }));
  await page.goto("/en/workspace");
  await expect(page.locator(".spot-card")).toBeVisible();
  await expect(page.locator(".spot-card .photo-credit")).toHaveCount(0);
});

test("shows last visit's photograph with the page, without asking again", async ({ page }) => {
  await stubTiles(page);
  const asked = await stubPhotos(page, found);
  await page.goto("/en/workspace");
  await expect(page.locator(".spot-card .photo-credit")).toBeVisible();
  expect(asked).toHaveLength(1);

  await page.reload();
  // Up with the first frame the card draws, not after a round trip.
  await expect(page.locator(".spot-card .spot-photo img")).toHaveAttribute("src", found.url);
  expect(asked).toHaveLength(1);
});
