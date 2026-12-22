import type { IconName } from "@/components/ui/Icon";
import type { Layer } from "@/types/journey";

/** What a layer looks like. Its wording lives in the dictionaries, under `layers`. */
export const layerData: Record<Layer, { color: string; icon: IconName }> = {
  food: { color: "#F07859", icon: "food" },
  nature: { color: "#73934A", icon: "leaf" },
  history: { color: "#5A5F9E", icon: "history" },
  activity: { color: "#D0A52A", icon: "walk" },
};

export const layers = Object.keys(layerData) as Layer[];
