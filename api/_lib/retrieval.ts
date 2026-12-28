/**
 * Retrieval: what the travel companion is allowed to answer from.
 *
 * Two sources are searched for every question. The traveler's own itinerary,
 * which arrives with the request because it lives in their browser, and the
 * committed knowledge base. The passages that match are handed to the model as
 * reference text, so an answer rests on the trip in front of the traveler and
 * on written notes, rather than on whatever the model recalls about a city.
 *
 * Nothing here can fail the request. A missing index, a missing key or an
 * embedding call that does not answer falls back to matching words, and in the
 * worst case the companion answers as it did before any of this existed.
 */
import { createHash } from "node:crypto";
import { embedTexts } from "./embeddings.js";
import { knowledgeIndex } from "./knowledge-index.js";
import {
  cosine,
  decodeVector,
  pickBest,
  servesTrip,
  toUnitLength,
  wordScore,
  type IndexedPassage,
  type Passage,
} from "./knowledge.js";

/** One stop of the traveler's itinerary, as the browser sends it. */
export type TripStop = {
  id: string;
  name: string;
  area: string;
  layer: string;
  time: string;
  day: number;
  description: string;
  reason: string;
  tip: string;
};

export type TripContext = {
  city: string;
  country: string;
  dayTitles: string[];
  stops: TripStop[];
};

/** How many passages of each kind an answer is given. Enough to ground it, few enough to read. */
const KNOWLEDGE_LIMIT = 3;
const STOP_LIMIT = 4;

/**
 * How close a passage has to be to count. Vectors and words score on different
 * scales, so each has its own floor: unrelated text sits near zero either way,
 * and the floor is what keeps advice about a tram out of a question about food.
 */
const VECTOR_FLOOR = 0.4;
const WORD_FLOOR = 0.12;

/** The whole reference block, so a long itinerary cannot crowd out the question. */
const CONTEXT_CHAR_LIMIT = 3_500;

/** How long retrieval may take before the question is answered without it. */
const EMBEDDING_TIMEOUT_MS = 6_000;

/**
 * Vectors for itineraries already seen, keyed by the stops themselves. A
 * conversation asks several questions about one trip, and this is what keeps
 * all but the first from re-embedding it. The map lives as long as the server
 * instance; an itinerary that changes simply misses and is embedded again.
 */
const stopVectorCache = new Map<string, Float32Array[]>();
const STOP_CACHE_LIMIT = 16;

function remember(fingerprint: string, vectors: Float32Array[]) {
  if (stopVectorCache.size >= STOP_CACHE_LIMIT) {
    const oldest = stopVectorCache.keys().next().value;
    if (oldest !== undefined) stopVectorCache.delete(oldest);
  }
  stopVectorCache.set(fingerprint, vectors);
}

/** Turns each stop into a passage, worded the way the knowledge base is. */
function stopPassages(trip: TripContext): Passage[] {
  return trip.stops.map((stop) => {
    const dayTitle = trip.dayTitles[stop.day - 1];
    const where = [stop.layer, stop.area].filter(Boolean).join(", ");
    return {
      id: stop.id,
      title: `Day ${stop.day}${dayTitle ? ` (${dayTitle})` : ""}, ${stop.time} — ${stop.name}${
        where ? ` (${where})` : ""
      }`,
      cities: [trip.city],
      topic: "itinerary",
      text: [stop.description, stop.reason, stop.tip && `Tip: ${stop.tip}`]
        .filter(Boolean)
        .join(" "),
    };
  });
}

/** What is embedded and what the model reads: the heading, then the passage. */
function passageText(passage: Passage): string {
  return `${passage.title} (${passage.topic})\n\n${passage.text}`;
}

function fingerprint(passages: Passage[]): string {
  return createHash("sha256").update(passages.map(passageText).join("\n")).digest("base64");
}

type Scored = { item: Passage; score: number };

function scoreByWords(question: string, passages: Passage[]): Scored[] {
  return passages.map((item) => ({ item, score: wordScore(question, item) }));
}

/**
 * Scores both sources against the question by meaning. Needs an index built
 * with vectors and a key; throws if Gemini does not answer, and the caller then
 * falls back to words.
 */
