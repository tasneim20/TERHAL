import { createContext, useCallback, useEffect, useMemo, useState, type ReactNode } from "react";
import { dayOfStop, stopsInView, togglePlanStop, type Plan } from "@/features/itinerary/schedule";
import { sampleTrip } from "@/features/trips/sampleTrip";
import { useLanguage } from "@/hooks/useLanguage";
import { isLanguage } from "@/i18n/LanguageProvider";
import {
  loadLibrary,
  MAX_SAVED_TRIPS,
  newTripId,
  saveLibrary,
  type SavedTrip,
  type TripLibrary,
} from "@/features/trips/tripStorage";
import type { Dictionary } from "@/i18n/en";
import type { Layer, Spot, Trip } from "@/types/journey";

interface JourneyState {
  trip: Trip;
  startTrip: (trip: Trip) => void;
  plan: Plan;
  layer: Layer;
  /** The day being looked at, counting from 1; 0 is every day of the trip. */
  day: number;
  selectDay: (day: number) => void;
  /** The stops the open layer and day hold: what the map draws and the list shows. */
  visible: Spot[];
  selected: Spot;
  setSelected: (spot: Spot) => void;
  selectLayer: (layer: Layer) => void;
  saved: string[];
  toggleStop: (id: string) => void;
  setDayOrder: (dayIndex: number, ids: string[]) => void;
  /** Every trip saved in this browser, newest first. */
  trips: SavedTrip[];
  currentId: string;
  openTrip: (id: string) => void;
  renameTrip: (id: string, name: string) => void;
  removeTrip: (id: string) => void;
}

export const JourneyContext = createContext<JourneyState | null>(null);

function newSavedTrip(trip: Trip, selectedId = trip.days[0].spotIds[0]): SavedTrip {
  return {
    id: newTripId(),
    savedAt: Date.now(),
    trip,
    plan: trip.days.map(({ spotIds }) => spotIds),
    selectedId,
  };
}

/** The Paris sample, so a first visit has a trip to explore. */
function sampleLibrary(text: Dictionary, language: string): TripLibrary {
  const sample = newSavedTrip(sampleTrip(text, language), "market");
  return { trips: [sample], currentId: sample.id };
}

