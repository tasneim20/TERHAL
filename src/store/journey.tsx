import { createContext, useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { togglePlanStop, type Plan } from "@/features/itinerary/schedule";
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

  const { trips, currentId } = library;
  const current = useMemo(
    () => trips.find(({ id }) => id === currentId) ?? trips[0],
    [trips, currentId],
  );
  const { trip, plan, selectedId } = current;

  // A planned trip carries its own words, and they cannot be translated
  // without asking for the trip again. So opening one turns the page to its
  // language, rather than showing Arabic places under English headings. The
  // sample is written in whatever language is being read, so it imposes none.
  //
  // Only on opening. Following the trip at every moment left the reader with
  // a language button that did nothing: it moved them, and the trip moved
  // them straight back. After the trip has been opened the reader's own
  // choice stands, even where it leaves its words in another language.
  const languageImposedFor = useRef<string | undefined>(undefined);
  useEffect(() => {
    if (languageImposedFor.current === currentId) return;
    languageImposedFor.current = currentId;
    if (trip.source !== "sample" && isLanguage(trip.language) && trip.language !== language) {
      setLanguage(trip.language);
    }
  }, [currentId, trip.source, trip.language, language, setLanguage]);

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
        const first = saved.trip.spots.find((spot) => spot.layer === layer);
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

  const value = useMemo(() => {
    const selected = trip.spots.find(({ id }) => id === selectedId) ?? trip.spots[0];
    return {
      trip,
      startTrip,
      plan,
      layer: selected.layer,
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
    selectedId,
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
