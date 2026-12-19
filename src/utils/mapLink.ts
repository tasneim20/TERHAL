import type { Spot } from "@/types/journey";

export function mapLink(spot: Spot) {
  return `https://www.openstreetmap.org/search?query=${encodeURIComponent(`${spot.name}, Paris`)}`;
}
