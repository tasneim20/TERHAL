import { describe, expect, it } from "vitest";
import {
  cosine,
  decodeVector,
  encodeVector,
  normalize,
  parseFrontMatter,
  pickBest,
  readKnowledgeFile,
  servesTrip,
  wordScore,
} from "../knowledge";
import { knowledgeIndex } from "../knowledge-index";

const file = `---
title: Paris
city: Paris, باريس
topic: city
---

Everything above the first heading is a preamble.

## Getting around Paris

The metro reaches nearly every corner.

## Paris museums

The Louvre is too large for one visit.
`;

describe("reading a knowledge file", () => {
  it("reads the front matter and drops what it does not know", () => {
    const { meta, body } = parseFrontMatter("---\ntitle: Paris\nnonsense: x\n---\nBody.\n");
    expect(meta).toEqual({ title: "Paris" });
    expect(body).toBe("Body.\n");
  });

  it("leaves a file with no front matter alone", () => {
    expect(parseFrontMatter("## Heading\nBody.")).toEqual({ meta: {}, body: "## Heading\nBody." });
  });

  it("makes one passage per heading, and no passage of the preamble", () => {
    const passages = readKnowledgeFile("cities/paris", file);
    expect(passages).toHaveLength(2);
    expect(passages[0]!.text).toBe("The metro reaches nearly every corner.");
    expect(passages[0]!.cities).toEqual(["Paris", "باريس"]);
    expect(passages[0]!.topic).toBe("city");
  });

  it("names the city in a heading that does not, and leaves one that does", () => {
    const [transport, museums] = readKnowledgeFile("cities/paris", file);
    expect(transport!.title).toBe("Getting around Paris");
    expect(museums!.title).toBe("Paris museums");
    expect(
      readKnowledgeFile("x", "---\ntitle: Paris\n---\n## Where to eat\nSomewhere.")[0]!.title,
    ).toBe("Paris — Where to eat");
  });

  it("splits a long passage at a paragraph break, and keeps every word", () => {
    const paragraph = `${"word ".repeat(100)}end.`;
    const long = `---\ntitle: Long\n---\n## Heading\n${paragraph}\n\n${paragraph}\n\n${paragraph}`;
    const passages = readKnowledgeFile("long", long);
    expect(passages.length).toBeGreaterThan(1);
    expect(passages.every((passage) => passage.text.length <= 1_100)).toBe(true);
    expect(passages.map((passage) => passage.id)).toEqual(["long#heading", "long#heading-2"]);
    expect(passages.map((passage) => passage.text).join("\n\n")).toBe(
      [paragraph, paragraph, paragraph].join("\n\n"),
    );
  });
});

describe("matching a name across languages", () => {
  it("settles Arabic letter shapes, case and brackets", () => {
    expect(normalize("مَطعَم هاشِم (Hashem Restaurant)")).toBe("مطعم هاشم hashem restaurant");
    expect(normalize("Café de Flore!")).toBe("café de flore");
    expect(normalize("إسطنبول")).toBe(normalize("اسطنبول"));
  });

  it("serves every trip from a passage that names no city", () => {
    expect(servesTrip([], "Paris", "France")).toBe(true);
    expect(servesTrip([], "", "")).toBe(true);
  });

  it("serves a city's passage to that city, in either language", () => {
    expect(servesTrip(["Paris", "باريس"], "Paris", "France")).toBe(true);
    expect(servesTrip(["Paris", "باريس"], "باريس", "فرنسا")).toBe(true);
    expect(servesTrip(["Tokyo"], "Paris", "France")).toBe(false);
  });

  it("matches a country when that is all the passage names", () => {
    expect(servesTrip(["Japan"], "Osaka", "Japan")).toBe(true);
  });
});

describe("scoring", () => {
  it("scores a passage by the share of the question's words it carries", () => {
    const passage = {
      title: "Getting around Paris",
      topic: "transport",
      text: "The metro reaches every corner.",
    };
    expect(wordScore("metro corner", passage)).toBe(1);
    expect(wordScore("halal butcher", passage)).toBe(0);
    expect(wordScore("", passage)).toBe(0);
  });

  it("keeps the best few above the floor, highest first", () => {
    const scored = [
      { item: "c", score: 0.1 },
      { item: "a", score: 0.9 },
      { item: "b", score: 0.5 },
    ];
    expect(pickBest(scored, 2, 0.2)).toEqual(["a", "b"]);
    expect(pickBest(scored, 5, 0.95)).toEqual([]);
  });

  it("carries a vector through base64 unchanged, to unit length", () => {
    const vector = decodeVector(encodeVector([3, 0, 4]));
    expect(vector).toHaveLength(3);
    expect(vector[0]).toBeCloseTo(0.6);
    expect(vector[2]).toBeCloseTo(0.8);
    expect(cosine(vector, vector)).toBeCloseTo(1);
    expect(cosine(vector, decodeVector(encodeVector([-3, 0, -4])))).toBeCloseTo(-1);
    expect(cosine(vector, decodeVector(encodeVector([0, 1, 0])))).toBeCloseTo(0);
  });

  it("reads a vector of every zero as no closeness rather than as an error", () => {
    expect(cosine(decodeVector(encodeVector([0, 0])), decodeVector(encodeVector([1, 0])))).toBe(0);
  });
});

describe("the committed index", () => {
  it("holds the knowledge base, with every passage readable on its own", () => {
    expect(knowledgeIndex.passages.length).toBeGreaterThan(20);
    for (const passage of knowledgeIndex.passages) {
      expect(passage.title.length).toBeGreaterThan(3);
      expect(passage.text.length).toBeGreaterThan(40);
      expect(passage.id).toMatch(/^[\w/-]+#/);
    }
  });

  it("names every passage's id only once", () => {
    const ids = knowledgeIndex.passages.map((passage) => passage.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it("carries a vector for every passage, or for none, and never only some", () => {
    const embedded = knowledgeIndex.passages.filter((passage) => passage.vector).length;
    expect([0, knowledgeIndex.passages.length]).toContain(embedded);
    expect(Boolean(knowledgeIndex.model)).toBe(embedded > 0);
  });

  it("serves general knowledge to a city it has no file for", () => {
    const served = knowledgeIndex.passages.filter((passage) =>
      servesTrip(passage.cities, "Lisbon", "Portugal"),
    );
    expect(served.length).toBeGreaterThan(10);
    expect(served.every((passage) => passage.cities.length === 0)).toBe(true);
  });
});
