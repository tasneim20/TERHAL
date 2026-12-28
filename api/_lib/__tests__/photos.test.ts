import { afterEach, describe, expect, it, vi } from "vitest";
import { findGooglePlace, findPhotos, findPlace, findWikiPlace, googlePhoto, widthFor, wikiPhoto } from "../photos";

const query = { name: "Marché des Enfants Rouges", city: "Paris", lat: 48.8629, lng: 2.3626, language: "en" };

type Call = { url: string; body?: Record<string, unknown>; headers?: Record<string, string> };

/** Answers each request by who is being asked, in no fixed order. */
function stub(answers: { at: string; reply: Record<string, unknown> | Response }[]) {
  const calls: Call[] = [];
  vi.stubGlobal("fetch", (url: string, init?: { body?: string; headers?: Record<string, string> }) => {
    calls.push({ url, body: init?.body ? JSON.parse(init.body) : undefined, headers: init?.headers });
    const answer = answers.find(({ at }) => url.includes(at))?.reply;
    if (answer === undefined) return Promise.resolve(new Response("", { status: 404 }));
    if (answer instanceof Response) return Promise.resolve(answer);
    return Promise.resolve(Response.json(answer));
  });
  return calls;
}

const googleSearch = {
  at: "searchText",
  reply: {
    places: [{
      photos: [{
        name: "places/abc/photos/xyz",
        authorAttributions: [{ displayName: "Sara", uri: "https://maps.example/sara" }],
      }],
    }],
  },
};
const googleMedia = { at: "/media", reply: { photoUri: "https://lh3.example/photo" } };

const wikiSearch = {
  at: "geosearch",
  reply: {
    query: {
      pages: [
        { title: "Somewhere else" },
        { title: "Marché des Enfants Rouges", pageimage: "Marche.jpg" },
      ],
    },
  },
};
const wikiFile = {
  at: "imageinfo",
  reply: {
    query: {
      pages: [{
        imageinfo: [{
          thumburl: "https://upload.example/900px-Marche.jpg",
          url: "https://upload.example/Marche.jpg",
          extmetadata: {
            Artist: { value: '<a href="/wiki/User:Someone">Someone</a>' },
            LicenseShortName: { value: "CC BY-SA 4.0" },
          },
        }],
      }],
    },
  },
};

afterEach(() => vi.unstubAllGlobals());

describe("the width a photograph is asked for", () => {
  it("rounds up to a size other readers will ask for too", () => {
    expect(widthFor(132)).toBe(400);
    expect(widthFor(400)).toBe(400);
    expect(widthFor(401)).toBe(900);
    expect(widthFor(1252)).toBe(1400);
  });

  it("asks for no more than the largest, whatever it is sent", () => {
    expect(widthFor(9_000)).toBe(1400);
    expect(widthFor("huge")).toBe(900);
    expect(widthFor(undefined)).toBe(900);
  });
});

describe("finding a place on Google", () => {
  it("searches by name and point, and keeps who took the photograph", async () => {
    const calls = stub([googleSearch]);
    const place = await findGooglePlace("key", query);
    expect(place).toEqual({
      photoName: "places/abc/photos/xyz",
      credit: "Sara",
      creditUrl: "https://maps.example/sara",
    });
    expect(calls[0]!.headers?.["X-Goog-Api-Key"]).toBe("key");
    expect(calls[0]!.body?.textQuery).toBe("Marché des Enfants Rouges, Paris");
    expect(calls[0]!.body?.locationBias).toEqual({
      circle: { center: { latitude: 48.8629, longitude: 2.3626 }, radius: 1_000 },
    });
  });

  it("says there is none when the place has no photograph", async () => {
    stub([{ at: "searchText", reply: { places: [{}] } }]);
    expect(await findGooglePlace("key", query)).toBeUndefined();
  });

  it("says there is none when Google will not answer", async () => {
    stub([{ at: "searchText", reply: new Response("", { status: 403 }) }]);
    expect(await findGooglePlace("key", query)).toBeUndefined();
  });

  it("names Google itself where the photograph names nobody", async () => {
    stub([{ at: "searchText", reply: { places: [{ photos: [{ name: "places/a/photos/b" }] }] } }]);
    expect((await findGooglePlace("key", query))?.credit).toBe("Google");
  });
});

describe("sizing Google's photograph", () => {
  const place = { photoName: "places/abc/photos/xyz", credit: "Sara" };

  it("asks for the width given, and hands back an address with no key in it", async () => {
    const calls = stub([googleMedia]);
    const photo = await googlePhoto("key", place, 400);
    expect(photo).toEqual({ url: "https://lh3.example/photo", credit: "Sara", creditUrl: undefined, source: "google" });
    expect(calls[0]!.url).toContain("maxWidthPx=400");
    expect(calls[0]!.url).toContain("skipHttpRedirect=true");
    expect(photo!.url).not.toContain("key");
  });

  it("says there is none when Google hands back no address", async () => {
    stub([{ at: "/media", reply: {} }]);
    expect(await googlePhoto("key", place, 900)).toBeUndefined();
  });
});

