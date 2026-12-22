import type { Dictionary } from "@/i18n/en";
import type { Layer, Spot, Trip } from "@/types/journey";

type SampleId = keyof Dictionary["sample"]["spots"];

/** Where each sample stop sits and when, apart from its wording. */
const layout: { id: SampleId; layer: Layer; time: string; duration: number; x: number; y: number }[] =
  [
    { id: "boulangerie", layer: "food", time: "9:00 AM", duration: 45, x: 62, y: 34 },
    { id: "market", layer: "food", time: "12:20 PM", duration: 75, x: 51, y: 48 },
    { id: "wine", layer: "food", time: "6:30 PM", duration: 60, x: 72, y: 63 },
    { id: "buttes", layer: "nature", time: "8:30 AM", duration: 90, x: 72, y: 24 },
    { id: "canal", layer: "nature", time: "11:00 AM", duration: 60, x: 59, y: 41 },
    { id: "lux", layer: "nature", time: "9:30 AM", duration: 60, x: 43, y: 71 },
    { id: "sainte", layer: "history", time: "10:30 AM", duration: 60, x: 45, y: 56 },
    { id: "carnavalet", layer: "history", time: "3:00 PM", duration: 90, x: 57, y: 48 },
    { id: "arc", layer: "history", time: "5:00 PM", duration: 60, x: 24, y: 39 },
    { id: "coulee", layer: "activity", time: "8:00 AM", duration: 75, x: 70, y: 59 },
    { id: "seine", layer: "activity", time: "2:00 PM", duration: 105, x: 45, y: 64 },
    { id: "montmartre", layer: "activity", time: "2:00 PM", duration: 80, x: 39, y: 20 },
  ];

/** "wine" and "coulee" are optional extras, not scheduled by default. */
const dayPlans: SampleId[][] = [
  ["boulangerie", "sainte", "market", "carnavalet"],
  ["buttes", "canal", "seine"],
  ["lux", "montmartre", "arc"],
];

/** The Paris sample, written in the language the visitor is reading. */
export function sampleTrip(text: Dictionary): Trip {
  const { city, country, note, days, spots } = text.sample;
  return {
    source: "sample",
    city,
    country,
    note,
    startDate: "2026-05-14",
    days: days.map((title, index) => ({ title, spotIds: dayPlans[index] })),
    spots: layout.map(({ id, ...place }): Spot => ({ id, ...place, ...spots[id] })),
  };
}
