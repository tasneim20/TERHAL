import type { Trip } from "@/types/journey";

/** The itinerary as the assistant endpoint reads it, flat and with day numbers. */
export interface AssistantTrip {
  city: string;
  country: string;
  dayTitles: string[];
  stops: {
    id: string;
    name: string;
    area: string;
    layer: string;
    time: string;
    /** Which day of the trip this stop falls on, counting from 1. */
    day: number;
    description: string;
    reason: string;
    tip: string;
  }[];
}

/**
 * Flattens the open trip for the assistant, which runs on a server that holds
 * no trips: the browser is where they live, so the plan travels with the
 * question. Stops are sent in visiting order, each carrying its day, so the
 * companion can answer about the day around a stop and not only the stop.
 */
export function toAssistantTrip(trip: Trip): AssistantTrip {
  const byId = new Map(trip.spots.map((spot) => [spot.id, spot]));
  return {
    city: trip.city,
    country: trip.country,
    dayTitles: trip.days.map((day) => day.title),
    stops: trip.days.flatMap((day, index) =>
      day.spotIds
        .map((id) => byId.get(id))
        .filter((spot) => spot !== undefined)
        .map((spot) => ({
          id: spot.id,
          name: spot.name,
          area: spot.area,
          layer: spot.layer,
          time: spot.time,
          day: index + 1,
          description: spot.summary || spot.description,
          reason: spot.reason,
          tip: spot.tip ?? "",
        })),
    ),
  };
}
