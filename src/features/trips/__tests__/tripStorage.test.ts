// @vitest-environment jsdom
import { beforeEach, describe, expect, it } from "vitest";
import { isTrip, loadLibrary, MAX_SAVED_TRIPS, saveLibrary } from "../tripStorage";
import type { TripLibrary } from "../tripStorage";

/** Fixtures stay loosely typed: these functions read whatever the browser held. */
type Loose = Record<string, unknown>;
const library = (over: Loose): TripLibrary => over as unknown as TripLibrary;

const spot = (over: Loose = {}): Loose => ({
  id: "s1", layer: "food", name: "هاشم", area: "وسط البلد", time: "9:00 AM",
  duration: 45, description: "وصف", reason: "سبب", lat: 31.95, lng: 35.92, ...over,
});
const trip = (over: Loose = {}): Loose => ({
  source: "ai", language: "ar", city: "عمّان", country: "الأردن", note: "",
  days: [{ title: "اليوم الأول", spotIds: ["s1"] }], spots: [spot()], ...over,
});
const saved = (over: Loose = {}): Loose => ({
  id: "x", savedAt: 1, trip: trip(), plan: [["s1"]], selectedId: "s1", ...over,
});

beforeEach(() => localStorage.clear());

describe("isTrip", () => {
  it("accepts a trip the API could return", () => {
    expect(isTrip(trip())).toBe(true);
  });

  it("accepts a trip saved before trips carried a language", () => {
    const { language, ...older } = trip();
    expect(language).toBeDefined();
    expect(isTrip(older)).toBe(true);
  });

  it("refuses a stop with no coordinates", () => {
    const broken = trip({ spots: [{ ...spot(), lat: undefined }] });
    expect(isTrip(broken)).toBe(false);
  });

  it("refuses coordinates off the globe", () => {
    expect(isTrip(trip({ spots: [{ ...spot(), lat: 120 }] }))).toBe(false);
  });

  it("refuses a visit length that is not a number", () => {
    expect(isTrip(trip({ spots: [{ ...spot(), duration: "45 min" }] }))).toBe(false);
  });

  it("refuses a day pointing at a stop that is not there", () => {
    expect(isTrip(trip({ days: [{ title: "x", spotIds: ["ghost"] }] }))).toBe(false);
  });
});

describe("loadLibrary", () => {
  it("reads nothing when the browser has nothing", () => {
    expect(loadLibrary()).toBeUndefined();
  });

  it("reads a visit length saved as text, rather than dropping the trip", () => {
    const older = saved({ trip: trip({ spots: [spot({ duration: "1 hr 15" })] }) });
    localStorage.setItem("terhal.trips.v1", JSON.stringify({ currentId: "x", trips: [older] }));
    expect(loadLibrary()?.trips[0].trip.spots[0].duration).toBe(75);
  });

  it("drops one damaged trip and keeps the rest", () => {
    localStorage.setItem("terhal.trips.v1", JSON.stringify({
      currentId: "x", trips: [saved(), saved({ id: "broken", trip: trip({ spots: [] }) })],
    }));
    expect(loadLibrary()?.trips.map(({ id }) => id)).toEqual(["x"]);
  });

  it("falls back to the first trip when the open one is gone", () => {
    localStorage.setItem("terhal.trips.v1", JSON.stringify({ currentId: "missing", trips: [saved()] }));
    expect(loadLibrary()?.currentId).toBe("x");
  });

  it("survives a value that is not JSON at all", () => {
    localStorage.setItem("terhal.trips.v1", "{ not json");
    expect(loadLibrary()).toBeUndefined();
  });

  it("carries over a single trip saved under the older key", () => {
    localStorage.setItem("terhal.journey.v1", JSON.stringify(saved()));
    expect(loadLibrary()?.trips).toHaveLength(1);
  });
});

describe("saveLibrary", () => {
  it("keeps only the newest trips, up to the limit", () => {
    const many = Array.from({ length: MAX_SAVED_TRIPS + 5 }, (_, i) => saved({ id: `t${i}`, savedAt: i }));
    saveLibrary(library({ currentId: "t0", trips: many }));
    expect(loadLibrary()?.trips).toHaveLength(MAX_SAVED_TRIPS);
  });

  it("clears the older single-trip key once a library is written", () => {
    localStorage.setItem("terhal.journey.v1", JSON.stringify(saved()));
    saveLibrary(library({ currentId: "x", trips: [saved()] }));
    expect(localStorage.getItem("terhal.journey.v1")).toBeNull();
  });
});
