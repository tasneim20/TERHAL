import axios from "axios";
import { apiBaseUrl as baseURL } from "@/lib/env";
import { en } from "@/i18n/en";
import { ApiError, readCode } from "./apiError";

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
  if (!baseURL) throw new ApiError("notConfigured");
  if (path.startsWith("//") || path.includes("\\")) throw new ApiError("invalidPath");
  try {
    const response = await client.request<T>({ method, url: path, data, signal, ...(timeout && { timeout }) });
    return response.data;
  } catch (error) {
    if (axios.isAxiosError(error)) {
      // The API names the failure with a code the browser translates.
      const code = readCode(error.response?.data?.code, en);
      const status = error.response?.status ?? 0;
      if (code && [400, 422, 429, 502, 503].includes(status)) throw new ApiError("generic", code);
      if (status === 401) throw new ApiError("signIn");
      if (status === 429) throw new ApiError("tooMany");
      if (status === 503) throw new ApiError("aiNotSetUp");
      if (!error.response) throw new ApiError("unreachable");
    }
    throw new ApiError("generic");
  }
}
