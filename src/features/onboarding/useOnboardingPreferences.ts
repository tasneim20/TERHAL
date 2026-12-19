import { useState, type FormEvent } from "react";
import type { Layer } from "@/types/journey";

export function useOnboardingPreferences() {
  const [answer, setAnswer] = useState("");
  const [selected, setInterests] = useState(["Local food", "Nature escapes"]);
  const [sent, setSent] = useState(false);
  const quick = [
    "Local food",
    "Nature escapes",
    "Hidden history",
    "Outdoor adventures",
    "A little of everything",
  ];
  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (answer.trim() || selected.length) setSent(true);
  };
  const toggle = (item: string) =>
    setInterests((v) => (v.includes(item) ? v.filter((x) => x !== item) : [...v, item]));
  const index = quick.findIndex((interest) => selected.includes(interest));
  const nextLayer: Layer = (["food", "nature", "history", "activity"] as const)[index] ?? "food";
  return { answer, setAnswer, selected, sent, quick, submit, toggle, nextLayer };
}
