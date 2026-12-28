/**
 * A photograph of a real place, for the stop card.
 *
 * Two sources, asked together. Google Places knows almost every place a trip
 * can name, down to a café, and needs a key on an account with billing.
 * Wikimedia knows the landmarks, needs nothing, and is where this falls back
 * to — and where it starts when no key is configured. Neither is required:
 * with no photograph the card keeps the artwork it has always drawn.
 *
 * The key never leaves the server. Google is asked for the photograph's own
 * address rather than the bytes, so the browser loads the image straight from
 * Google with no key in the URL, and the function stays out of the way.
 *
 * Finding the place and sizing its photograph are kept apart on purpose. The
 * search is the expensive half and the answer does not change; the width does,
 * because a card 132 pixels wide and a page 1252 pixels wide should not be
 * loading the same picture. So a place is searched for once and sized as often
 * as it is asked for.
 */

export type Photo = {
  url: string;
  /** Who took it, shown on the photograph, because both sources require it. */
  credit: string;
  creditUrl?: string;
  source: "google" | "wikimedia";
};

export type PhotoQuery = {
  name: string;
  city: string;
  lat: number;
  lng: number;
  /** "ar" or "en": which Wikipedia to read, and which language to ask Google in. */
  language: string;
};

/** What the sources know about a place, before any width is chosen. */
export type Place = {
  google?: { photoName: string; credit: string; creditUrl?: string };
  wiki?: { site: string; title: string; file: string };
};

export type Photos = {
  /** What to show: Google's where there is one, Wikimedia's otherwise. */
  photo?: Photo;
  /** The other one, for a browser whose first photograph will not load. */
  alternate?: Photo;
};

/** How far from the stop a Wikipedia article may sit and still be about it. */
const WIKI_RADIUS_M = 300;
/**
 * Short on purpose. A card that is still waiting is a card showing artwork,
 * and a source that has not answered in this long is not going to be the
 * reason the reader waited.
 */
const TIMEOUT_MS = 3_500;

/** The widths a photograph is ever asked for, so the sizes stay cacheable. */
export const WIDTHS = [400, 900, 1400] as const;

/** The smallest width that still covers what is being filled. */
export function widthFor(wanted: unknown): number {
  const asked = Number(wanted);
  if (!Number.isFinite(asked)) return WIDTHS[1];
  return WIDTHS.find((width) => width >= asked) ?? WIDTHS[WIDTHS.length - 1];
}

async function readJson<T>(url: string, init?: RequestInit): Promise<T | undefined> {
  const response = await fetch(url, { ...init, signal: AbortSignal.timeout(TIMEOUT_MS) });
  if (!response.ok) {
    console.warn(`Photo lookup: ${new URL(url).hostname} responded with HTTP ${response.status}`);
    return undefined;
  }
  return await response.json() as T;
}

type SearchResult = {
  places?: {
    photos?: { name?: string; authorAttributions?: { displayName?: string; uri?: string }[] }[];
  }[];
};

/** Google Places: the place nearest this name and point, and its first photograph. */
export async function findGooglePlace(key: string, query: PhotoQuery): Promise<Place["google"]> {
  const found = await readJson<SearchResult>("https://places.googleapis.com/v1/places:searchText", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "X-Goog-Api-Key": key,
      "X-Goog-FieldMask": "places.photos",
    },
    body: JSON.stringify({
      textQuery: [query.name, query.city].filter(Boolean).join(", "),
      // The name alone finds a chain's other branch in another country; the
      // point says which one the trip means.
      locationBias: { circle: { center: { latitude: query.lat, longitude: query.lng }, radius: 1_000 } },
      maxResultCount: 1,
      languageCode: query.language,
    }),
  });

  const photo = found?.places?.[0]?.photos?.[0];
  if (!photo?.name) return undefined;
  const author = photo.authorAttributions?.[0];
  return { photoName: photo.name, credit: author?.displayName || "Google", creditUrl: author?.uri };
}

/** The address of that photograph at this width, signed and short-lived. */
export async function googlePhoto(
  key: string,
  place: NonNullable<Place["google"]>,
  width: number,
): Promise<Photo | undefined> {
  const media = await readJson<{ photoUri?: string }>(
    `https://places.googleapis.com/v1/${place.photoName}/media`
      + `?maxWidthPx=${width}&skipHttpRedirect=true&key=${encodeURIComponent(key)}`,
  );
  if (!media?.photoUri) return undefined;
  return { url: media.photoUri, credit: place.credit, creditUrl: place.creditUrl, source: "google" };
}