async function scoreByMeaning(
  key: string,
  question: string,
  knowledge: IndexedPassage[],
  stops: Passage[],
): Promise<{ knowledge: Scored[]; stops: Scored[] }> {
  const stopKey = fingerprint(stops);
  const cachedStops = stopVectorCache.get(stopKey);
  const [[questionVector], freshStops] = await Promise.all([
    embedTexts(key, [question], "RETRIEVAL_QUERY", { timeoutMs: EMBEDDING_TIMEOUT_MS }),
    cachedStops
      ? Promise.resolve([])
      : embedTexts(key, stops.map(passageText), "RETRIEVAL_DOCUMENT", { timeoutMs: EMBEDDING_TIMEOUT_MS }),
  ]);
  if (!questionVector) throw new Error("Embedding returned no vector for the question");
  const asked = toUnitLength(questionVector);

  const stopVectors = cachedStops ?? freshStops.map(toUnitLength);
  if (!cachedStops && stopVectors.length) remember(stopKey, stopVectors);

  return {
    knowledge: knowledge.map((item) => ({
      item,
      score: item.vector ? cosine(asked, decodeVector(item.vector)) : 0,
    })),
    stops: stops.map((item, index) => ({
      item,
      score: stopVectors[index] ? cosine(asked, stopVectors[index]!) : 0,
    })),
  };
}

/** Lays the chosen passages out for the model, and stops at the character limit. */
function buildBlock(trip: TripContext, knowledge: Passage[], stops: Passage[]): string {
  const sections: string[] = [];
  let budget = CONTEXT_CHAR_LIMIT;
  const add = (passages: Passage[], open: string, close: string) => {
    const body: string[] = [];
    for (const passage of passages) {
      const piece = `## ${passage.title}\n${passage.text}`;
      if (piece.length > budget) break;
      budget -= piece.length;
      body.push(piece);
    }
    if (body.length) sections.push(`${open}\n${body.join("\n\n")}\n${close}`);
  };
  // The itinerary goes first: it is the traveler's own plan, and the shorter of the two.
  add(stops, `<itinerary city="${trip.city}" country="${trip.country}">`, "</itinerary>");
  add(knowledge, "<travel_notes>", "</travel_notes>");
  return sections.join("\n\n");
}

export type Retrieved = {
  /** The reference text for the model, or empty when nothing matched. */
  block: string;
  /** How the passages were chosen, for the server log. */
  mode: "vectors" | "words" | "none";
};

/**
 * Finds the passages that answer this question, from the itinerary and the
 * knowledge base. `openStopId` is the stop the traveler is looking at, which is
 * always included: it is the subject of the question even when it is not in it.
 */
export async function retrieve(
  key: string,
  question: string,
  trip: TripContext,
  openStopId?: string,
): Promise<Retrieved> {
  const knowledge = knowledgeIndex.passages.filter((passage) =>
    servesTrip(passage.cities, trip.city, trip.country),
  );
  const stops = stopPassages(trip);
  if (!knowledge.length && !stops.length) return { block: "", mode: "none" };

  const embedded = Boolean(knowledgeIndex.model) && knowledge.every((passage) => passage.vector);
  let mode: Retrieved["mode"] = "words";
  let scored: { knowledge: Scored[]; stops: Scored[] } = {
    knowledge: scoreByWords(question, knowledge),
    stops: scoreByWords(question, stops),
  };
  if (embedded) {
    try {
      scored = await scoreByMeaning(key, question, knowledge, stops);
      mode = "vectors";
    } catch (error) {
      console.warn("Retrieval fell back to matching words", error);
    }
  }

  const open = stops.filter((passage) => passage.id === openStopId);
  const nearby = pickBest(
    scored.stops.filter((entry) => entry.item.id !== openStopId),
    STOP_LIMIT - open.length,
    mode === "vectors" ? VECTOR_FLOOR : WORD_FLOOR,
  );
  const notes = pickBest(
    scored.knowledge,
    KNOWLEDGE_LIMIT,
    mode === "vectors" ? VECTOR_FLOOR : WORD_FLOOR,
  );

  const block = buildBlock(trip, notes, [...open, ...nearby]);
  return { block, mode: block ? mode : "none" };
}
