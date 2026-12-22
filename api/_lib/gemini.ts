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

/** Calls the Gemini Interactions API and returns the model's text. Throws on any failure. */
export async function askGemini(key: string, request: GeminiRequest): Promise<string> {
  const upstream = await fetch("https://generativelanguage.googleapis.com/v1beta/interactions", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-goog-api-key": key,
      "Api-Revision": "2026-05-20",
    },
    body: JSON.stringify({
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
    }),
    signal: AbortSignal.timeout(request.timeoutMs),
  });
  if (!upstream.ok) throw new Error(`Gemini responded with HTTP ${upstream.status}`);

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
