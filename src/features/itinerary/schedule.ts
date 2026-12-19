import { allSpots, findLayer, findSpot } from "@/features/destinations/catalog";
import { initialStops, sampleDays } from "@/features/trips/sampleTrip";

export function getOrderedStops(day: number, saved: string[], order: string[] = []) {
  const currentDay = sampleDays[day - 1];
  const dayStops = currentDay.stops.flatMap((stop) => {
    const spot = allSpots.find(({ name }) => name === stop[1]);
    return spot && saved.includes(spot.id) ? [{ spot, stop }] : [];
  });
  if (day === 1) {
    for (const id of saved.filter((value) => !initialStops.includes(value))) {
      const spot = findSpot(id);
      if (spot) dayStops.push({ spot, stop: [spot.time, spot.name, spot.description, spot.duration, findLayer(spot)] });
    }
  }
  const orderedStops = order.flatMap((id) => dayStops.filter(({ spot }) => spot.id === id));
  orderedStops.push(...dayStops.filter(({ spot }) => !order.includes(spot.id)));
  return orderedStops;
}

export function moveStop(ids: string[], from: number, to: number) {
  if (!ids[from] || !ids[to]) return undefined;
  const next = [...ids];
  [next[from], next[to]] = [next[to], next[from]];
  return next;
}
