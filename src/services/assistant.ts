import { apiRequest } from "./api";
import { ApiError } from "./apiError";

export async function sendAssistantMessage(
  request: {
    message: string;
    category: string;
    destinationId: string;
    destinationName: string;
    city: string;
    language: string;
  },
  signal?: AbortSignal,
) {
  const result = await apiRequest<{ reply?: unknown } | null>("POST", "/assistant/messages", request, signal);
  if (typeof result?.reply !== "string" || !result.reply.trim()) {
    throw new ApiError("emptyReply");
  }
  return result.reply;
}
