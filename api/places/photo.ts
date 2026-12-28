import { cleanText, createRateLimiter, send, sendError, type RequestLike, type ResponseLike } from "../_lib/http.js";
import { findPlace, sizePhotos, widthFor, type Photos, type Place } from "../_lib/photos.js";

/** A trip can hold thirty stops, and a reader may open all of them. */
const withinRateLimit = createRateLimiter(120);

/**
 * How long an answer is kept.
 *
 * Where a place's photographs are does not change, and finding out is the
 * expensive half, so it is held for a day. The addresses themselves are a
 * different matter: Google signs them and they expire, so they are held for
 * less than they last. A stop with no photograph is remembered too, briefly,
 * so a trip through a town neither source knows does not ask again at every
 * stop.
 */
const PLACE_TTL_MS = 24 * 3_600_000;
const TTL_MS = { google: 20 * 60_000, wikimedia: 12 * 3_600_000, none: 60_000 };
const CACHE_LIMIT = 300;

const places = new Map<string, { place: Place; until: number }>();
const sized = new Map<string, { found: Photos; until: number }>();

function remember<T>(cache: Map<string, T>, key: string, value: T) {
  if (cache.size >= CACHE_LIMIT) {
    const oldest = cache.keys().next().value;
    if (oldest !== undefined) cache.delete(oldest);
  }
  cache.set(key, value);
}

const answer = (res: ResponseLike, found: Photos) =>
  send(res, 200, { photo: found.photo ?? null, alternate: found.alternate ?? null });

export default async function handler(req: RequestLike, res: ResponseLike) {
  // Held by us rather than by the browser: a signed address that expires would
  // outlive its use in a shared cache and be served after it stopped working.
  res.setHeader?.("Cache-Control", "no-store");
  if (req.method !== "POST") return sendError(res, 405, "method_not_allowed", "Method not allowed.");

  const body = req.body as Record<string, unknown> | undefined;
  const name = cleanText(body?.name, 120);
  const lat = Number(body?.lat);
  const lng = Number(body?.lng);
  if (!name || !Number.isFinite(lat) || !Number.isFinite(lng) || Math.abs(lat) > 90 || Math.abs(lng) > 180) {
    return sendError(res, 400, "bad_place", "Tell us which place, and where it is.");
  }
  if (!withinRateLimit(req)) {
    return sendError(res, 429, "photo_rate_limited", "Please wait a few minutes before loading more photos.");
  }

  const language = cleanText(body?.language, 5) === "ar" ? "ar" : "en";
  const query = { name, city: cleanText(body?.city, 80), lat, lng, language };
  const width = widthFor(body?.width);
  const key = `${language}|${lat.toFixed(4)}|${lng.toFixed(4)}|${name.toLowerCase()}`;

  const atWidth = sized.get(`${key}|${width}`);
  if (atWidth && atWidth.until > Date.now()) return answer(res, atWidth.found);

  const apiKey = process.env.GOOGLE_MAPS_API_KEY;
  try {
    const held = places.get(key);
    let place: Place;
    if (held && held.until > Date.now()) {
      place = held.place;
    } else {
      place = await findPlace(apiKey, query);
      remember(places, key, { place, until: Date.now() + PLACE_TTL_MS });
    }

    const found = await sizePhotos(apiKey, place, width);
    remember(sized, `${key}|${width}`, {
      found,
      until: Date.now() + TTL_MS[found.photo?.source ?? "none"],
    });
    return answer(res, found);
  } catch (error) {
    console.error("Photo lookup failed", error);
    // The card draws its artwork when there is no photograph, so a failure
    // here is not something the reader needs told.
    return answer(res, {});
  }
}
