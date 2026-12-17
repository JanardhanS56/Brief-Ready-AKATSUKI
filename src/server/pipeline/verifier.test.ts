import { describe, expect, it } from "vitest";
import { verifyQuote } from "./verifier";

describe("verifyQuote", () => {
  it("accepts an exact quote at matching offsets", () => {
    const text = "Build a modern website quickly";
    const ev = verifyQuote(text, { quote: "website", start: 15, end: 22 }, "request");
    expect(ev).toEqual({ quote: "website", start: 15, end: 22, source: "request" });
  });

  it("recomputes offsets when model offsets are wrong (D-1)", () => {
    const text = "Build a modern website quickly";
    const ev = verifyQuote(text, { quote: "modern", start: 0, end: 3 }, "request");
    expect(ev).toEqual({ quote: "modern", start: 8, end: 14, source: "request" });
  });

  it("normalises whitespace and case while preserving original slice and offsets", () => {
    const text = "Need   a\nModern\tWebsite by Friday.";
    const ev = verifyQuote(text, { quote: "modern   website", start: 0, end: 0 }, "reply");
    expect(ev).toEqual({
      quote: "Modern\tWebsite",
      start: 9,
      end: 23,
      source: "reply",
    });
    expect(text.slice(ev!.start, ev!.end)).toBe(ev!.quote);
  });

  it("rejects empty and whitespace-only quotes", () => {
    const text = "Build a modern website";
    expect(verifyQuote(text, { quote: "", start: 0, end: 0 }, "request")).toBeNull();
    expect(verifyQuote(text, { quote: "   \n\t ", start: 0, end: 5 }, "request")).toBeNull();
  });

  it("rejects fake quotes not present in the source", () => {
    const text = "Build a modern website quickly";
    expect(verifyQuote(text, { quote: "mobile app", start: 8, end: 18 }, "request")).toBeNull();
    expect(verifyQuote(text, { quote: "$5,000 budget", start: 0, end: 13 }, "request")).toBeNull();
  });

  it("rejects paraphrased quotes", () => {
    const text = "We need it delivered before next month.";
    expect(
      verifyQuote(text, { quote: "delivered by next month", start: 11, end: 34 }, "request"),
    ).toBeNull();
    expect(verifyQuote(text, { quote: "ASAP", start: 0, end: 4 }, "request")).toBeNull();
  });

  it("rejects partial-word matches even with matching offsets", () => {
    const text = "Build a modern website for our storefront";
    expect(verifyQuote(text, { quote: "web", start: 15, end: 18 }, "request")).toBeNull();
    expect(verifyQuote(text, { quote: "site", start: 18, end: 22 }, "request")).toBeNull();
    expect(verifyQuote(text, { quote: "store", start: 31, end: 36 }, "request")).toBeNull();
    expect(verifyQuote(text, { quote: "oder", start: 9, end: 13 }, "request")).toBeNull();
  });

  it("rejects partial-number matches inside larger numbers", () => {
    const text = "The budget is $5,000 total.";
    expect(verifyQuote(text, { quote: "$5,00", start: 14, end: 19 }, "request")).toBeNull();
    expect(verifyQuote(text, { quote: "$5,000", start: 0, end: 0 }, "request")).toEqual({
      quote: "$5,000",
      start: 14,
      end: 20,
      source: "request",
    });
  });

  it("handles repeated quotes using exact or closest offsets", () => {
    const text = "Build a website for sales, then a second website for support.";
    // Exact second occurrence
    const secondExact = verifyQuote(text, { quote: "website", start: 41, end: 48 }, "request");
    expect(secondExact).toEqual({ quote: "website", start: 41, end: 48, source: "request" });

    // Slightly-off hint near second occurrence resolves to second occurrence
    const secondHint = verifyQuote(text, { quote: "website", start: 39, end: 46 }, "request");
    expect(secondHint).toEqual({ quote: "website", start: 41, end: 48, source: "request" });

    // Unhelpful/zero hint resolves to first occurrence
    const firstFallback = verifyQuote(text, { quote: "website", start: 0, end: 0 }, "request");
    expect(firstFallback).toEqual({ quote: "website", start: 8, end: 15, source: "request" });
  });

  it("keeps UTF-16 offsets exact after emojis and surrogate pairs", () => {
    const text = "Hola 🚀 Presupuesto ₹1,50,000 confirmado;";
    const ev = verifyQuote(
      text,
      { quote: "Presupuesto ₹1,50,000 confirmado", start: 0, end: 0 },
      "reply",
    );
    expect(ev).toEqual({
      quote: "Presupuesto ₹1,50,000 confirmado",
      start: 8,
      end: 40,
      source: "reply",
    });
    expect(text.slice(ev!.start, ev!.end)).toBe(ev!.quote);
  });
});
