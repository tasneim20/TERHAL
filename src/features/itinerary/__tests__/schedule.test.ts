import { describe, expect, it } from "vitest";
import { moveStop, togglePlanStop } from "../schedule";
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
