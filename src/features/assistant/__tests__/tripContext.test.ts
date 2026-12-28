import { describe, expect, it } from "vitest";
import { toAssistantTrip } from "../tripContext";
import type { Trip } from "@/types/journey";

function stop(
  id: string,
  name: string,
  extra: Partial<Trip["spots"][number]> = {},
): Trip["spots"][number] {
  return {
    id,
    name,
    layer: "food",
    area: "Centre",
    time: "9:00 AM",
    duration: 60,
    description: `About ${name}.`,
    reason: `Why ${name}.`,
    ...extra,
  } as Trip["spots"][number];
}

const trip: Trip = {
  source: "ai",
  city: "Paris",
  country: "France",
  note: "A slow trip.",
  days: [
    { title: "Along the river", spotIds: ["d1-1", "d1-2"] },
    { title: "Markets and hills", spotIds: ["d2-1"] },
  ],
  spots: [
    stop("d1-1", "Musée d'Orsay", { lat: 48.86, lng: 2.32, tip: "Enter from the side." }),
    stop("d1-2", "Marché Bastille", { lat: 48.85, lng: 2.37 }),
    stop("d2-1", "Buttes-Chaumont", { lat: 48.88, lng: 2.38, summary: "A steep park." }),
  ],
};

describe("the itinerary the assistant is sent", () => {
  it("sends the stops in visiting order, each with its day", () => {
    const sent = toAssistantTrip(trip);
    expect(sent.stops.map((entry) => [entry.id, entry.day])).toEqual([
      ["d1-1", 1],
      ["d1-2", 1],
      ["d2-1", 2],
    ]);
    expect(sent.dayTitles).toEqual(["Along the river", "Markets and hills"]);
    expect(sent.city).toBe("Paris");
  });

  it("prefers the shorter wording where a stop has one", () => {
    const sent = toAssistantTrip(trip);
    expect(sent.stops[2]!.description).toBe("A steep park.");
    expect(sent.stops[0]!.description).toBe("About Musée d'Orsay.");
  });

  it("sends an empty tip rather than nothing, so every stop reads the same", () => {
    expect(toAssistantTrip(trip).stops[1]!.tip).toBe("");
    expect(toAssistantTrip(trip).stops[0]!.tip).toBe("Enter from the side.");
  });

  it("leaves out a day's stop that the trip no longer holds", () => {
    const broken: Trip = { ...trip, days: [{ title: "Day one", spotIds: ["d1-1", "gone"] }] };
    expect(toAssistantTrip(broken).stops.map((entry) => entry.id)).toEqual(["d1-1"]);
  });
});
