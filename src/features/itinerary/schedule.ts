import type { Dictionary } from "@/i18n/en";
import type { Trip } from "@/types/journey";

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

/** For example "May 14–16", or undefined when the trip has no dates. */
export function tripDates(trip: Trip, locale: string) {
  const start = dayDate(trip, 0);
  const end = dayDate(trip, trip.days.length - 1);
  if (!start || !end) return undefined;
  const first = format(start, locale, { month: "short", day: "numeric" });
  if (trip.days.length === 1) return first;
  const sameMonth = start.getUTCMonth() === end.getUTCMonth();
  const last = format(end, locale, sameMonth ? { day: "numeric" } : { month: "short", day: "numeric" });
  return `${first}–${last}`;
}
