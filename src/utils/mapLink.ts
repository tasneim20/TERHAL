import type { Spot, Trip } from "@/types/journey";

export function mapLink(spot: Spot, trip: Trip) {
  return `https://www.openstreetmap.org/search?query=${encodeURIComponent(`${spot.name}, ${trip.city}`)}`;
}
