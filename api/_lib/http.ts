export type RequestLike = {
  method?: string;
  headers: Record<string, string | string[] | undefined>;
  body?: unknown;
  socket?: { remoteAddress?: string };
};

export type ResponseLike = {
  status?: (statusCode: number) => ResponseLike;
  json?: (body: unknown) => void;
  statusCode?: number;
  setHeader?: (name: string, value: string) => void;
  end?: (body: string) => void;
};

export type ApiHandler = (req: RequestLike, res: ResponseLike) => Promise<void>;

/** The failures a traveler can see, so the browser shows them in its own language. */
export type ErrorCode =
  | "trip_not_configured"
  | "assistant_not_configured"
  | "missing_destination"
  | "bad_days"
  | "bad_date"
  | "bad_message"
  | "bad_place"
  | "trip_rate_limited"
  | "assistant_rate_limited"
  | "photo_rate_limited"
  | "unknown_destination"
  | "trip_failed"
  | "assistant_failed"
  | "method_not_allowed";

/** Answers with an English message and the code the browser translates. */
export function sendError(res: ResponseLike, statusCode: number, code: ErrorCode, error: string) {
  send(res, statusCode, { error, code });
}

export function send(res: ResponseLike, statusCode: number, body: unknown): void {
  if (res.status && res.json) {
    res.status(statusCode).json!(body);
    return;
  }
  res.statusCode = statusCode;
  res.setHeader?.("Content-Type", "application/json");
  res.end?.(JSON.stringify(body));
}

/** Lightweight per-instance guardrail: `max` requests per address every ten minutes. */
export function createRateLimiter(max: number) {
  const requestsByIp = new Map<string, number[]>();
  return (req: RequestLike) => {
    const forwarded = req.headers["x-forwarded-for"];
    const ip = (Array.isArray(forwarded) ? forwarded[0] : forwarded)?.split(",")[0]?.trim()
      || req.socket?.remoteAddress
      || "unknown";
    const now = Date.now();
    const recent = (requestsByIp.get(ip) ?? []).filter((time) => now - time < 10 * 60_000);
    if (recent.length >= max) return false;
    recent.push(now);
    requestsByIp.set(ip, recent);
    return true;
  };
}

/** Reads a client-supplied string as one trimmed, length-limited line. */
export function cleanText(value: unknown, maxLength: number) {
  return typeof value === "string" ? value.replace(/\s+/g, " ").trim().slice(0, maxLength) : "";
}
