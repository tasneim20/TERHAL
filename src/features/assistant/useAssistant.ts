import { useEffect, useRef, useState } from "react";
import { apiConfigured } from "@/services/api";
import { errorMessage } from "@/services/apiError";
import { useLanguage } from "@/hooks/useLanguage";
import { sendAssistantMessage } from "@/services/assistant";
import { toAssistantTrip } from "./tripContext";
import type { Spot, Trip } from "@/types/journey";

export function useAssistant(trip: Trip, spot: Spot) {
  const { language, text: dictionary } = useLanguage();
  const [messages, setMessages] = useState<{ text: string; author: "user" | "ai" }[]>([]);
  const [value, setValue] = useState("");
  const [status, setStatus] = useState("");
  const [pending, setPending] = useState(false);
  const request = useRef<AbortController | null>(null);
  useEffect(() => () => request.current?.abort(), []);

  const send = async (text: string) => {
    const message = text.trim();
    if (!message || !apiConfigured || request.current) return;
    const controller = new AbortController();
    request.current = controller;
    setPending(true);
    setStatus("");
    try {
      const reply = await sendAssistantMessage({
        message, category: spot.layer, destinationId: spot.id, destinationName: spot.name, city: trip.city, language,
        trip: toAssistantTrip(trip),
      }, controller.signal);
      setMessages((current) => [...current, { text: message, author: "user" }, { text: reply, author: "ai" }]);
      setValue("");
    } catch (error) {
      if (!controller.signal.aborted) setStatus(errorMessage(error, dictionary));
    } finally {
      request.current = null;
      if (!controller.signal.aborted) setPending(false);
    }
  };
  return { messages, value, setValue, status, pending, send };
}
