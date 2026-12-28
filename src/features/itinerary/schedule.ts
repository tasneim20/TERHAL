import type { Dictionary } from "@/i18n/en";
import type { Layer, Trip } from "@/types/journey";

/** Spot ids for each day, in visiting order. */
export type Plan = string[][];

function minutesOfDay(time: string) {
  const [, hour, minute, half] = /^(\d+):(\d+) (AM|PM)$/.exec(time) ?? [];
  return hour ? (Number(hour) % 12) * 60 + Number(minute) + (half === "PM" ? 720 : 0) : 0;
}

/** Removes a planned stop, or puts it back on its original day (day 1 for extras) by time. */
export function togglePlanStop(trip: Trip, plan: Plan, id: string): Plan {
  if (plan.some((day) => day.includes(id))) return plan.map((day) => day.filter((item) => item !== id));
  const timeOf = (spotId: string) => minutesOfDay(trip.spots.find((spot) => spot.id === spotId)?.time ?? "");
  const home = Math.max(0, trip.days.findIndex((day) => day.spotIds.includes(id)));
  return plan.map((day, index) => {
    if (index !== home) return day;
    const later = day.findIndex((item) => timeOf(item) > timeOf(id));
    return later < 0 ? [...day, id] : [...day.slice(0, later), id, ...day.slice(later)];
  });
}

/** Which day of the plan a stop sits on, counting from 1; 0 when it is on none. */
export function dayOfStop(plan: Plan, id: string) {
  return plan.findIndex((ids) => ids.includes(id)) + 1;
}

/**
 * The stops a reader is looking at: one layer, and one day of it when a day is
 * chosen. Day 0 means every day, and a stop taken out of the itinerary belongs
 * to no day, so it shows under "all days" and under none of them.
 */
export function stopsInView(trip: Trip, plan: Plan, layer: Layer, day: number) {
  return trip.spots.filter(
    (spot) => spot.layer === layer && (!day || dayOfStop(plan, spot.id) === day),
  );
}

export function moveStop(ids: string[], from: number, to: number) {
  if (!ids[from] || !ids[to]) return undefined;
  const next = [...ids];
  [next[from], next[to]] = [next[to], next[from]];
  return next;
}

function dayDate(trip: Trip, index: number) {
  if (!trip.startDate) return undefined;
  const date = new Date(`${trip.startDate}T00:00:00Z`);
  date.setUTCDate(date.getUTCDate() + index);
  return date;
}

function format(date: Date, locale: string, options: Intl.DateTimeFormatOptions) {
  return date.toLocaleDateString(locale, { ...options, timeZone: "UTC" });
}

/** Weekday and date of a zero-based day, or undefined when the trip has no dates. */
export function dayLabels(trip: Trip, index: number, locale: string) {
  const date = dayDate(trip, index);
  return date && {
    weekday: format(date, locale, { weekday: "short" }).toUpperCase(),
    date: format(date, locale, { month: "short", day: "numeric" }).toUpperCase(),
  };
}

export function tripLength(trip: Trip, text: Dictionary) {
  return text.schedule.tripLength(trip.days.length);
}

/**
 * For example "May 14 – 16", or "14–16 مايو", or undefined when the trip has
 * no dates.
 *
 * Each language puts the day, the month and the dash in its own order, so the
 * range is asked for as a range rather than built out of two formatted dates:
 * joining "14 مايو" to "16" by hand reads "14 مايو–16", which is not a date.
 */
export function tripDates(trip: Trip, locale: string) {
  const start = dayDate(trip, 0);
  const end = dayDate(trip, trip.days.length - 1);
  if (!start || !end) return undefined;
  const options: Intl.DateTimeFormatOptions = { month: "short", day: "numeric", timeZone: "UTC" };
  if (trip.days.length === 1) return format(start, locale, options);
  return new Intl.DateTimeFormat(locale, options).formatRange(start, end);
}
