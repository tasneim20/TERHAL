import { useEffect, useRef, useState, type FormEvent } from "react";
import { useJourney } from "@/hooks/useJourney";
import { usePageNavigation } from "@/hooks/usePageNavigation";
import { apiConfigured } from "@/services/api";
import { generateTrip } from "@/services/trips";
import type { Layer, Pace } from "@/types/journey";

export const quickInterests = [
  "Local food",
  "Nature escapes",
  "Hidden history",
  "Outdoor adventures",
  "A little of everything",
];

export function useOnboardingPreferences() {
  const { trip, startTrip, selectLayer } = useJourney();
  const changePage = usePageNavigation();
  const [answer, setAnswer] = useState("");
  const [selected, setInterests] = useState(["Local food", "Nature escapes"]);
  const [sent, setSent] = useState(false);
  const [destination, setDestination] = useState("");
  const [days, setDays] = useState(3);
  const [startDate, setStartDate] = useState("");
  const [pace, setPace] = useState<Pace>("balanced");
  const [building, setBuilding] = useState(false);
  const [error, setError] = useState("");
  const request = useRef<AbortController | null>(null);
  useEffect(() => () => request.current?.abort(), []);

  const toggle = (item: string) =>
    setInterests((v) => (v.includes(item) ? v.filter((x) => x !== item) : [...v, item]));

  const canContinue = Boolean(answer.trim() || selected.length);
  const submitInterests = (event?: FormEvent) => {
    event?.preventDefault();
    if (canContinue) setSent(true);
  };

  const buildTrip = async (event: FormEvent) => {
    event.preventDefault();
    if (request.current) return;
    if (!destination.trim()) {
      setError("Tell us where you would like to go.");
      return;
    }
    const controller = new AbortController();
    request.current = controller;
    setBuilding(true);
    setError("");
    try {
      const next = await generateTrip({
        destination: destination.trim(),
        days,
        pace,
        startDate: startDate || undefined,
        interests: selected,
        description: answer.trim(),
      }, controller.signal);
      if (controller.signal.aborted) return;
      startTrip(next);
      changePage("itinerary");
    } catch (cause) {
      if (!controller.signal.aborted) setError(cause instanceof Error ? cause.message : "Unable to build your trip.");
    } finally {
      request.current = null;
      if (!controller.signal.aborted) setBuilding(false);
    }
  };

  /** Opens the current trip (the Paris sample until one is generated). */
  const openCurrentTrip = () => {
    const index = quickInterests.findIndex((interest) => selected.includes(interest));
    if (trip.source === "sample") {
      selectLayer((["food", "nature", "history", "activity"] as Layer[])[index] ?? "food");
    }
    changePage("workspace");
  };

  return {
    live: apiConfigured, trip, answer, setAnswer, selected, toggle, sent, setSent, canContinue, submitInterests,
    destination, setDestination, days, setDays, startDate, setStartDate, pace, setPace,
    building, error, buildTrip, openCurrentTrip,
  };
}
