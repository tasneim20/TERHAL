export type Layer = "food" | "nature" | "history" | "activity";

export interface Spot {
  id: string;
  layer: Layer;
  name: string;
  area: string;
  time: string;
  /** Recommended visit length, in minutes. */
  duration: number;
  description: string;
  reason: string;
  /** Shorter itinerary text. Falls back to `description`. */
  summary?: string;
  tip?: string;
  lat: number;
  lng: number;
}

export interface TripDay {
  title: string;
  spotIds: string[];
}

export interface Trip {
  source: "sample" | "ai";
  /** The language its own words are in. Trips saved before this carry none. */
  language?: string;
  city: string;
  country: string;
  note: string;
  /** YYYY-MM-DD */
  startDate?: string;
  days: TripDay[];
  spots: Spot[];
}

export type Pace = "relaxed" | "balanced" | "full";

export interface TripRequest {
  destination: string;
  /** The language the trip is written in: "en" or "ar". */
  language: string;
  days: number;
  pace: Pace;
  startDate?: string;
  interests: string[];
  description: string;
}
