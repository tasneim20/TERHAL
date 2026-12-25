import type { Dictionary } from "@/i18n/en";
import type { Layer, Spot, Trip } from "@/types/journey";

type SampleId = keyof Dictionary["sample"]["spots"];

/** Where each sample stop sits and when, apart from its wording. */
const layout: { id: SampleId; layer: Layer; time: string; duration: number; lat: number; lng: number }[] =
  [
    { id: "boulangerie", layer: "food", time: "9:00 AM", duration: 45, lat: 48.8697, lng: 2.3627 },
    { id: "market", layer: "food", time: "12:20 PM", duration: 75, lat: 48.8629, lng: 2.3626 },
    { id: "wine", layer: "food", time: "6:30 PM", duration: 60, lat: 48.8505, lng: 2.3747 },
    { id: "buttes", layer: "nature", time: "8:30 AM", duration: 90, lat: 48.8809, lng: 2.3828 },
    { id: "canal", layer: "nature", time: "11:00 AM", duration: 60, lat: 48.8709, lng: 2.3654 },
    { id: "lux", layer: "nature", time: "9:30 AM", duration: 60, lat: 48.8462, lng: 2.3372 },
    { id: "sainte", layer: "history", time: "10:30 AM", duration: 60, lat: 48.8554, lng: 2.345 },
    { id: "carnavalet", layer: "history", time: "3:00 PM", duration: 90, lat: 48.8575, lng: 2.3628 },
    { id: "arc", layer: "history", time: "5:00 PM", duration: 60, lat: 48.8738, lng: 2.295 },
    { id: "coulee", layer: "activity", time: "8:00 AM", duration: 75, lat: 48.847, lng: 2.373 },
    { id: "seine", layer: "activity", time: "2:00 PM", duration: 105, lat: 48.8601, lng: 2.3265 },
    { id: "montmartre", layer: "activity", time: "2:00 PM", duration: 80, lat: 48.8862, lng: 2.343 },
  ];

/** "wine" and "coulee" are optional extras, not scheduled by default. */
const dayPlans: SampleId[][] = [
  ["boulangerie", "sainte", "market", "carnavalet"],
  ["buttes", "canal", "seine"],
  ["lux", "montmartre", "arc"],
];

/** The Paris sample, written in the language the visitor is reading. */
export function sampleTrip(text: Dictionary, language: string): Trip {
  const { city, country, note, days, spots } = text.sample;
  return {
    source: "sample",
    language,
    city,
    country,
    note,
    startDate: "2026-05-14",
    days: days.map((title, index) => ({ title, spotIds: dayPlans[index] })),
    spots: layout.map(({ id, ...place }): Spot => ({ id, ...place, ...spots[id] })),
  };
}
