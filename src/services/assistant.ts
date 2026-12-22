import { apiRequest } from "./api";

export async function sendAssistantMessage(
  request: { message: string; category: string; destinationId: string; destinationName: string; city: string },
  signal?: AbortSignal,
) {
  const result = await apiRequest<{ reply?: unknown } | null>("POST", "/assistant/messages", request, signal);
  if (typeof result?.reply !== "string" || !result.reply.trim()) {
    throw new Error("The assistant returned an empty or invalid reply.");
  }
  return result.reply;
}
