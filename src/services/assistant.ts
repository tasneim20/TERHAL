import { apiRequest } from "./api";
import { ApiError } from "./apiError";
import type { AssistantTrip } from "@/features/assistant/tripContext";

export async function sendAssistantMessage(
  request: {
    message: string;
    category: string;
    destinationId: string;
    destinationName: string;
    city: string;
    language: string;
    /** The open itinerary, which the server retrieves the answer's context from. */
    trip: AssistantTrip;
  },
  signal?: AbortSignal,
) {
  const result = await apiRequest<{ reply?: unknown } | null>("POST", "/assistant/messages", request, signal);
  if (typeof result?.reply !== "string" || !result.reply.trim()) {
    throw new ApiError("emptyReply");
  }
  return result.reply;
}
