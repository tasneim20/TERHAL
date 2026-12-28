import { afterEach, describe, expect, it, vi } from "vitest";
import { embedTexts } from "../embeddings";

type Call = {
  url: string;
  body: { requests: { taskType: string; content: { parts: { text: string }[] } }[] };
};

/** Answers like Gemini, recording what it was asked for. */
function stubGemini(answers: (calls: Call[]) => Response[]) {
  const calls: Call[] = [];
  const queue = answers(calls);
  vi.stubGlobal("fetch", (url: string, init: { body: string }) => {
    calls.push({ url, body: JSON.parse(init.body) });
    return Promise.resolve(queue.shift() ?? new Response("{}", { status: 500 }));
  });
  return calls;
}

function vectors(count: number) {
  return Response.json({
    embeddings: Array.from({ length: count }, () => ({ values: [1, 0, 0] })),
  });
}

afterEach(() => vi.unstubAllGlobals());

describe("asking Gemini for vectors", () => {
  it("asks for nothing when there is nothing to embed", async () => {
    const calls = stubGemini(() => []);
    expect(await embedTexts("key", [], "RETRIEVAL_QUERY")).toEqual([]);
    expect(calls).toHaveLength(0);
  });

  it("sends the texts in one call, with what they are for", async () => {
    const calls = stubGemini(() => [vectors(2)]);
    const result = await embedTexts("key", ["a question", "a passage"], "RETRIEVAL_QUERY");
    expect(result).toEqual([
      [1, 0, 0],
      [1, 0, 0],
    ]);
    expect(calls).toHaveLength(1);
    expect(calls[0]!.url).toContain(":batchEmbedContents");
    expect(calls[0]!.body.requests.map((request) => request.taskType)).toEqual([
      "RETRIEVAL_QUERY",
      "RETRIEVAL_QUERY",
    ]);
    expect(calls[0]!.body.requests[1]!.content.parts[0]!.text).toBe("a passage");
  });

  it("splits more texts than one call may carry, and keeps them in order", async () => {
    const calls = stubGemini(() => [vectors(50), vectors(10)]);
    const result = await embedTexts(
      "key",
      Array.from({ length: 60 }, (_, index) => `text ${index}`),
      "RETRIEVAL_DOCUMENT",
    );
    expect(result).toHaveLength(60);
    expect(calls.map((call) => call.body.requests.length)).toEqual([50, 10]);
  });

  it("tries again while Gemini is overloaded", async () => {
    const calls = stubGemini(() => [new Response("", { status: 503 }), vectors(1)]);
    expect(await embedTexts("key", ["a question"], "RETRIEVAL_QUERY")).toHaveLength(1);
    expect(calls).toHaveLength(2);
  });

  it("waits as long as it is told to between tries", async () => {
    const calls = stubGemini(() => [
      new Response("", { status: 429 }),
      new Response("", { status: 429 }),
      vectors(1),
    ]);
    const result = await embedTexts("key", ["a passage"], "RETRIEVAL_DOCUMENT", {
      retryDelaysMs: [1, 1],
    });
    expect(result).toHaveLength(1);
    expect(calls).toHaveLength(3);
  });

  it("stops once it has waited every time it was given", async () => {
    const calls = stubGemini(() => [new Response("", { status: 429 }), new Response("", { status: 429 })]);
    await expect(embedTexts("key", ["a passage"], "RETRIEVAL_DOCUMENT", { retryDelaysMs: [1] }))
      .rejects.toThrow("HTTP 429");
    expect(calls).toHaveLength(2);
  });

  it("gives up on a refusal rather than retrying it", async () => {
    const calls = stubGemini(() => [new Response("", { status: 400 })]);
    await expect(embedTexts("key", ["a question"], "RETRIEVAL_QUERY")).rejects.toThrow("HTTP 400");
    expect(calls).toHaveLength(1);
  });

  it("refuses an answer that does not line up with the question", async () => {
    stubGemini(() => [vectors(1)]);
    await expect(embedTexts("key", ["one", "two"], "RETRIEVAL_QUERY")).rejects.toThrow(
      "1 vectors for 2 texts",
    );
  });

  it("refuses an empty vector, which would score against everything the same", async () => {
    stubGemini(() => [Response.json({ embeddings: [{ values: [] }] })]);
    await expect(embedTexts("key", ["one"], "RETRIEVAL_QUERY")).rejects.toThrow("an empty vector");
  });
});
