import { apiRequest } from "./api";
import type { Spot } from "@/types/journey";

export interface SpotPhoto {
  url: string;
  /** Who took it. Both sources require it to be shown beside the photograph. */
  credit: string;
  creditUrl?: string;
  source: "google" | "wikimedia";
}

export interface SpotPhotos {
  photo?: SpotPhoto;
  /** The other source's, ready for a photograph that will not load. */
  alternate?: SpotPhoto;
}

/**
 * How long a remembered answer is worth showing. Google hands out addresses
 * that are signed and expire; Wikimedia's do not change. A stop with no
 * photograph is remembered briefly too, so a town neither source knows is not
 * asked about again the moment the page is opened.
 */
const KEEP_MS = { google: 15 * 60_000, wikimedia: 12 * 3_600_000, none: 5 * 60_000 };
/** The widths the server will size a photograph to; see `api/_lib/photos.ts`. */
const WIDTHS = [1400, 900, 400];
const STORE = "terhal.photos";
const STORE_LIMIT = 120;

/** What has been looked up this session, by stop and language. */
const found = new Map<string, SpotPhotos>();
/** Lookups still in the air, so three cards of one stop make one request. */
const asking = new Map<string, Promise<SpotPhotos>>();

function readPhoto(value: unknown): SpotPhoto | undefined {
  const photo = value as Partial<SpotPhoto> | null | undefined;
  if (!photo || typeof photo.url !== "string" || !photo.url.startsWith("https://")) return undefined;
  return {
    url: photo.url,
    credit: typeof photo.credit === "string" ? photo.credit : "",
    creditUrl: typeof photo.creditUrl === "string" ? photo.creditUrl : undefined,
    source: photo.source === "google" ? "google" : "wikimedia",
  };
}

type Kept = Record<string, { found: SpotPhotos; until: number }>;

/**
 * Last visit's answers, so a trip opened again shows its photographs at once
 * rather than after a round trip. Anything stale, or written by an older
 * version of this, is dropped on the way in.
 */
function readStore(): Kept {
  try {
    const kept = JSON.parse(localStorage.getItem(STORE) ?? "{}") as Kept;
    const now = Date.now();
    return Object.fromEntries(
      Object.entries(kept).filter(([, entry]) => entry && typeof entry.until === "number" && entry.until > now),
    );
  } catch {
    return {};
  }
}

function keep(key: string, result: SpotPhotos) {
  try {
    const kept = readStore();
    kept[key] = { found: result, until: Date.now() + KEEP_MS[result.photo?.source ?? "none"] };
    const entries = Object.entries(kept).slice(-STORE_LIMIT);
    localStorage.setItem(STORE, JSON.stringify(Object.fromEntries(entries)));
  } catch {
    // A full or closed store is no reason for a card to lose its photograph.
  }
}

const keyOf = (spot: Spot, language: string, width: number) =>
  `${language}|${width}|${spot.id}|${spot.name}`;

/**
 * How wide a photograph has to be to fill this box on this screen. The widths
 * are a short list on purpose: a size nobody else asks for is a size cached
 * for nobody else.
 */
export function photoWidth(box: "card" | "hero"): number {
  const dense = typeof devicePixelRatio === "number" && devicePixelRatio > 1;
  if (box === "card") return 400;
  const wide = typeof innerWidth === "number" && innerWidth > 700;
  return wide || dense ? 1400 : 900;
}

/**
 * The photographs of a place, and nothing thrown if there are none: the card
 * has artwork to fall back on, and a missing photograph is not a failure worth
 * telling the reader about.
 */
export function loadSpotPhotos(
  spot: Spot,
  city: string,
  language: string,
  width: number,
): Promise<SpotPhotos> {
  const key = keyOf(spot, language, width);
  const held = found.get(key);
  if (held) return Promise.resolve(held);
  const already = asking.get(key);
  if (already) return already;

  const kept = readStore()[key];
  if (kept) {
    found.set(key, kept.found);
    return Promise.resolve(kept.found);
  }

  const request = apiRequest<{ photo?: unknown; alternate?: unknown } | null>("POST", "/places/photo", {
    name: spot.name,
    city,
    lat: spot.lat,
    lng: spot.lng,
    language,
    width,
  })
    .then((result) => ({ photo: readPhoto(result?.photo), alternate: readPhoto(result?.alternate) }))
    .catch(() => ({}) as SpotPhotos)
    .then((result) => {
      found.set(key, result);
      asking.delete(key);
      keep(key, result);
      return result;
    });
  asking.set(key, request);
  return request;
}

/**
 * What is already known, with nothing asked and nothing waited for. A card
 * takes a wider photograph than it needs over waiting for its own size, so a
 * stop opened in the page draws at once on the card too.
 */
export function spotPhotosAtHand(spot: Spot, language: string, width: number): SpotPhotos | undefined {
  const kept = readStore();
  for (const size of [width, ...WIDTHS].filter((one, at, all) => all.indexOf(one) === at)) {
    const key = keyOf(spot, language, size);
    const held = found.get(key) ?? kept[key]?.found;
    if (held?.photo) return held;
  }
  return undefined;
}
