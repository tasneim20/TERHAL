import type { Plan } from "@/features/itinerary/schedule";
import { layers } from "@/features/destinations/catalog";
import type { Spot, Trip } from "@/types/journey";

const LIBRARY_KEY = "terhal.trips.v1";
/** The single trip saved by earlier versions, imported once into the library. */
const SINGLE_TRIP_KEY = "terhal.journey.v1";
/** Browser storage is small, so the oldest trips drop off beyond this. */
export const MAX_SAVED_TRIPS = 20;

export interface SavedJourney {
  trip: Trip;
  plan: Plan;
  selectedId: string;
}

/** One trip in the library: the journey, plus how it is listed and found again. */
export interface SavedTrip extends SavedJourney {
  id: string;
  /** Epoch milliseconds of when the trip was planned. */
  savedAt: number;
  /** A name the traveler gave this trip, in place of the city. */
  name?: string;
}

export interface TripLibrary {
  trips: SavedTrip[];
  currentId: string;
}

export function newTripId() {
  return (
    globalThis.crypto?.randomUUID?.() ?? `t${Date.now()}-${Math.random().toString(36).slice(2, 8)}`
  );
}

function isSpot(value: Partial<Spot> | null): value is Spot {
  return (
    Boolean(value) &&
    layers.includes(value!.layer!) &&
    [
      value!.id,
      value!.name,
      value!.area,
      value!.time,
      value!.description,
      value!.reason,
    ].every((item) => typeof item === "string") &&
    [value!.lat, value!.lng, value!.duration].every(Number.isFinite) &&
    Math.abs(value!.lat!) <= 90 &&
    Math.abs(value!.lng!) <= 180
  );
}

/** Checks trips that come from outside the bundle: the API or browser storage. */
export function isTrip(value: unknown): value is Trip {
  const trip = value as Trip | null;
  if (!trip || typeof trip !== "object") return false;
  if (![trip.city, trip.country, trip.note].every((item) => typeof item === "string")) return false;
  if (!Array.isArray(trip.spots) || !trip.spots.length || !trip.spots.every(isSpot)) return false;
  const ids = new Set(trip.spots.map(({ id }) => id));
  return (
    Array.isArray(trip.days) &&
    trip.days.length > 0 &&
    trip.days.every(
      (day) =>
        typeof day?.title === "string" &&
        Array.isArray(day.spotIds) &&
        day.spotIds.every((id) => ids.has(id)),
    )
  );
}

/** Checks one stored journey: a valid trip, and a day plan that matches it. */
/**
 * Trips saved before visit lengths were wording-free carry them as "1 hr 15"
 * or "45 min". Read those as minutes rather than dropping the trip.
 */
function migrateDurations(value: unknown) {
  const spots = (value as { trip?: { spots?: unknown } } | null)?.trip?.spots;
  if (!Array.isArray(spots)) return;
  for (const spot of spots as { duration?: unknown }[]) {
    if (typeof spot?.duration !== "string") continue;
    const [, hours, minutes] = /^(?:(\d+) hr ?)?(\d+)?/.exec(spot.duration) ?? [];
    spot.duration = Number(hours ?? 0) * 60 + Number((hours ? minutes : undefined) ?? (hours ? 0 : minutes ?? 60));
  }
}

function readJourney(value: unknown): SavedJourney | undefined {
  migrateDurations(value);
  const saved = value as SavedJourney | null;
  if (!saved || !isTrip(saved.trip)) return undefined;
  const ids = new Set(saved.trip.spots.map(({ id }) => id));
  const planMatches =
    Array.isArray(saved.plan) &&
    saved.plan.length === saved.trip.days.length &&
    saved.plan.every((day) => Array.isArray(day) && day.every((id) => ids.has(id)));
  if (!planMatches) return undefined;
  const selectedId = ids.has(saved.selectedId as string)
    ? saved.selectedId
    : saved.trip.spots[0].id;
  return { trip: saved.trip, plan: saved.plan, selectedId };
}

function readSavedTrip(value: unknown): SavedTrip | undefined {
  const journey = readJourney(value);
  if (!journey) return undefined;
  const { id, savedAt, name } = (value ?? {}) as Partial<SavedTrip>;
  return {
    ...journey,
    id: typeof id === "string" && id ? id : newTripId(),
    savedAt: Number.isFinite(savedAt) ? savedAt! : Date.now(),
    ...(typeof name === "string" && name.trim() && { name: name.trim().slice(0, 60) }),
  };
}

function read(key: string): unknown {
  try {
    return JSON.parse(localStorage.getItem(key) ?? "null");
  } catch {
    return null;
  }
}

/** Every trip saved in this browser, newest first, or undefined when there is none. */
export function loadLibrary(): TripLibrary | undefined {
  const stored = read(LIBRARY_KEY) as Partial<TripLibrary> | null;
  const trips = (Array.isArray(stored?.trips) ? stored.trips : [])
    .map(readSavedTrip)
    .filter((trip): trip is SavedTrip => Boolean(trip))
    .slice(0, MAX_SAVED_TRIPS);
  if (trips.length) {
    const currentId = trips.some(({ id }) => id === stored?.currentId)
      ? stored!.currentId!
      : trips[0].id;
    return { trips, currentId };
  }
  // Nothing in the library yet: carry over the trip saved by an earlier version.
  const single = readSavedTrip(read(SINGLE_TRIP_KEY));
  return single && { trips: [single], currentId: single.id };
}

export function saveLibrary(library: TripLibrary) {
  try {
    localStorage.setItem(LIBRARY_KEY, JSON.stringify(library));
    localStorage.removeItem(SINGLE_TRIP_KEY);
  } catch {
    // Storage can be blocked or full. The trips still work until the tab closes.
  }
}
