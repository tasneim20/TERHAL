import { isTrip } from "@/features/trips/tripStorage";
import type { TripRequest } from "@/types/journey";
import { apiRequest } from "./api";

export async function generateTrip(request: TripRequest, signal?: AbortSignal) {
  const result = await apiRequest<{ trip?: unknown } | null>("POST", "/trips/generate", request, signal, 60_000);
  if (!isTrip(result?.trip)) throw new Error("The trip we received was incomplete. Please try again.");
  return result.trip;
}
