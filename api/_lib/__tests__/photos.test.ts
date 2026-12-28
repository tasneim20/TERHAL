import { afterEach, describe, expect, it, vi } from "vitest";
import { findGooglePhoto, findPhoto, findWikiPhoto } from "../photos";

const query = { name: "Marché des Enfants Rouges", city: "Paris", lat: 48.8629, lng: 2.3626, language: "en" };

type Call = { url: string; body?: Record<string, unknown>; headers?: Record<string, string> };

/** Answers each request in turn, by the host it was sent to. */
function stub(answers: (Record<string, unknown> | Response)[]) {
  const calls: Call[] = [];
  const queue = [...answers];
  vi.stubGlobal("fetch", (url: string, init?: { body?: string; headers?: Record<string, string> }) => {
    calls.push({
      url,
      body: init?.body ? JSON.parse(init.body) : undefined,
      headers: init?.headers,
    });
    const answer = queue.shift();
    if (answer === undefined) return Promise.resolve(new Response("", { status: 404 }));
    if (answer instanceof Response) return Promise.resolve(answer);
    return Promise.resolve(Response.json(answer));
  });
  return calls;
}

const googleFound = {
  places: [{
    photos: [{
      name: "places/abc/photos/xyz",
      authorAttributions: [{ displayName: "Sara", uri: "https://maps.example/sara" }],
    }],
  }],
};

const wikiFound = {
  query: {
    pages: [
      { title: "Somewhere else", pageimage: undefined },
      { title: "Marché des Enfants Rouges", pageimage: "Marche.jpg", thumbnail: { source: "https://upload.example/m.jpg" } },
    ],
  },
};

afterEach(() => vi.unstubAllGlobals());

describe("a photograph from Google Places", () => {
  it("searches by name and point, then asks for the photograph's own address", async () => {
    const calls = stub([googleFound, { photoUri: "https://lh3.example/photo" }]);
    const photo = await findGooglePhoto("key", query);
    expect(photo).toEqual({
      url: "https://lh3.example/photo",
      credit: "Sara",
      creditUrl: "https://maps.example/sara",
      source: "google",
    });
    expect(calls[0]!.url).toContain("places:searchText");
    expect(calls[0]!.headers?.["X-Goog-Api-Key"]).toBe("key");
    expect(calls[0]!.body?.textQuery).toBe("Marché des Enfants Rouges, Paris");
    expect(calls[0]!.body?.locationBias).toEqual({
      circle: { center: { latitude: 48.8629, longitude: 2.3626 }, radius: 1_000 },
    });
    // The key goes to Google, and the address handed back carries none of it.
    expect(calls[1]!.url).toContain("skipHttpRedirect=true");
    expect(photo!.url).not.toContain("key");
  });

  it("says there is none when the place has no photograph", async () => {
    stub([{ places: [{}] }]);
    expect(await findGooglePhoto("key", query)).toBeUndefined();
  });

  it("says there is none when Google will not answer", async () => {
    stub([new Response("", { status: 403 })]);
    expect(await findGooglePhoto("key", query)).toBeUndefined();
  });

  it("names Google itself where the photograph names nobody", async () => {
    stub([{ places: [{ photos: [{ name: "places/a/photos/b" }] }] }, { photoUri: "https://lh3.example/p" }]);
    expect((await findGooglePhoto("key", query))?.credit).toBe("Google");
  });
});

describe("a photograph from Wikimedia", () => {
  it("reads the article standing at the point, and credits the photographer", async () => {
    const calls = stub([wikiFound, {
      query: {
        pages: [{
          imageinfo: [{
            extmetadata: {
              Artist: { value: '<a href="/wiki/User:Someone">Someone</a>' },
              LicenseShortName: { value: "CC BY-SA 4.0" },
            },
          }],
        }],
      },
    }]);
    const photo = await findWikiPhoto(query);
    expect(photo?.url).toBe("https://upload.example/m.jpg");
    expect(photo?.credit).toBe("Someone · CC BY-SA 4.0");
    expect(photo?.creditUrl).toContain("en.wikipedia.org/wiki/March");
    expect(photo?.source).toBe("wikimedia");
    expect(calls[0]!.url).toContain("generator=geosearch");
    expect(calls[0]!.url).toContain("ggscoord=48.8629%7C2.3626");
  });

  it("reads the Arabic Wikipedia for a trip being read in Arabic", async () => {
    const calls = stub([wikiFound, {}]);
    await findWikiPhoto({ ...query, language: "ar" });
    expect(calls[0]!.url).toContain("https://ar.wikipedia.org/");
  });

  it("still shows a photograph whose credit cannot be read", async () => {
    stub([wikiFound, new Response("", { status: 500 })]);
    expect((await findWikiPhoto(query))?.credit).toBe("Wikimedia Commons");
  });

  it("says there is none where no article nearby carries a picture", async () => {
    stub([{ query: { pages: [{ title: "No picture" }] } }]);
    expect(await findWikiPhoto(query)).toBeUndefined();
  });

  it("says there is none where nothing stands at the point at all", async () => {
    stub([{ batchcomplete: "" }]);
    expect(await findWikiPhoto(query)).toBeUndefined();
  });
});

describe("choosing between the two", () => {
  it("asks Google first when there is a key", async () => {
    const calls = stub([googleFound, { photoUri: "https://lh3.example/photo" }]);
    expect((await findPhoto("key", query))?.source).toBe("google");
    expect(calls).toHaveLength(2);
  });

  it("falls back to Wikimedia when Google knows no photograph", async () => {
    stub([{ places: [] }, wikiFound, {}]);
    expect((await findPhoto("key", query))?.source).toBe("wikimedia");
  });

  it("falls back to Wikimedia when Google will not answer at all", async () => {
    stub([new Response("", { status: 500 }), wikiFound, {}]);
    expect((await findPhoto("key", query))?.source).toBe("wikimedia");
  });

  it("goes straight to Wikimedia with no key, and asks Google nothing", async () => {
    const calls = stub([wikiFound, {}]);
    expect((await findPhoto(undefined, query))?.source).toBe("wikimedia");
    expect(calls.every((call) => !call.url.includes("googleapis"))).toBe(true);
  });

  it("gives back nothing, rather than failing, when neither has one", async () => {
    stub([{ places: [] }, { query: { pages: [] } }]);
    expect(await findPhoto("key", query)).toBeUndefined();
  });
});
