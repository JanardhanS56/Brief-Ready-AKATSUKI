import { describe, expect, it } from "vitest";
import type { Lexicon } from "@/contracts";
import { getLexicon } from "@/shared/data";
import { findVagueTerms, parseEntities } from "./rules";

describe("findVagueTerms", () => {
  it("matches case-insensitively with whole-word boundaries", () => {
    const text = "Build a MODERN website QUICKLY without being modernized or asapish.";
    const hits = findVagueTerms(text, getLexicon());

    expect(hits).toEqual([
      { term: "modern", start: 8, end: 14 },
      { term: "quickly", start: 23, end: 30 },
    ]);
    for (const hit of hits) {
      expect(text.slice(hit.start, hit.end).toLowerCase()).toBe(hit.term);
    }
  });

  it("matches multi-word terms across flexible whitespace and prefers longer matches", () => {
    const lexicon: Lexicon = {
      version: 1,
      terms: [
        { term: "soon", category: "time" },
        { term: "as soon as possible", category: "time" },
        { term: "user friendly", category: "style" },
      ],
    };
    const text = "Make it user  friendly and launch as soon\nas possible.";
    const hits = findVagueTerms(text, lexicon);

    expect(hits).toEqual([
      { term: "user friendly", start: 8, end: 22 },
      { term: "as soon as possible", start: 34, end: 53 },
    ]);
  });

  it("returns empty array for empty input or lexicon", () => {
    expect(findVagueTerms("", getLexicon())).toEqual([]);
    expect(findVagueTerms("modern", { version: 1, terms: [] })).toEqual([]);
  });
});

describe("parseEntities", () => {
  it("parses dates via chrono-node, currencies, counts, and standalone numbers", () => {
    const text = "Need 3-5 pages by May 15, 2027 for $2,500 (max 2 revisions, code 42).";
    const entities = parseEntities(text);

    expect(entities.map((e) => ({ kind: e.kind, text: e.text }))).toEqual([
      { kind: "count", text: "3-5 pages" },
      { kind: "date", text: "May 15, 2027" },
      { kind: "currency", text: "$2,500" },
      { kind: "count", text: "2 revisions" },
      { kind: "number", text: "42" },
    ]);
    for (const entity of entities) {
      expect(text.slice(entity.start, entity.end)).toBe(entity.text);
    }
  });

  it("handles currency codes and short k-suffixes without duplicating numbers", () => {
    const text = "Budget is 1500 USD or $2k total.";
    const entities = parseEntities(text);

    expect(entities.map((e) => ({ kind: e.kind, text: e.text }))).toEqual([
      { kind: "currency", text: "1500 USD" },
      { kind: "currency", text: "$2k" },
    ]);
  });

  it("returns empty array for empty text", () => {
    expect(parseEntities("")).toEqual([]);
  });
});
