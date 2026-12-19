function readApiBaseUrl(value: string | undefined) {
  const candidate = value?.trim();
  if (!candidate) return undefined;

  // `/api` is a same-origin serverless endpoint. It keeps provider keys out of
  // the browser when TERHAL is deployed with its accompanying API function.
  if (candidate === "/api") return candidate;

  try {
    const url = new URL(candidate);
    const local = ["localhost", "127.0.0.1", "[::1]"].includes(url.hostname);
    if ((url.protocol !== "https:" && !(local && url.protocol === "http:")) ||
        url.username || url.password || url.search || url.hash) return undefined;
    return url.href.replace(/\/+$/, "");
  } catch {
    return undefined;
  }
}

export const apiBaseUrl = readApiBaseUrl(import.meta.env.VITE_API_BASE_URL);