describe("finding a place on Wikipedia", () => {
  it("reads whatever article stands at the point and carries a picture", async () => {
    const calls = stub([wikiSearch]);
    expect(await findWikiPlace(query)).toEqual({
      site: "https://en.wikipedia.org",
      title: "Marché des Enfants Rouges",
      file: "Marche.jpg",
    });
    expect(calls[0]!.url).toContain("generator=geosearch");
    expect(calls[0]!.url).toContain("ggscoord=48.8629%7C2.3626");
  });

  it("reads the Arabic Wikipedia for a trip being read in Arabic", async () => {
    const calls = stub([wikiSearch]);
    expect((await findWikiPlace({ ...query, language: "ar" }))?.site).toBe("https://ar.wikipedia.org");
    expect(calls[0]!.url).toContain("https://ar.wikipedia.org/");
  });

  it("says there is none where no article nearby carries a picture", async () => {
    stub([{ at: "geosearch", reply: { query: { pages: [{ title: "No picture" }] } } }]);
    expect(await findWikiPlace(query)).toBeUndefined();
  });

  it("says there is none where nothing stands at the point at all", async () => {
    stub([{ at: "geosearch", reply: { batchcomplete: "" } }]);
    expect(await findWikiPlace(query)).toBeUndefined();
  });
});

describe("sizing Wikipedia's picture", () => {
  const place = { site: "https://en.wikipedia.org", title: "Marché des Enfants Rouges", file: "Marche.jpg" };

  it("asks for the thumbnail and its credit together, in one request", async () => {
    const calls = stub([wikiFile]);
    const photo = await wikiPhoto(place, 1400);
    expect(photo?.url).toBe("https://upload.example/900px-Marche.jpg");
    expect(photo?.credit).toBe("Someone · CC BY-SA 4.0");
    expect(photo?.creditUrl).toContain("en.wikipedia.org/wiki/March");
    expect(photo?.source).toBe("wikimedia");
    expect(calls).toHaveLength(1);
    expect(calls[0]!.url).toContain("iiurlwidth=1400");
  });

  it("falls back to the picture itself where there is no thumbnail", async () => {
    stub([{ at: "imageinfo", reply: { query: { pages: [{ imageinfo: [{ url: "https://upload.example/full.jpg" }] }] } } }]);
    expect((await wikiPhoto(place, 400))?.url).toBe("https://upload.example/full.jpg");
  });

  it("still shows a photograph whose credit cannot be read", async () => {
    stub([{
      at: "imageinfo",
      reply: { query: { pages: [{ imageinfo: [{ thumburl: "https://upload.example/t.jpg" }] }] } },
    }]);
    expect((await wikiPhoto(place, 400))?.credit).toBe("Wikimedia Commons");
  });
});

describe("asking both sources at once", () => {
  it("shows Google's and keeps Wikimedia's in reserve", async () => {
    stub([googleSearch, googleMedia, wikiSearch, wikiFile]);
    const found = await findPhotos("key", query, 400);
    expect(found.photo?.source).toBe("google");
    expect(found.alternate?.source).toBe("wikimedia");
  });

  it("asks the two together, not one after the other", async () => {
    // Each source answers after its own wait. End to end they would take both
    // waits; together they take the longer one.
    vi.stubGlobal("fetch", (url: string) =>
      new Promise((resolve) =>
        setTimeout(
          () => resolve(Response.json(url.includes("google") ? googleSearch.reply : wikiSearch.reply)),
          60,
        )));
    const started = Date.now();
    await findPlace("key", query);
    expect(Date.now() - started).toBeLessThan(160);
  });

  it("shows Wikimedia's when Google knows no photograph", async () => {
    stub([{ at: "searchText", reply: { places: [] } }, wikiSearch, wikiFile]);
    const found = await findPhotos("key", query, 900);
    expect(found.photo?.source).toBe("wikimedia");
    // Nothing is held in reserve behind the one being shown.
    expect(found.alternate).toBeUndefined();
  });

  it("shows Wikimedia's when Google will not answer at all", async () => {
    stub([{ at: "searchText", reply: new Response("", { status: 500 }) }, wikiSearch, wikiFile]);
    expect((await findPhotos("key", query, 900)).photo?.source).toBe("wikimedia");
  });

  it("asks Google nothing with no key", async () => {
    const calls = stub([wikiSearch, wikiFile]);
    expect((await findPhotos(undefined, query, 900)).photo?.source).toBe("wikimedia");
    expect(calls.every((call) => !call.url.includes("googleapis"))).toBe(true);
  });

  it("gives back nothing, rather than failing, when neither has one", async () => {
    stub([{ at: "searchText", reply: { places: [] } }, { at: "geosearch", reply: { query: { pages: [] } } }]);
    expect(await findPhotos("key", query, 900)).toEqual({ photo: undefined });
  });

  it("sizes a place it was handed without searching for it again", async () => {
    const calls = stub([googleMedia, wikiFile]);
    const place = {
      google: { photoName: "places/abc/photos/xyz", credit: "Sara" },
      wiki: { site: "https://en.wikipedia.org", title: "Marché", file: "Marche.jpg" },
    };
    const { sizePhotos } = await import("../photos");
    const found = await sizePhotos("key", place, 1400);
    expect(found.photo?.source).toBe("google");
    expect(found.alternate?.source).toBe("wikimedia");
    expect(calls.every((call) => !call.url.includes("searchText") && !call.url.includes("geosearch"))).toBe(true);
  });
});
