import { apiRequest } from "./api";
import type { Spot } from "@/types/journey";

export interface SpotPhoto {
  url: string;
  /** Who took it. Both sources require it to be shown beside the photograph. */
  credit: string;
  creditUrl?: string;
  source: "google" | "wikimedia";
}

/**
 * What has already been looked up, by stop and language. `null` is a stop
 * looked up and found to have no photograph, which is worth remembering: the
 * itinerary, the map card and the details page all ask about the same stops.
 */
const found = new Map<string, SpotPhoto | null>();
/** Lookups still in the air, so three cards of one stop make one request. */
const asking = new Map<string, Promise<SpotPhoto | null>>();

function readPhoto(value: unknown): SpotPhoto | null {
  const photo = value as Partial<SpotPhoto> | null | undefined;
  if (!photo || typeof photo.url !== "string" || !/^https:\/\//.test(photo.url)) return null;
  return {
    url: photo.url,
    credit: typeof photo.credit === "string" ? photo.credit : "",
    creditUrl: typeof photo.creditUrl === "string" ? photo.creditUrl : undefined,
    source: photo.source === "google" ? "google" : "wikimedia",
  };
}

/**
 * A photograph of the place, or null where there is none. Never throws: the
 * card has artwork to fall back on, and a missing photograph is not a failure
 * worth telling the reader about.
 */
export function loadSpotPhoto(spot: Spot, city: string, language: string): Promise<SpotPhoto | null> {
  const key = `${language}|${spot.id}|${spot.name}`;
  const held = found.get(key);
  if (held !== undefined) return Promise.resolve(held);
  const already = asking.get(key);
  if (already) return already;

  const request = apiRequest<{ photo?: unknown } | null>("POST", "/places/photo", {
    name: spot.name,
    city,
    lat: spot.lat,
    lng: spot.lng,
    language,
  })
    .then((result) => readPhoto(result?.photo))
    .catch(() => null)
    .then((photo) => {
      found.set(key, photo);
      asking.delete(key);
      return photo;
    });
  asking.set(key, request);
  return request;
}
