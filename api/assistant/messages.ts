type RequestLike = {
  method?: string;
  headers: Record<string, string | string[] | undefined>;
  body?: unknown;
  socket?: { remoteAddress?: string };
};

type ResponseLike = {
  status?: (statusCode: number) => ResponseLike;
  json?: (body: unknown) => void;
  statusCode?: number;
  setHeader?: (name: string, value: string) => void;
  end?: (body: string) => void;
};

type AssistantRequest = {
  message?: unknown;
  category?: unknown;
  destinationId?: unknown;
};

const MAX_MESSAGE_LENGTH = 1_000;
const requestsByIp = new Map<string, number[]>();

function send(res: ResponseLike, statusCode: number, body: unknown) {
  if (res.status && res.json) {
    const response = res.status(statusCode);
    return response.json!(body);
  }
  res.statusCode = statusCode;
  res.setHeader?.("Content-Type", "application/json");
  res.end?.(JSON.stringify(body));
}

function isWithinRateLimit(ip: string) {
  const now = Date.now();
  const recent = (requestsByIp.get(ip) ?? []).filter((time) => now - time < 10 * 60_000);
  if (recent.length >= 12) return false;
  recent.push(now);
  requestsByIp.set(ip, recent);
  return true;
}

function outputText(value: unknown): string | undefined {
  if (!value || typeof value !== "object") return undefined;
  const record = value as Record<string, unknown>;
  if (typeof record.output_text === "string" && record.output_text.trim()) return record.output_text.trim();
  if (typeof record.text === "string" && record.text.trim()) return record.text.trim();

  for (const child of Object.values(record)) {
    if (Array.isArray(child)) {
      const text = child.map(outputText).find((item): item is string => Boolean(item));
      if (text) return text;
    } else {
      const text = outputText(child);
      if (text) return text;
    }
  }
  return undefined;
}

export default async function handler(req: RequestLike, res: ResponseLike) {
  res.setHeader?.("Cache-Control", "no-store");
  if (req.method !== "POST") return send(res, 405, { error: "Method not allowed." });

  const key = process.env.GEMINI_API_KEY;
  if (!key) return send(res, 503, { error: "The AI assistant is not configured." });

  const body = req.body as AssistantRequest | undefined;
  const message = typeof body?.message === "string" ? body.message.trim() : "";
  const category = typeof body?.category === "string" ? body.category : "travel";
  const destinationId = typeof body?.destinationId === "string" ? body.destinationId : "";
  if (!message || message.length > MAX_MESSAGE_LENGTH) {
    return send(res, 400, { error: "Please send a message of up to 1,000 characters." });
  }

  const forwarded = req.headers["x-forwarded-for"];
  const ip = (Array.isArray(forwarded) ? forwarded[0] : forwarded)?.split(",")[0]?.trim()
    || req.socket?.remoteAddress
    || "unknown";
  if (!isWithinRateLimit(ip)) {
    return send(res, 429, { error: "Please wait a few minutes before sending more messages." });
  }

  const model = process.env.GEMINI_MODEL || "gemini-3.5-flash-lite";
  const systemInstruction = [
    "You are the TERHAL travel companion.",
    "Give concise, practical travel suggestions.",
    `The selected category is ${category} and the selected destination id is ${destinationId || "unknown"}.`,
    "Do not claim that you made a reservation or verified live availability.",
  ].join(" ");

  try {
    const upstream = await fetch("https://generativelanguage.googleapis.com/v1beta/interactions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-goog-api-key": key,
        "Api-Revision": "2026-05-20",
      },
      body: JSON.stringify({
        model,
        input: message,
        system_instruction: systemInstruction,
        generation_config: { max_output_tokens: 350 },
      }),
    });
    const payload: unknown = await upstream.json().catch(() => null);
    if (!upstream.ok) {
      console.error("Gemini request failed", upstream.status);
      return send(res, 502, { error: "The AI service could not answer right now." });
    }

    const reply = outputText(payload);
    if (!reply) return send(res, 502, { error: "The AI service returned an empty response." });
    return send(res, 200, { reply });
  } catch (error) {
    console.error("Gemini request failed", error);
    return send(res, 502, { error: "The AI service could not be reached." });
  }
}
