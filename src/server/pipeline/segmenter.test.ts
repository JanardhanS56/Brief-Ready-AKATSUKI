import { describe, expect, it } from "vitest";
import { segment } from "./segmenter";

describe("segment", () => {
  it("returns empty array for empty or whitespace-only input", () => {
    expect(segment("")).toEqual([]);
    expect(segment("   \n\t  ")).toEqual([]);
  });

  it("splits sentences with exact offsets where text.slice(start, end) === text", () => {
    const input = "Hi! Can you build a modern website for my bakery quickly? Should have our menu.";
    const result = segment(input);

    expect(result.map((s) => s.text)).toEqual([
      "Hi!",
      "Can you build a modern website for my bakery quickly?",
      "Should have our menu.",
    ]);
    for (const s of result) {
      expect(input.slice(s.start, s.end)).toBe(s.text);
    }
  });

  it("splits on newlines while preserving exact offsets", () => {
    const input = "  First line without period\r\nSecond line!\n  Third line?  ";
    const result = segment(input);

    expect(result.map((s) => s.text)).toEqual([
      "First line without period",
      "Second line!",
      "Third line?",
    ]);
    for (const s of result) {
      expect(input.slice(s.start, s.end)).toBe(s.text);
    }
  });

  it("does not split inside abbreviations, decimals, URLs, or numbered lists", () => {
    const input =
      "1. Build a site like example.com for $5.50 per item, e.g. cakes and pies. Call Dr. Rao!";
    const result = segment(input);

    expect(result.map((s) => s.text)).toEqual([
      "1. Build a site like example.com for $5.50 per item, e.g. cakes and pies.",
      "Call Dr. Rao!",
    ]);
    for (const s of result) {
      expect(input.slice(s.start, s.end)).toBe(s.text);
    }
  });

  it("handles closing quotes, ellipsis, and trailing fragment without punctuation", () => {
    const input = 'He said "make it fast..." And then left';
    const result = segment(input);

    expect(result.map((s) => s.text)).toEqual(['He said "make it fast..."', "And then left"]);
    for (const s of result) {
      expect(input.slice(s.start, s.end)).toBe(s.text);
    }
  });

  it("does not split when abbreviations follow opening brackets or quotes", () => {
    const input =
      'Build a landing page (e.g. Stripe style) [i.e. clean] with "approx. 5 sections". Launch soon!';
    const result = segment(input);

    expect(result.map((s) => s.text)).toEqual([
      'Build a landing page (e.g. Stripe style) [i.e. clean] with "approx. 5 sections".',
      "Launch soon!",
    ]);
    for (const s of result) {
      expect(input.slice(s.start, s.end)).toBe(s.text);
    }
  });
});
