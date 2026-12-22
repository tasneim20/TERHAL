import axios from "axios";
import { apiBaseUrl as baseURL } from "@/lib/env";

export const apiConfigured = Boolean(baseURL);

const client = axios.create({
  baseURL,
  timeout: 15_000,
  withCredentials: true,
  headers: { Accept: "application/json" },
});

export async function apiRequest<T>(
  method: "GET" | "POST" | "PUT" | "DELETE",
  path: `/${string}`,
  data?: unknown,
  signal?: AbortSignal,
  timeout?: number,
): Promise<T> {
  if (!baseURL) throw new Error("The TERHAL service is not configured.");
  if (path.startsWith("//") || path.includes("\\")) throw new Error("Invalid API path.");
  try {
    const response = await client.request<T>({ method, url: path, data, signal, ...(timeout && { timeout }) });
    return response.data;
  } catch (error) {
    if (axios.isAxiosError(error)) {
      if (error.response?.status === 401) throw new Error("Sign in to the TERHAL service to continue.");
      if (error.response?.status === 429) throw new Error("Too many requests. Please try again shortly.");
      if (error.response?.status === 503) throw new Error("The AI service isn’t set up yet.");
      // These statuses carry a message written for the traveler.
      const detail: unknown = error.response?.data?.error;
      if ([400, 422, 502].includes(error.response?.status ?? 0) && typeof detail === "string") throw new Error(detail);
      if (!error.response) throw new Error("Could not reach TERHAL. Please try again.");
    }
    throw new Error("The TERHAL service could not complete your request.");
  }
}
