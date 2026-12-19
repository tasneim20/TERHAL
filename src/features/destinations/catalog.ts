import type { IconName } from "@/components/ui/Icon";
import type { Layer, Spot } from "@/types/journey";

export const layerData: Record<
  Layer,
  { label: string; short: string; color: string; icon: IconName; stops: Spot[] }
> = {
  food: {
    label: "Food",
    short: "Taste Paris",
    color: "#F07859",
    icon: "food",
    stops: [
      {
        id: "boulangerie",
        name: "Du Pain et des Idées",
        area: "Canal Saint-Martin",
        time: "9:00 AM",
        duration: "45 min",
        description:
          "A storied neighborhood bakery known for its escargot pastries and warm, tiled interior.",
        reason: "Matches your love for local craft, quiet mornings, and authentic food.",
        x: 62,
        y: 34,
      },
      {
        id: "market",
        name: "Marché des Enfants Rouges",
        area: "Le Marais",
        time: "12:20 PM",
        duration: "1 hr 15",
        description:
          "Paris’s oldest covered market, filled with small counters and global flavors.",
        reason: "A lively local stop with the variety and spontaneity you asked for.",
        x: 51,
        y: 48,
      },
      {
        id: "wine",
        name: "Le Baron Rouge",
        area: "Aligre",
        time: "6:30 PM",
        duration: "1 hr",
        description: "A convivial standing wine bar where Parisians gather over seasonal plates.",
        reason: "Relaxed, social, and delightfully unpolished—the local evening you described.",
        x: 72,
        y: 63,
      },
    ],
  },
  nature: {
    label: "Nature",
    short: "Breathe outside",
    color: "#73934A",
    icon: "leaf",
    stops: [
      {
        id: "buttes",
        name: "Parc des Buttes-Chaumont",
        area: "19th arrondissement",
        time: "8:30 AM",
        duration: "1 hr 30",
        description: "Dramatic cliffs, a lake, and hillside paths with unexpected city views.",
        reason: "A scenic walk with enough elevation to feel like a genuine escape.",
        x: 72,
        y: 24,
      },
      {
        id: "canal",
        name: "Canal Saint-Martin",
        area: "10th arrondissement",
        time: "11:00 AM",
        duration: "1 hr",
        description: "Tree-lined water, iron footbridges, and slow neighborhood life.",
        reason: "A gentle reset between active stops, with plenty of café options nearby.",
        x: 59,
        y: 41,
      },
      {
        id: "lux",
        name: "Jardin du Luxembourg",
        area: "Latin Quarter",
        time: "4:15 PM",
        duration: "1 hr",
        description:
          "Formal gardens, shaded promenades, and classic green chairs around the basin.",
        reason: "A calm, beautiful pause close to your historic route.",
        x: 43,
        y: 71,
      },
    ],
  },
  history: {
    label: "History",
    short: "Stories in stone",
    color: "#5A5F9E",
    icon: "history",
    stops: [
      {
        id: "sainte",
        name: "Sainte-Chapelle",
        area: "Île de la Cité",
        time: "9:30 AM",
        duration: "1 hr",
        description:
          "A Gothic jewel where fifteen soaring stained-glass windows tell a vivid story.",
        reason: "A concentrated cultural experience that rewards a short, focused visit.",
        x: 45,
        y: 56,
      },
      {
        id: "carnavalet",
        name: "Musée Carnavalet",
        area: "Le Marais",
        time: "11:30 AM",
        duration: "1 hr 30",
        description:
          "The story of Paris told through intimate rooms, objects, and hidden courtyards.",
        reason: "You wanted local history without spending half a day in a huge museum.",
        x: 57,
        y: 48,
      },
      {
        id: "arc",
        name: "Arc de Triomphe",
        area: "Champs-Élysées",
        time: "5:00 PM",
        duration: "1 hr",
        description:
          "Monumental architecture and a rooftop panorama across twelve radiating avenues.",
        reason: "The best late-day perspective on the city’s grand urban history.",
        x: 24,
        y: 39,
      },
    ],
  },
  activity: {
    label: "Physical Activities",
    short: "Move through Paris",
    color: "#D0A52A",
    icon: "walk",
    stops: [
      {
        id: "coulée",
        name: "Coulée Verte René-Dumont",
        area: "Bastille",
        time: "8:00 AM",
        duration: "1 hr 15",
        description: "An elevated garden trail threading above workshops and quiet courtyards.",
        reason: "An easy, rewarding walk that shows you the city from a different level.",
        x: 70,
        y: 59,
      },
      {
        id: "seine",
        name: "Seine Riverside Cycle",
        area: "Rive Gauche",
        time: "2:00 PM",
        duration: "1 hr 45",
        description: "A protected riverside ride connecting major landmarks without city traffic.",
        reason: "Fits your moderate activity level and links several saved places efficiently.",
        x: 45,
        y: 64,
      },
      {
        id: "montmartre",
        name: "Montmartre Steps Walk",
        area: "18th arrondissement",
        time: "5:30 PM",
        duration: "1 hr 20",
        description: "A winding climb through steep lanes, pocket gardens, and artists’ squares.",
        reason: "A physical challenge with a memorable view as the payoff.",
        x: 39,
        y: 20,
      },
    ],
  },
};

export const allSpots = Object.values(layerData).flatMap(({ stops }) => stops);
export const findLayer = (spot: Spot) => (Object.keys(layerData) as Layer[]).find(
  (key) => layerData[key].stops.includes(spot),
) ?? "food";
export const findSpot = (id: string | undefined) => allSpots.find((spot) => spot.id === id);
