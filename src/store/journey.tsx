import { createContext, useCallback, useEffect, useMemo, useState, type ReactNode } from "react";
import { togglePlanStop, type Plan } from "@/features/itinerary/schedule";
import { sampleTrip } from "@/features/trips/sampleTrip";
import { loadJourney, saveJourney, type SavedJourney } from "@/features/trips/tripStorage";
import type { Layer, Spot, Trip } from "@/types/journey";

interface JourneyState {
  trip: Trip;
  startTrip: (trip: Trip) => void;
  plan: Plan;
  layer: Layer;
  selected: Spot;
  setSelected: (spot: Spot) => void;
  selectLayer: (layer: Layer) => void;
  saved: string[];
  toggleStop: (id: string) => void;
  setDayOrder: (dayIndex: number, ids: string[]) => void;
}

export const JourneyContext = createContext<JourneyState | null>(null);

function newJourney(trip: Trip, selectedId = trip.days[0].spotIds[0]): SavedJourney {
  return { trip, plan: trip.days.map(({ spotIds }) => spotIds), selectedId };
}

export function JourneyProvider({ children }: { children: ReactNode }) {
  const [journey, setJourney] = useState(() => loadJourney() ?? newJourney(sampleTrip, "market"));
  const { trip, plan, selectedId } = journey;
  useEffect(() => saveJourney(journey), [journey]);

  const startTrip = useCallback((next: Trip) => setJourney(newJourney(next)), []);
  const setSelected = useCallback((spot: Spot) => {
    setJourney((current) => ({ ...current, selectedId: spot.id }));
  }, []);
  const selectLayer = useCallback((layer: Layer) => {
    setJourney((current) => {
      const first = current.trip.spots.find((spot) => spot.layer === layer);
      return first ? { ...current, selectedId: first.id } : current;
    });
  }, []);
  const toggleStop = useCallback((id: string) => {
    setJourney((current) => ({ ...current, plan: togglePlanStop(current.trip, current.plan, id) }));
  }, []);
  const setDayOrder = useCallback((dayIndex: number, ids: string[]) => {
    setJourney((current) => ({ ...current, plan: current.plan.map((day, i) => (i === dayIndex ? ids : day)) }));
  }, []);

  const value = useMemo(() => {
    const selected = trip.spots.find(({ id }) => id === selectedId) ?? trip.spots[0];
    return {
      trip, startTrip, plan, layer: selected.layer, selected, setSelected, selectLayer,
      saved: plan.flat(), toggleStop, setDayOrder,
    };
  }, [trip, plan, selectedId, startTrip, setSelected, selectLayer, toggleStop, setDayOrder]);

  return <JourneyContext.Provider value={value}>{children}</JourneyContext.Provider>;
}
