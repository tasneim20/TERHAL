import { describe, expect, it } from "vitest";
import { retrieve, type TripContext } from "../retrieval";

/**
 * The committed index carries no vectors until someone runs `npm run
 * knowledge` with a key, so these exercise the fallback: the same choosing,
 * scored by words, and with no network call.
 */
const trip: TripContext = {
  city: "Paris",
  country: "France",
  dayTitles: ["Along the river", "Markets and hills"],
  stops: [
    {
      id: "d1-1",
      name: "Musée d'Orsay",
      area: "7th arrondissement",
      layer: "history",
      time: "9:30 AM",
      day: 1,
      description: "The Impressionists, in a converted railway station.",
      reason: "You asked for painting without a whole day indoors.",
      tip: "Enter from the side; the main queue is the long one.",
    },
    {
      id: "d1-2",
      name: "Marché Bastille",
      area: "11th arrondissement",
      layer: "food",
      time: "12:00 PM",
      day: 1,
      description: "A long market of cheese, bread and roast chicken.",
      reason: "Lunch standing up, which you said you prefer to a table.",
      tip: "",
    },
    {
      id: "d2-1",
      name: "Parc des Buttes-Chaumont",
      area: "19th arrondissement",
      layer: "nature",
      time: "4:00 PM",
      day: 2,
      description: "A steep park with a temple on a cliff above a lake.",
      reason: "The climb you wanted, without leaving the city.",
      tip: "",
    },
  ],
};

describe("retrieving context for a question", () => {
  it("puts the open stop in the itinerary even when the question does not name it", async () => {
    const { block, mode } = await retrieve("", "what else is worth seeing nearby?", trip, "d2-1");
    expect(mode).toBe("words");
    expect(block).toContain("Parc des Buttes-Chaumont");
    expect(block).toContain('<itinerary city="Paris" country="France">');
  });

  it("names the day a stop falls on, and its title", async () => {
    const { block } = await retrieve("", "market", trip, "d1-2");
    expect(block).toContain(
      "Day 1 (Along the river), 12:00 PM — Marché Bastille (food, 11th arrondissement)",
    );
  });

  it("finds the knowledge the question asks for", async () => {
    const { block } = await retrieve("", "where can I find halal meat in this city?", trip);
    expect(block).toContain("<travel_notes>");
    expect(block.toLowerCase()).toContain("halal");
  });

  it("answers a question about the metro from the travel notes", async () => {
    const { block } = await retrieve(
      "",
      "is the metro faster than walking between these stops?",
      trip,
      "d1-1",
    );
    expect(block).toMatch(/metro/i);
  });

  it("never serves a note written for one city to a trip in another", async () => {
    const tokyo = { ...trip, city: "Tokyo", country: "Japan" };
    const { block } = await retrieve("", "how do I pay for the metro?", tokyo);
    expect(block).not.toContain("Paris");
  });

  it("keeps the whole block within the limit, however long the itinerary", async () => {
    const long = {
      ...trip,
      stops: Array.from({ length: 30 }, (_, index) => ({ ...trip.stops[0]!, id: `d1-${index}` })),
    };
    const { block } = await retrieve(
      "",
      "tell me about the museums and the food and the metro",
      long,
    );
    expect(block.length).toBeLessThanOrEqual(3_500);
  });

  it("returns nothing, rather than noise, when nothing matches", async () => {
    const { block, mode } = await retrieve("", "zzzqqq", { ...trip, stops: [] });
    expect(block).toBe("");
    expect(mode).toBe("none");
  });

  it("works for a trip with no itinerary at all", async () => {
    const { block } = await retrieve("", "what should I know about tipping?", {
      ...trip,
      stops: [],
    });
    expect(block).toContain("<travel_notes>");
    expect(block).not.toContain("<itinerary");
  });
});
