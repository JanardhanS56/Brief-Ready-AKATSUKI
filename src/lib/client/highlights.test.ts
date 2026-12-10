import { describe, expect, it } from "vitest";
import fixture from "@/contracts/fixtures/bakery.json";
import type { LedgerItem, VagueHit } from "@/contracts";
import { buildHighlightSegments } from "./highlights";

describe("buildHighlightSegments", () => {
  it("reconstructs the bakery fixture text exactly with confirmed and unclear spans", () => {
    const segments = buildHighlightSegments(
      fixture.text,
      fixture.response.items as LedgerItem[],
      fixture.response.vagueHits as VagueHit[],
    );

    expect(segments.map((s) => s.text).join("")).toBe(fixture.text);
    const modernSeg = segments.find((s) => s.text === "modern");
    expect(modernSeg).toMatchObject({
      slots: ["visual_style"],
      statuses: ["unclear"],
      vagueTerms: ["modern"],
    });

    const websiteSeg = segments.find((s) => s.text === "website");
    expect(websiteSeg).toMatchObject({
      slots: ["deliverable"],
      statuses: ["confirmed"],
      vagueTerms: [],
    });
  });

  it("handles partially overlapping and nested evidence + vagueHit spans without dropping text", () => {
    const text = "Build a modern bakery website quickly";
    const items: LedgerItem[] = [
      {
        slot: "deliverable",
        label: "Deliverable",
        status: "confirmed",
        confirmedBy: "request",
        value: "bakery website",
        evidence: { quote: "modern bakery website", start: 8, end: 29, source: "request" },
        readings: { A: "bakery website", B: "bakery website" },
        spread: 0,
      },
      {
        slot: "purpose",
        label: "Purpose",
        status: "unclear",
        confirmedBy: null,
        value: null,
        evidence: { quote: "bakery", start: 15, end: 21, source: "request" },
        readings: { A: "local bakery", B: "online bakery" },
        spread: 0.5,
      },
    ];
    const vagueHits: VagueHit[] = [{ term: "modern", start: 8, end: 14 }];

    const segments = buildHighlightSegments(text, items, vagueHits);
    expect(segments.map((s) => s.text).join("")).toBe(text);

    expect(segments.find((s) => s.text === "modern")).toMatchObject({
      slots: ["deliverable"],
      vagueTerms: ["modern"],
    });
    expect(segments.find((s) => s.text === "bakery")).toMatchObject({
      slots: ["deliverable", "purpose"],
      statuses: ["confirmed", "unclear"],
    });
    expect(segments.find((s) => s.text === " website")).toMatchObject({
      slots: ["deliverable"],
      statuses: ["confirmed"],
    });
  });

  it("ignores out-of-bounds spans and reply-sourced evidence", () => {
    const text = "Need a site";
    const items: LedgerItem[] = [
      {
        slot: "deadline",
        label: "Deadline",
        status: "confirmed",
        confirmedBy: "reply",
        value: "Friday",
        evidence: { quote: "Friday", start: 0, end: 6, source: "reply" },
        readings: null,
        spread: 0,
      },
    ];
    const vagueHits: VagueHit[] = [{ term: "bad", start: 99, end: 120 }];

    const segments = buildHighlightSegments(text, items, vagueHits);
    expect(segments).toEqual([
      { text: "Need a site", start: 0, end: 11, slots: [], statuses: [], vagueTerms: [] },
    ]);
  });
});
