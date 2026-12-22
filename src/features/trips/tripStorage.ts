import type { Plan } from "@/features/itinerary/schedule";
import { layers } from "@/features/destinations/catalog";
import type { Spot, Trip } from "@/types/journey";

const STORAGE_KEY = "terhal.journey.v1";

export interface SavedJourney {
  trip: Trip;
  plan: Plan;
  selectedId: string;
}

function isSpot(value: Partial<Spot> | null): value is Spot {
  return Boolean(value) && layers.includes(value!.layer!)
    && [value!.id, value!.name, value!.area, value!.time, value!.duration, value!.description, value!.reason]
      .every((item) => typeof item === "string")
    && [value!.x, value!.y].every(Number.isFinite);
}

/** Checks trips that come from outside the bundle: the API or browser storage. */
export function isTrip(value: unknown): value is Trip {
  const trip = value as Trip | null;
  if (!trip || typeof trip !== "object") return false;
  if (![trip.city, trip.country, trip.note].every((item) => typeof item === "string")) return false;
  if (!Array.isArray(trip.spots) || !trip.spots.length || !trip.spots.every(isSpot)) return false;
  const ids = new Set(trip.spots.map(({ id }) => id));
  return Array.isArray(trip.days) && trip.days.length > 0 && trip.days.every((day) =>
    typeof day?.title === "string" && Array.isArray(day.spotIds) && day.spotIds.every((id) => ids.has(id)));
}

export function loadJourney(): SavedJourney | undefined {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? "null") as SavedJourney | null;
    if (!saved || !isTrip(saved.trip)) return undefined;
    const ids = new Set(saved.trip.spots.map(({ id }) => id));
    const validPlan = Array.isArray(saved.plan) && saved.plan.length === saved.trip.days.length
      && saved.plan.every((day) => Array.isArray(day) && day.every((id) => ids.has(id)));
    return validPlan ? saved : undefined;
  } catch {
    return undefined;
  }
}

export function saveJourney(journey: SavedJourney) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(journey));
  } catch {
    // Storage can be blocked or full. The trip still works until the tab closes.
  }
}
