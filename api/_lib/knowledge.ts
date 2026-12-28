/**
 * The knowledge base, and the scoring that picks passages out of it.
 *
 * Everything here is pure: the build script under `scripts/` uses it to cut the
 * Markdown in `knowledge/` into passages, and the server uses the same
 * functions to score them against a question. One set of rules, so what is
 * indexed and what is searched can never drift apart.
 */

/** One retrievable piece of text. A passage is read on its own, so it carries its own heading. */
export type Passage = {
  id: string;
  title: string;
  /** The cities this passage is about. Empty means it serves every city. */
  cities: string[];
  topic: string;
  text: string;
};

/** A passage as the committed index holds it: the vector is base64 of a Float32Array. */
export type IndexedPassage = Passage & { vector?: string };

export type KnowledgeIndex = {
  /** The embedding model that wrote the vectors, so a changed model is visible. */
  model: string;
  dimensions: number;
  builtAt: string;
  passages: IndexedPassage[];
};

/** Longest a passage may run before it is split again at a paragraph break. */
const MAX_PASSAGE_CHARS = 1_100;

type FrontMatter = { title?: string; city?: string; topic?: string };

/** Reads the `---` block at the top of a knowledge file. Unknown keys are ignored. */
export function parseFrontMatter(markdown: string): { meta: FrontMatter; body: string } {
  const match = /^---\r?\n([\s\S]*?)\r?\n---\r?\n?/.exec(markdown);
  if (!match) return { meta: {}, body: markdown };
  const meta: FrontMatter = {};
  for (const line of match[1]!.split(/\r?\n/)) {
    const pair = /^([A-Za-z]+)\s*:\s*(.*)$/.exec(line.trim());
    if (!pair) continue;
    const value = pair[2]!.trim();
    if (pair[1] === "title" || pair[1] === "city" || pair[1] === "topic") meta[pair[1]] = value;
  }
  return { meta, body: markdown.slice(match[0].length) };
}

/** Splits one passage's text at paragraph breaks, so no piece runs past the limit. */
function splitLongText(text: string): string[] {
  if (text.length <= MAX_PASSAGE_CHARS) return [text];
  const pieces: string[] = [];
  let current = "";
  for (const paragraph of text.split(/\n{2,}/)) {
    if (current && current.length + paragraph.length + 2 > MAX_PASSAGE_CHARS) {
      pieces.push(current);
      current = "";
    }
    current = current ? `${current}\n\n${paragraph}` : paragraph;
  }
  if (current) pieces.push(current);
  return pieces;
}

/**
 * Cuts one knowledge file into passages, one per `##` heading, splitting any
 * that runs long. `fileId` names the file, so a passage can be traced back.
 */
export function readKnowledgeFile(fileId: string, markdown: string): Passage[] {
  const { meta, body } = parseFrontMatter(markdown);
  const cities = (meta.city ?? "")
    .split(",")
    .map((name) => name.trim())
    .filter(Boolean);
  const topic = meta.topic ?? "travel";
  const fileTitle = meta.title ?? fileId;

  const passages: Passage[] = [];
  // Anything before the first `##` is a preamble, and belongs to no passage.
  for (const section of body.split(/^## +/m).slice(1)) {
    const lineBreak = section.indexOf("\n");
    const heading = (lineBreak === -1 ? section : section.slice(0, lineBreak)).trim();
    const text = (lineBreak === -1 ? "" : section.slice(lineBreak + 1)).trim();
    if (!heading || !text) continue;
    const title = heading.toLowerCase().includes(fileTitle.toLowerCase())
      ? heading
      : `${fileTitle} — ${heading}`;
    const slug = normalize(heading).replace(/ /g, "-");
    splitLongText(text).forEach((piece, part) => {
      passages.push({
        id: `${fileId}#${slug}${part ? `-${part + 1}` : ""}`,
        title,
        cities,
        topic,
        text: piece,
      });
    });
  }
  return passages;
}

/**
 * One spelling for comparing names across languages: case folded, Arabic letter
 * shapes and diacritics settled, and brackets and punctuation dropped, so
 * "مطعم هاشم (Hashem Restaurant)" and "Hashem restaurant" meet.
 */
export function normalize(value: string): string {
  return value
    .toLowerCase()
    .replace(/[\u064B-\u0652\u0670]/g, "")
    .replace(/[\u0622\u0623\u0625\u0671]/g, "\u0627")
    .replace(/\u0649/g, "\u064A")
    .replace(/\u0629/g, "\u0647")
    .replace(/[^\p{L}\p{N}\s]+/gu, " ")
    .replace(/\s+/g, " ")
    .trim();
}

/**
 * Whether a passage is allowed to answer for this trip. A passage with no city
 * serves every trip; one naming a city serves only that city, so advice about
 * Tokyo never answers a question asked in Paris.
 */
export function servesTrip(cities: string[], city: string, country: string): boolean {
  if (!cities.length) return true;
  const place = `${normalize(city)} ${normalize(country)}`.trim();
  if (!place) return false;
  return cities.some((name) => {
    const candidate = normalize(name);
    return Boolean(candidate) && (place.includes(candidate) || candidate.includes(place));
  });
}

/** The words a question and a passage are compared by when there are no vectors. */
function words(value: string): string[] {
  return normalize(value)
    .split(" ")
    .filter((word) => word.length > 2);
}

/**
 * How well a passage answers a question by its words alone, from 0 to 1. This is
 * the fallback for a missing index or an embedding call that failed: cruder than
 * a vector, and enough to keep the companion grounded instead of guessing.
 */
export function wordScore(
  question: string,
  passage: Pick<Passage, "title" | "topic" | "text">,
): number {
  const asked = new Set(words(question));
  if (!asked.size) return 0;
  const haystack = new Set(words(`${passage.title} ${passage.topic} ${passage.text}`));
  let shared = 0;
  for (const word of asked) if (haystack.has(word)) shared += 1;
  return shared / asked.size;
}

/** Closeness of two embedding vectors, from -1 to 1. Both are unit length already. */
export function cosine(a: Float32Array, b: Float32Array): number {
  let dot = 0;
  let lengthA = 0;
  let lengthB = 0;
  const shared = Math.min(a.length, b.length);
  for (let i = 0; i < shared; i++) {
    dot += a[i]! * b[i]!;
    lengthA += a[i]! * a[i]!;
    lengthB += b[i]! * b[i]!;
  }
  if (!lengthA || !lengthB) return 0;
  return dot / Math.sqrt(lengthA * lengthB);
}

/** Scales a vector to unit length, so a truncated embedding still compares honestly. */
export function toUnitLength(values: number[]): Float32Array {
  let length = 0;
  for (const value of values) length += value * value;
  const scale = length ? 1 / Math.sqrt(length) : 0;
  return Float32Array.from(values, (value) => value * scale);
}

export function encodeVector(values: number[]): string {
  return Buffer.from(toUnitLength(values).buffer).toString("base64");
}

export function decodeVector(encoded: string): Float32Array {
  const bytes = Buffer.from(encoded, "base64");
  // Copy, because a Buffer from the pool is not aligned for Float32Array.
  return new Float32Array(
    bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength),
  );
}

/** Keeps the best `limit` entries that score at least `floor`, highest first. */
export function pickBest<T>(
  scored: { item: T; score: number }[],
  limit: number,
  floor: number,
): T[] {
  return scored
    .filter((entry) => entry.score >= floor)
    .sort((a, b) => b.score - a.score)
    .slice(0, limit)
    .map((entry) => entry.item);
}
