import { describe, expect, it } from "vitest";
import { dayOfStop, moveStop, stopsInView, togglePlanStop } from "../schedule";
import type { Trip } from "@/types/journey";

const stop = (id: string, time: string, day = 0) => ({
  id, layer: "food" as const, name: id, area: "", time, duration: 60,
  description: "", reason: "", lat: 0, lng: 0, day,
});

const trip: Trip = {
  source: "ai", language: "en", city: "Amman", country: "Jordan", note: "",
  days: [
    { title: "One", spotIds: ["morning", "noon", "evening"] },
    { title: "Two", spotIds: ["second-day"] },
  ],
  spots: [
    stop("morning", "9:00 AM"),
    stop("noon", "12:30 PM"),
    stop("evening", "7:00 PM"),
    stop("second-day", "10:00 AM"),
  ],
};

describe("togglePlanStop", () => {
  const plan = [["morning", "noon", "evening"], ["second-day"]];

  it("takes a stop out of the day it is on", () => {
    expect(togglePlanStop(trip, plan, "noon")).toEqual([["morning", "evening"], ["second-day"]]);
  });

  it("puts a stop back among the others, by its time of day", () => {
    const without = togglePlanStop(trip, plan, "noon");
    expect(togglePlanStop(trip, without, "noon")).toEqual(plan);
  });

  it("puts a stop back on its own day, not the day in view", () => {
    const without = togglePlanStop(trip, plan, "second-day");
    expect(togglePlanStop(trip, without, "second-day")[1]).toEqual(["second-day"]);
  });

  it("leaves a stop it does not know alone", () => {
    expect(togglePlanStop(trip, plan, "nowhere")[0]).toContain("nowhere");
  });
});

describe("moveStop", () => {
  it("swaps two stops", () => {
    expect(moveStop(["a", "b", "c"], 0, 1)).toEqual(["b", "a", "c"]);
  });

  it("refuses to move past either end", () => {
    expect(moveStop(["a", "b"], 0, -1)).toBeUndefined();
    expect(moveStop(["a", "b"], 1, 2)).toBeUndefined();
  });

  it("does not change the list it was given", () => {
    const ids = ["a", "b"];
    moveStop(ids, 0, 1);
    expect(ids).toEqual(["a", "b"]);
  });
});

describe("reading one day of the trip", () => {
  const plan = [["morning", "noon", "evening"], ["second-day"]];
  const mixed: Trip = {
    ...trip,
    spots: [...trip.spots, { ...stop("park", "4:00 PM"), layer: "nature" as const }],
    days: [
      { title: "One", spotIds: ["morning", "noon", "evening"] },
      { title: "Two", spotIds: ["second-day", "park"] },
    ],
  };
  const mixedPlan = [["morning", "noon", "evening"], ["second-day", "park"]];

  it("counts the days from one, and says zero for a stop on none", () => {
    expect(dayOfStop(plan, "morning")).toBe(1);
    expect(dayOfStop(plan, "second-day")).toBe(2);
    expect(dayOfStop(plan, "dropped")).toBe(0);
  });

  it("shows the whole layer when no day is chosen", () => {
    expect(stopsInView(trip, plan, "food", 0).map((spot) => spot.id))
      .toEqual(["morning", "noon", "evening", "second-day"]);
  });

  it("narrows the layer to one day", () => {
    expect(stopsInView(trip, plan, "food", 1).map((spot) => spot.id))
      .toEqual(["morning", "noon", "evening"]);
    expect(stopsInView(trip, plan, "food", 2).map((spot) => spot.id)).toEqual(["second-day"]);
  });

  it("keeps the layer while narrowing the day", () => {
    expect(stopsInView(mixed, mixedPlan, "food", 2).map((spot) => spot.id)).toEqual(["second-day"]);
    expect(stopsInView(mixed, mixedPlan, "nature", 2).map((spot) => spot.id)).toEqual(["park"]);
    expect(stopsInView(mixed, mixedPlan, "nature", 1)).toEqual([]);
  });

  it("leaves a stop taken out of the itinerary under every day and under none", () => {
    const without = togglePlanStop(trip, plan, "noon");
    expect(stopsInView(trip, without, "food", 0).map((spot) => spot.id)).toContain("noon");
    expect(stopsInView(trip, without, "food", 1).map((spot) => spot.id)).not.toContain("noon");
  });
});
