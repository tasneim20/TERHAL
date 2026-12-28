import type { Spot, Trip } from "@/types/journey";

/**
 * The stop on Google Maps: searched by name, centred on where it actually
 * stands. The name alone finds a chain's other branch in another city, and the
 * point alone arrives at a pin with no name on it.
 */
export function mapLink(spot: Spot, trip: Trip) {
  const name = encodeURIComponent([spot.name, trip.city].filter(Boolean).join(", "));
  return `https://www.google.com/maps/search/${name}/@${spot.lat},${spot.lng},17z`;
}

/**
 * The same point on Google Earth, seen from about a kilometre up and tilted,
 * which is the view that shows what a place sits in rather than where it is.
 */
export function earthLink(spot: Spot) {
  return `https://earth.google.com/web/@${spot.lat},${spot.lng},0a,1000d,35y,0h,45t,0r`;
}
