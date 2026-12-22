import type { IconName } from "@/components/ui/Icon";
import type { Layer } from "@/types/journey";

export const layerData: Record<Layer, { label: string; short: string; color: string; icon: IconName }> = {
  food: { label: "Food", short: "Local flavors", color: "#F07859", icon: "food" },
  nature: { label: "Nature", short: "Breathe outside", color: "#73934A", icon: "leaf" },
  history: { label: "History", short: "Stories in stone", color: "#5A5F9E", icon: "history" },
  activity: { label: "Physical Activities", short: "Get moving", color: "#D0A52A", icon: "walk" },
};

export const layers = Object.keys(layerData) as Layer[];
