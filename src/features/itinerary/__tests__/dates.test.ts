import { describe, expect, it } from "vitest";
import { dayLabels, tripDates } from "../schedule";
import type { Trip } from "@/types/journey";

const trip = (days: number, startDate?: string): Trip => ({
  source: "ai", language: "ar", city: "", country: "", note: "", startDate,
  days: Array.from({ length: days }, (_, i) => ({ title: `${i}`, spotIds: [] })),
  spots: [],
});

describe("the dates of a trip", () => {
  it("says nothing when the trip has no dates", () => {
    expect(tripDates(trip(3), "ar")).toBeUndefined();
  });

  it("gives a single day on its own", () => {
    expect(tripDates(trip(1, "2026-05-14"), "en-US")).toBe("May 14");
    expect(tripDates(trip(1, "2026-05-14"), "ar")).toBe("14 مايو");
  });

  // Joining "14 مايو" to "16" by hand once read "14 مايو–16": a month with a
  // number after it, which is not a date in any language.
  it("puts a range in the order the language reads it", () => {
    expect(tripDates(trip(3, "2026-05-14"), "en-US")).toMatch(/^May 14\s*[–-]\s*16$/);
    expect(tripDates(trip(3, "2026-05-14"), "ar")).toBe("14–16 مايو");
  });

  it("names both months when a trip crosses one", () => {
    const arabic = tripDates(trip(20, "2026-05-14"), "ar")!;
    expect(arabic).toContain("مايو");
    expect(arabic).toContain("يونيو");
    expect(tripDates(trip(20, "2026-05-14"), "en-US")).toMatch(/May.*Jun/);
  });

  it("counts the days from the first, not from today", () => {
    expect(dayLabels(trip(3, "2026-05-14"), 2, "en-US")?.date).toMatch(/16/);
  });
});
