import { useContext } from "react";
import { JourneyContext } from "@/store/journey";

export function useJourney() {
  const journey = useContext(JourneyContext);
  if (!journey) throw new Error("Journey context is missing");
  return journey;
}
