type GeminiRequest = {
  input: string;
  systemInstruction: string;
  maxOutputTokens: number;
  timeoutMs: number;
  /** JSON Schema. When set, the reply text is JSON. */
  schema?: Record<string, unknown>;
  thinkingLevel?: "minimal" | "low";
};

type Interaction = {
  status?: string;
  steps?: { type?: string; content?: { type?: string; text?: string }[] }[];
};

/** Gemini is briefly unavailable or rate limited; the same request may succeed shortly. */
const RETRYABLE = new Set([429, 500, 502, 503, 504]);
const RETRY_DELAYS_MS = [700, 2_000];

/** Reads the reason Gemini gives for a failure, for the server log only. */
async function readError(upstream: Response): Promise<string> {
  const body = await upstream.text().catch(() => "");
  try {
    // Google answers with an error object, or with an array holding one.
    const parsed: unknown = JSON.parse(body);
    const first = (Array.isArray(parsed) ? parsed[0] : parsed) as { error?: { message?: string } } | null;
    const message = first?.error?.message;
    if (message) return message.slice(0, 300);
  } catch {
    // Not JSON; fall back to the raw body below.
  }
  return body.replace(/\s+/g, " ").trim().slice(0, 300) || "no details";
}

/**
 * Calls the Gemini Interactions API and returns the model's text. Throws on any
 * failure, retrying while Gemini is overloaded and time remains.
 */
export async function askGemini(key: string, request: GeminiRequest): Promise<string> {
  const deadline = Date.now() + request.timeoutMs;
  const body = JSON.stringify({
    model: process.env.GEMINI_MODEL || "gemini-3.5-flash-lite",
    input: request.input,
    system_instruction: request.systemInstruction,
    store: false,
    generation_config: {
      max_output_tokens: request.maxOutputTokens,
      ...(request.thinkingLevel && { thinking_level: request.thinkingLevel }),
    },
    ...(request.schema && {
      response_format: { type: "text", mime_type: "application/json", schema: request.schema },
    }),
  });

  let upstream: Response | undefined;
  for (let attempt = 0; ; attempt++) {
    const remaining = deadline - Date.now();
    if (remaining <= 0) throw new Error("Gemini did not respond in time");
    upstream = await fetch("https://generativelanguage.googleapis.com/v1beta/interactions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-goog-api-key": key,
        "Api-Revision": "2026-05-20",
      },
      body,
      signal: AbortSignal.timeout(remaining),
    });
    if (upstream.ok) break;

    const reason = await readError(upstream);
    const delay = RETRY_DELAYS_MS[attempt];
    if (!RETRYABLE.has(upstream.status) || delay === undefined || Date.now() + delay >= deadline) {
      throw new Error(`Gemini responded with HTTP ${upstream.status}: ${reason}`);
    }
    console.warn(`Gemini responded with HTTP ${upstream.status}, retrying: ${reason}`);
    await new Promise((resolve) => setTimeout(resolve, delay));
  }

  const payload = await upstream.json() as Interaction;
  // Only model_output steps hold the answer; thought steps also carry text.
  const text = (payload.steps ?? [])
    .filter((step) => step.type === "model_output")
    .flatMap((step) => step.content ?? [])
    .map((part) => (part.type === "text" ? part.text ?? "" : ""))
    .join("")
    .trim();
  if (!text) throw new Error(`Gemini returned no text (status: ${payload.status ?? "unknown"})`);
  return text;
}
