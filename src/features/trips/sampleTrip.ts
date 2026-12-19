import type { Layer } from "@/types/journey";

export type ItineraryStop = [time: string, name: string, description: string, duration: string, layer: Layer];

export const initialStops = ["boulangerie", "sainte", "market", "carnavalet", "buttes", "canal", "seine", "lux", "montmartre", "arc"];

export const sampleDays: { title: string; subtitle: string; stops: ItineraryStop[] }[] = [
  {
    title: "Old Paris, new flavors",
    subtitle: "History · Food · 4.2 km",
    stops: [
      [
        "9:00 AM",
        "Du Pain et des Idées",
        "A slow pastry breakfast by the canal",
        "45 min",
        "food",
      ],
      ["10:30 AM", "Sainte-Chapelle", "Stained glass and Gothic stories", "1 hr", "history"],
      [
        "12:20 PM",
        "Marché des Enfants Rouges",
        "Choose lunch from Paris’s oldest market",
        "1 hr 15",
        "food",
      ],
      ["3:00 PM", "Musée Carnavalet", "The intimate story of Paris", "1 hr 30", "history"],
    ],
  },
  {
    title: "Green paths & village streets",
    subtitle: "Nature · Active · 6.8 km",
    stops: [
      [
        "8:30 AM",
        "Parc des Buttes-Chaumont",
        "Clifftop paths and morning views",
        "1 hr 30",
        "nature",
      ],
      ["11:00 AM", "Canal Saint-Martin", "A tree-lined neighborhood walk", "1 hr", "nature"],
      [
        "2:00 PM",
        "Seine Riverside Cycle",
        "A gentle ride through the heart of Paris",
        "1 hr 45",
        "activity",
      ],
    ],
  },
  {
    title: "Grand views, unhurried",
    subtitle: "History · Active · 5.5 km",
    stops: [
      ["9:30 AM", "Jardin du Luxembourg", "Coffee and a garden wander", "1 hr", "nature"],
      ["2:00 PM", "Montmartre Steps Walk", "Winding lanes with a view", "1 hr 20", "activity"],
      ["5:00 PM", "Arc de Triomphe", "Golden-hour city panorama", "1 hr", "history"],
    ],
  },
];
