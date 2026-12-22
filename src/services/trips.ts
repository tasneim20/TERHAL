import { isTrip } from "@/features/trips/tripStorage";
import type { TripRequest } from "@/types/journey";
import { apiRequest } from "./api";
import { ApiError } from "./apiError";

export async function generateTrip(request: TripRequest, signal?: AbortSignal) {
  const result = await apiRequest<{ trip?: unknown } | null>("POST", "/trips/generate", request, signal, 60_000);
  if (!isTrip(result?.trip)) throw new ApiError("incompleteTrip");
  return result.trip;
}
