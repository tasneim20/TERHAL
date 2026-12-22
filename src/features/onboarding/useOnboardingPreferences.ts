import { useEffect, useRef, useState, type FormEvent } from "react";
import { useJourney } from "@/hooks/useJourney";
import { usePageNavigation } from "@/hooks/usePageNavigation";
import { apiConfigured } from "@/services/api";
import { errorMessage } from "@/services/apiError";
import { useLanguage } from "@/hooks/useLanguage";
import { generateTrip } from "@/services/trips";
import type { Layer, Pace } from "@/types/journey";

export function useOnboardingPreferences() {
  const { trip, startTrip, selectLayer } = useJourney();
  const { language, text } = useLanguage();
  const quickInterests = text.onboarding.interests;
  const changePage = usePageNavigation();
  const [answer, setAnswer] = useState("");
  // Interests are held by position, so switching language keeps the choice.
  const [selected, setInterests] = useState<number[]>([0, 1]);
  const [sent, setSent] = useState(false);
  const [destination, setDestination] = useState("");
  const [days, setDays] = useState(3);
  const [startDate, setStartDate] = useState("");
  const [pace, setPace] = useState<Pace>("balanced");
  const [building, setBuilding] = useState(false);
  const [error, setError] = useState("");
  const request = useRef<AbortController | null>(null);
  useEffect(() => () => request.current?.abort(), []);

  const toggle = (index: number) =>
    setInterests((v) => (v.includes(index) ? v.filter((x) => x !== index) : [...v, index]));

  const chosenInterests = selected.map((index) => quickInterests[index]).filter(Boolean);
  const canContinue = Boolean(answer.trim() || selected.length);
  const submitInterests = (event?: FormEvent) => {
    event?.preventDefault();
    if (canContinue) setSent(true);
  };

  const buildTrip = async (event: FormEvent) => {
    event.preventDefault();
    if (request.current) return;
    if (!destination.trim()) {
      setError(text.onboarding.missingDestination);
      return;
    }
    const controller = new AbortController();
    request.current = controller;
    setBuilding(true);
    setError("");
    try {
      const next = await generateTrip({
        destination: destination.trim(),
        language,
        days,
        pace,
        startDate: startDate || undefined,
        interests: chosenInterests,
        description: answer.trim(),
      }, controller.signal);
      if (controller.signal.aborted) return;
      startTrip(next);
      changePage("itinerary");
    } catch (cause) {
      if (!controller.signal.aborted) setError(errorMessage(cause, text));
    } finally {
      request.current = null;
      if (!controller.signal.aborted) setBuilding(false);
    }
  };

  /** Opens the current trip (the Paris sample until one is generated). */
  const openCurrentTrip = () => {
    const index = selected[0] ?? -1;
    if (trip.source === "sample") {
      selectLayer((["food", "nature", "history", "activity"] as Layer[])[index] ?? "food");
    }
    changePage("workspace");
  };

  return {
    live: apiConfigured, trip, answer, setAnswer, selected, chosenInterests, toggle, quickInterests, sent, setSent, canContinue, submitInterests,
    destination, setDestination, days, setDays, startDate, setStartDate, pace, setPace,
    building, error, buildTrip, openCurrentTrip,
  };
}
