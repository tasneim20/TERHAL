import { askGemini } from "../_lib/gemini.js";
import { cleanText, createRateLimiter, sendError, send, type RequestLike, type ResponseLike } from "../_lib/http.js";

const MAX_MESSAGE_LENGTH = 1_000;
const withinRateLimit = createRateLimiter(12);

export default async function handler(req: RequestLike, res: ResponseLike) {
  res.setHeader?.("Cache-Control", "no-store");
  if (req.method !== "POST") return sendError(res, 405, "method_not_allowed", "Method not allowed.");

  const key = process.env.GEMINI_API_KEY;
  if (!key) return sendError(res, 503, "assistant_not_configured", "The AI assistant is not configured.");

  const body = req.body as Record<string, unknown> | undefined;
  const message = typeof body?.message === "string" ? body.message.trim() : "";
  if (!message || message.length > MAX_MESSAGE_LENGTH) {
    return sendError(res, 400, "bad_message", "Please send a message of up to 1,000 characters.");
  }
  if (!withinRateLimit(req)) {
    return sendError(res, 429, "assistant_rate_limited", "Please wait a few minutes before sending more messages.");
  }

  const category = cleanText(body?.category, 40) || "travel";
  const place = cleanText(body?.destinationName, 120) || cleanText(body?.destinationId, 120) || "unknown";
  const city = cleanText(body?.city, 80) || "unknown";
  const language = cleanText(body?.language, 5) === "ar" ? "Arabic" : "English";

  try {
    const reply = await askGemini(key, {
      input: message,
      systemInstruction: [
        "You are the TERHAL travel companion.",
        "Give concise, practical travel suggestions.",
        `The trip is in ${city}. The selected category is ${category} and the selected place is ${place}.`,
        `Answer in ${language}, whatever language the question is written in.`,
        "Do not claim that you made a reservation or verified live availability.",
      ].join(" "),
      maxOutputTokens: 350,
      timeoutMs: 14_000,
    });
    return send(res, 200, { reply });
  } catch (error) {
    console.error("Assistant request failed", error);
    return sendError(res, 502, "assistant_failed", "The AI service could not answer right now.");
  }
}
