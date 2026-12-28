/**
 * Turns text into vectors with Gemini's embedding model, so a question can be
 * matched against the knowledge base by meaning rather than by wording. The
 * same model writes the committed index and reads a question, and the index
 * records which model that was: vectors from two models cannot be compared.
 *
 * This module only speaks to Gemini. Scoring a vector, and scaling one to unit
 * length, belong to `knowledge.ts`; nothing is imported here so that the build
 * script can run this file directly under Node.
 */

export const EMBEDDING_MODEL = process.env.GEMINI_EMBEDDING_MODEL || "gemini-embedding-001";

/**
 * Shorter vectors than the model's full width. The model is trained so a
 * truncated vector still carries the meaning, and at a thousandth the size this
 * keeps the committed index small enough to read.
 */
export const EMBEDDING_DIMENSIONS = 768;

/** What a passage is for: a stored document, or the question being asked of it. */
export type EmbeddingPurpose = "RETRIEVAL_DOCUMENT" | "RETRIEVAL_QUERY";

/** Gemini takes at most 100 texts at a time; well short of it leaves room for long passages. */
const BATCH_SIZE = 50;
const RETRYABLE = new Set([429, 500, 502, 503, 504]);
const RETRY_DELAYS_MS = [500, 1_500];

type EmbedResponse = { embeddings?: { values?: number[] }[] };

async function embedBatch(
  key: string,
  texts: string[],
  purpose: EmbeddingPurpose,
  deadline: number,
): Promise<number[][]> {
  const body = JSON.stringify({
    requests: texts.map((text) => ({
      model: `models/${EMBEDDING_MODEL}`,
      content: { parts: [{ text }] },
      taskType: purpose,
      outputDimensionality: EMBEDDING_DIMENSIONS,
    })),
  });

  for (let attempt = 0; ; attempt++) {
    const remaining = deadline - Date.now();
    if (remaining <= 0) throw new Error("Embedding did not respond in time");
    const upstream = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${EMBEDDING_MODEL}:batchEmbedContents`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-goog-api-key": key },
        body,
        signal: AbortSignal.timeout(remaining),
      },
    );

    if (upstream.ok) {
      const payload = (await upstream.json()) as EmbedResponse;
      const vectors = (payload.embeddings ?? []).map((embedding) => embedding.values ?? []);
      if (vectors.length !== texts.length) {
        throw new Error(`Embedding returned ${vectors.length} vectors for ${texts.length} texts`);
      }
      // An empty vector would score the same against everything, which is worse than no answer.
      if (vectors.some((vector) => !vector.length))
        throw new Error("Embedding returned an empty vector");
      return vectors;
    }

    const delay = RETRY_DELAYS_MS[attempt];
    if (!RETRYABLE.has(upstream.status) || delay === undefined || Date.now() + delay >= deadline) {
      throw new Error(`Embedding responded with HTTP ${upstream.status}`);
    }
    await new Promise((resolve) => setTimeout(resolve, delay));
  }
}

/** Embeds every text, in order, in as few calls as the batch limit allows. */
export async function embedTexts(
  key: string,
  texts: string[],
  purpose: EmbeddingPurpose,
  timeoutMs = 8_000,
): Promise<number[][]> {
  if (!texts.length) return [];
  const deadline = Date.now() + timeoutMs;
  const vectors: number[][] = [];
  for (let start = 0; start < texts.length; start += BATCH_SIZE) {
    vectors.push(
      ...(await embedBatch(key, texts.slice(start, start + BATCH_SIZE), purpose, deadline)),
    );
  }
  return vectors;
}
