import { createContext, useCallback, useState, type ReactNode } from "react";
import { findLayer, layerData } from "@/features/destinations/catalog";
import { initialStops } from "@/features/trips/sampleTrip";
import type { Layer, Spot } from "@/types/journey";

interface JourneyState {
  layer: Layer;
  selected: Spot;
  setSelected: (spot: Spot) => void;
  selectLayer: (layer: Layer) => void;
  saved: string[];
  toggleStop: (id: string) => void;
  order: Record<number, string[]>;
  setDayOrder: (day: number, ids: string[]) => void;
}

export const JourneyContext = createContext<JourneyState | null>(null);

export function JourneyProvider({ children }: { children: ReactNode }) {
  const [selected, setSelected] = useState(layerData.food.stops[1]);
  const [saved, setSaved] = useState(initialStops);
  const [order, setOrder] = useState<Record<number, string[]>>({});
  const selectLayer = useCallback((layer: Layer) => setSelected(layerData[layer].stops[0]), []);
  const toggleStop = useCallback((id: string) => {
    setSaved((current) => current.includes(id)
      ? current.filter((item) => item !== id)
      : [...current, id]);
  }, []);
  const setDayOrder = useCallback((day: number, ids: string[]) => {
    setOrder((current) => ({ ...current, [day]: ids }));
  }, []);

  return (
    <JourneyContext.Provider value={{
      layer: findLayer(selected), selected, setSelected, selectLayer, saved, toggleStop, order, setDayOrder,
    }}>
      {children}
    </JourneyContext.Provider>
  );
}