export function JourneyProvider({ children }: { children: ReactNode }) {
  const { language, setLanguage, text } = useLanguage();
  const [library, setLibrary] = useState(() => loadLibrary() ?? sampleLibrary(text, language));
  useEffect(() => saveLibrary(library), [library]);

  // The sample is ours to word, so it follows the reader rather than staying
  // in the language it was first seen in. A planned trip keeps its own words.
  useEffect(() => {
    setLibrary((state) => {
      const translated = state.trips.map((saved) =>
        saved.trip.source === "sample" ? { ...saved, trip: sampleTrip(text, language) } : saved,
      );
      return translated.some((saved, i) => saved !== state.trips[i])
        ? { ...state, trips: translated }
        : state;
    });
  }, [text, language]);

  // Which day is being looked at. It is a way of reading the trip rather than
  // part of it, so it is not saved, and opening another trip starts over.
  const [day, setDay] = useState(0);

  const { trips, currentId } = library;
  useEffect(() => setDay(0), [currentId]);
  const current = useMemo(
    () => trips.find(({ id }) => id === currentId) ?? trips[0],
    [trips, currentId],
  );
  const { trip, plan, selectedId } = current;

  /** Applies a change to the open trip, leaving the other saved trips alone. */
  const updateCurrent = useCallback((change: (saved: SavedTrip) => SavedTrip) => {
    setLibrary((state) => ({
      ...state,
      trips: state.trips.map((saved) => (saved.id === state.currentId ? change(saved) : saved)),
    }));
  }, []);

  const startTrip = useCallback((next: Trip) => {
    const saved = newSavedTrip(next);
    setLibrary((state) => ({
      trips: [saved, ...state.trips].slice(0, MAX_SAVED_TRIPS),
      currentId: saved.id,
    }));
  }, []);

  const openTrip = useCallback((id: string) => {
    setLibrary((state) =>
      state.trips.some((saved) => saved.id === id) ? { ...state, currentId: id } : state,
    );
  }, []);

  const renameTrip = useCallback((id: string, name: string) => {
    const clean = name.replace(/\s+/g, " ").trim().slice(0, 60);
    setLibrary((state) => ({
      ...state,
      trips: state.trips.map((saved) =>
        saved.id === id ? { ...saved, name: clean || undefined } : saved,
      ),
    }));
  }, []);

  const removeTrip = useCallback((id: string) => {
    setLibrary((state) => {
      const trips = state.trips.filter((saved) => saved.id !== id);
      // Removing the last trip leaves the sample, so there is always a trip to open.
      if (!trips.length) return sampleLibrary(text, language);
      return { trips, currentId: state.currentId === id ? trips[0].id : state.currentId };
    });
  }, [text, language]);

  const setSelected = useCallback(
    (spot: Spot) => {
      updateCurrent((saved) => ({ ...saved, selectedId: spot.id }));
    },
    [updateCurrent],
  );

  const selectLayer = useCallback(
    (layer: Layer) => {
      updateCurrent((saved) => {
        // Opening a layer keeps the day being read, and falls back to the whole
        // trip only where that day holds nothing of the layer.
        const first = stopsInView(saved.trip, saved.plan, layer, day)[0]
          ?? saved.trip.spots.find((spot) => spot.layer === layer);
        if (!first) return saved;
        if (dayOfStop(saved.plan, first.id) !== day) setDay(0);
        return { ...saved, selectedId: first.id };
      });
    },
    [updateCurrent, day],
  );

  const selectDay = useCallback(
    (next: number) => {
      setDay(next);
      updateCurrent((saved) => {
        const selected = saved.trip.spots.find(({ id }) => id === saved.selectedId);
        if (!next || !selected || dayOfStop(saved.plan, selected.id) === next) return saved;
        // The stop being read is not on the day now being read. Stay in the
        // same layer where that day has one, and otherwise open what it has.
        const first = stopsInView(saved.trip, saved.plan, selected.layer, next)[0]
          ?? saved.trip.spots.find((spot) => dayOfStop(saved.plan, spot.id) === next);
        return first ? { ...saved, selectedId: first.id } : saved;
      });
    },
    [updateCurrent],
  );

  const toggleStop = useCallback(
    (id: string) => {
      updateCurrent((saved) => ({ ...saved, plan: togglePlanStop(saved.trip, saved.plan, id) }));
    },
    [updateCurrent],
  );

  const setDayOrder = useCallback(
    (dayIndex: number, ids: string[]) => {
      updateCurrent((saved) => ({
        ...saved,
        plan: saved.plan.map((day, i) => (i === dayIndex ? ids : day)),
      }));
    },
    [updateCurrent],
  );

  const selected = useMemo(
    () => trip.spots.find(({ id }) => id === selectedId) ?? trip.spots[0],
    [trip.spots, selectedId],
  );

  // Held apart from the rest, and keyed on what it is made of rather than on
  // the whole state: reading another stop of the same layer and day must not
  // hand the map a new array, which it would read as a new set of stops and
  // frame again, throwing away the zoom the reader chose.
  const visible = useMemo(
    () => stopsInView(trip, plan, selected.layer, day),
    [trip, plan, selected.layer, day],
  );

  const value = useMemo(() => {
    return {
      trip,
      startTrip,
      plan,
      layer: selected.layer,
      day,
      selectDay,
      visible,
      selected,
      setSelected,
      selectLayer,
      saved: plan.flat(),
      toggleStop,
      setDayOrder,
      trips,
      currentId: current.id,
      openTrip,
      renameTrip,
      removeTrip,
    };
  }, [
    trip,
    plan,
    selected,
    visible,
    day,
    selectDay,
    startTrip,
    setSelected,
    selectLayer,
    toggleStop,
    setDayOrder,
    trips,
    current.id,
    openTrip,
    renameTrip,
    removeTrip,
  ]);

  return <JourneyContext.Provider value={value}>{children}</JourneyContext.Provider>;
}
