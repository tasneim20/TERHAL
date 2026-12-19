import { useEffect, useRef, useState } from "react";
import { apiConfigured } from "@/services/api";
import { sendAssistantMessage } from "@/services/assistant";
import type { Layer } from "@/types/journey";

export function useAssistant(layer: Layer, destinationId: string) {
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
      const reply = await sendAssistantMessage({ message, category: layer, destinationId }, controller.signal);
      setMessages((current) => [...current, { text: message, author: "user" }, { text: reply, author: "ai" }]);
      setValue("");
    } catch (error) {
      if (!controller.signal.aborted) setStatus(error instanceof Error ? error.message : "Unable to reach the assistant.");
    } finally {
      request.current = null;
      if (!controller.signal.aborted) setPending(false);
    }
  };
  return { messages, value, setValue, status, pending, send };
}