type WikiResult = { query?: { pages?: Record<string, { title?: string; pageimage?: string }> } };

type FileResult = {
  query?: {
    pages?: Record<string, {
      imageinfo?: { thumburl?: string; url?: string; extmetadata?: Record<string, { value?: string }> }[];
    }>;
  };
};

/** Strips the markup Commons stores its credit lines in. */
function plainText(value: string | undefined) {
  return value?.replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim().slice(0, 120);
}

const wikiSite = (language: string) => `https://${language === "ar" ? "ar" : "en"}.wikipedia.org`;

/**
 * Wikipedia: the article written about whatever stands at this point, and the
 * picture at the top of it. Searched by place rather than by name, because the
 * trip's name for somewhere is not always the article's.
 */
export async function findWikiPlace(query: PhotoQuery): Promise<Place["wiki"]> {
  const site = wikiSite(query.language);
  const search = new URLSearchParams({
    action: "query",
    format: "json",
    formatversion: "1",
    generator: "geosearch",
    ggscoord: `${query.lat}|${query.lng}`,
    ggsradius: String(WIKI_RADIUS_M),
    ggslimit: "5",
    prop: "pageimages",
    piprop: "name",
  });
  const found = await readJson<WikiResult>(`${site}/w/api.php?${search}`);
  const page = Object.values(found?.query?.pages ?? {}).find((entry) => entry.pageimage);
  if (!page?.pageimage) return undefined;
  return { site, title: page.title ?? "", file: page.pageimage };
}

/**
 * That picture at this width, with who made it and under what licence, which
 * is what the licence asks to be shown. One request for both.
 */
export async function wikiPhoto(place: NonNullable<Place["wiki"]>, width: number): Promise<Photo | undefined> {
  const found = await readJson<FileResult>(`${place.site}/w/api.php?${new URLSearchParams({
    action: "query",
    format: "json",
    formatversion: "1",
    titles: `File:${place.file}`,
    prop: "imageinfo",
    iiprop: "url|extmetadata",
    iiurlwidth: String(width),
  })}`);
  const info = Object.values(found?.query?.pages ?? {})[0]?.imageinfo?.[0];
  const url = info?.thumburl || info?.url;
  if (!url) return undefined;
  const author = plainText(info?.extmetadata?.Artist?.value);
  const licence = plainText(info?.extmetadata?.LicenseShortName?.value);
  return {
    url,
    credit: [author, licence].filter(Boolean).join(" · ") || "Wikimedia Commons",
    creditUrl: place.title ? `${place.site}/wiki/${encodeURIComponent(place.title)}` : undefined,
    source: "wikimedia",
  };
}

const quietly = <T>(what: string, run: Promise<T | undefined>) =>
  run.catch((error) => {
    console.warn(`${what} photo lookup failed`, error);
    return undefined;
  });

/**
 * Where a place's photographs are, from both sources at once.
 *
 * Asking Google first and Wikimedia only on its answer put two round trips end
 * to end for every place Google does not know, which is exactly the place the
 * reader waits longest for. Together they cost the slower of the two, and the
 * Wikimedia one is free either way.
 */
export async function findPlace(key: string | undefined, query: PhotoQuery): Promise<Place> {
  const [google, wiki] = await Promise.all([
    key ? quietly("Google Places", findGooglePlace(key, query)) : undefined,
    quietly("Wikimedia", findWikiPlace(query)),
  ]);
  return { google, wiki };
}

/**
 * Both photographs at this width. Both are sent back: a signed address can
 * expire between being handed over and being loaded, and a browser holding the
 * other one already can put a photograph up without asking again.
 */
export async function sizePhotos(
  key: string | undefined,
  place: Place,
  width: number,
): Promise<Photos> {
  const [google, wiki] = await Promise.all([
    key && place.google ? quietly("Google Places", googlePhoto(key, place.google, width)) : undefined,
    place.wiki ? quietly("Wikimedia", wikiPhoto(place.wiki, width)) : undefined,
  ]);
  return google ? { photo: google, alternate: wiki } : { photo: wiki };
}

/** The whole way through, for a place nothing is remembered about. */
export async function findPhotos(
  key: string | undefined,
  query: PhotoQuery,
  width: number = WIDTHS[1],
): Promise<Photos> {
  return await sizePhotos(key, await findPlace(key, query), width);
}
