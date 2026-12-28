/**
 * A photograph of a real place, for the stop card.
 *
 * Two sources, in order. Google Places knows almost every place a trip can
 * name, down to a café, and needs a key on an account with billing. Wikimedia
 * knows the landmarks, needs nothing, and is where this falls back to — and
 * where it starts when no key is configured. Neither is required: with no
 * photograph the card keeps the artwork it has always drawn.
 *
 * The key never leaves the server. Google is asked for the photograph's own
 * address rather than the bytes, so the browser loads the image straight from
 * Google with no key in the URL, and the function stays out of the way.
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

const WIDTH = 900;
/** How far from the stop a Wikipedia article may sit and still be about it. */
const WIKI_RADIUS_M = 300;
/**
 * Short on purpose. A card that is still waiting is a card showing artwork,
 * and a source that has not answered in this long is not going to be the
 * reason the reader waited.
 */
const TIMEOUT_MS = 3_500;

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
export async function findGooglePhoto(key: string, query: PhotoQuery): Promise<Photo | undefined> {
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
  const media = await readJson<{ photoUri?: string }>(
    `https://places.googleapis.com/v1/${photo.name}/media`
      + `?maxWidthPx=${WIDTH}&skipHttpRedirect=true&key=${encodeURIComponent(key)}`,
  );
  if (!media?.photoUri) return undefined;
  const author = photo.authorAttributions?.[0];
  return {
    url: media.photoUri,
    credit: author?.displayName || "Google",
    creditUrl: author?.uri,
    source: "google",
  };
}

type WikiResult = {
  query?: {
    pages?: Record<string, {
      title?: string;
      thumbnail?: { source?: string };
      pageimage?: string;
    }>;
  };
};

type FileResult = {
  query?: {
    pages?: Record<string, {
      imageinfo?: { extmetadata?: Record<string, { value?: string }> }[];
    }>;
  };
};

/** Strips the markup Commons stores its credit lines in. */
function plainText(value: string | undefined) {
  return value?.replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim().slice(0, 120);
}

/**
 * Wikipedia: the article written about whatever stands at this point, and the
 * picture at the top of it. Searched by place rather than by name, because the
 * trip's name for somewhere is not always the article's.
 */
export async function findWikiPhoto(query: PhotoQuery): Promise<Photo | undefined> {
  const site = `https://${query.language === "ar" ? "ar" : "en"}.wikipedia.org/w/api.php`;
  const search = new URLSearchParams({
    action: "query",
    format: "json",
    formatversion: "1",
    generator: "geosearch",
    ggscoord: `${query.lat}|${query.lng}`,
    ggsradius: String(WIKI_RADIUS_M),
    ggslimit: "5",
    prop: "pageimages",
    piprop: "thumbnail|name",
    pithumbsize: String(WIDTH),
  });
  const found = await readJson<WikiResult>(`${site}?${search}`);
  const page = Object.values(found?.query?.pages ?? {}).find((entry) => entry.thumbnail?.source);
  if (!page?.thumbnail?.source) return undefined;

  // The picture's own page carries who made it and under what licence, which
  // is what the licence asks to be shown.
  const credit = page.pageimage
    ? await readJson<FileResult>(`${site}?${new URLSearchParams({
      action: "query",
      format: "json",
      formatversion: "1",
      titles: `File:${page.pageimage}`,
      prop: "imageinfo",
      iiprop: "extmetadata",
    })}`)
    : undefined;
  const meta = Object.values(credit?.query?.pages ?? {})[0]?.imageinfo?.[0]?.extmetadata;
  const author = plainText(meta?.Artist?.value);
  const licence = plainText(meta?.LicenseShortName?.value);

  return {
    url: page.thumbnail.source,
    credit: [author, licence].filter(Boolean).join(" · ") || "Wikimedia Commons",
    creditUrl: page.title
      ? `https://${query.language === "ar" ? "ar" : "en"}.wikipedia.org/wiki/${encodeURIComponent(page.title)}`
      : undefined,
    source: "wikimedia",
  };
}

export type Photos = {
  /** What to show: Google's where there is one, Wikimedia's otherwise. */
  photo?: Photo;
  /** The other one, for a browser whose first photograph will not load. */
  alternate?: Photo;
};

/**
 * Both sources at once, rather than one and then the other.
 *
 * Asking Google first and Wikimedia only on its answer put two round trips end
 * to end for every place Google does not know, which is exactly the place the
 * reader waits longest for. Together they cost the slower of the two, and the
 * Wikimedia one is free either way.
 *
 * Both are sent back. A signed address can expire between being handed over
 * and being loaded, and a browser holding the other one already can put a
 * photograph up without asking again.
 */
export async function findPhotos(key: string | undefined, query: PhotoQuery): Promise<Photos> {
  const [google, wiki] = await Promise.all([
    key
      ? findGooglePhoto(key, query).catch((error) => {
        console.warn("Google Places photo lookup failed", error);
        return undefined;
      })
      : undefined,
    findWikiPhoto(query).catch((error) => {
      console.warn("Wikimedia photo lookup failed", error);
      return undefined;
    }),
  ]);
  return google ? { photo: google, alternate: wiki } : { photo: wiki };
}
