import { describe, expect, it } from "vitest";
import type { LedgerItem, ProbeSlot, RawClaim } from "@/contracts";
import { reconcile } from "./reconcile";

const makeItem = (overrides: Partial<LedgerItem> & { slot: string }): LedgerItem => ({
  label: overrides.slot,
  status: "missing",
  confirmedBy: null,
  value: null,
  evidence: null,
  readings: null,
  spread: 1,
  ...overrides,
});

describe("reconcile", () => {
  it("promotes missing and unclear items to confirmed with source=reply evidence", () => {
    const reply = "We need 5 pages and a launch date of May 20.";
    const items: LedgerItem[] = [
      makeItem({ slot: "pages", status: "missing" }),
      makeItem({
        slot: "deadline",
        status: "unclear",
        evidence: { quote: "quickly", start: 23, end: 30, source: "request" },
        spread: 0.75,
      }),
    ];
    const claims: RawClaim[] = [
      { slot: "pages", value: "5 pages", quote: "5 pages", start: 8, end: 15 },
      { slot: "deadline", value: "May 20", quote: "May 20", start: 0, end: 0 },
    ];

    const result = reconcile(reply, items, claims);

    expect(result.conflicts).toEqual([]);
    expect(result.items[0]).toMatchObject({
      slot: "pages",
      status: "confirmed",
      confirmedBy: "reply",
      value: "5 pages",
      evidence: { quote: "5 pages", start: 8, end: 15, source: "reply" },
      spread: 0,
    });
    expect(result.items[1]).toMatchObject({
      slot: "deadline",
      status: "confirmed",
      confirmedBy: "reply",
      value: "May 20",
      evidence: { quote: "May 20", start: 37, end: 43, source: "reply" },
      spread: 0,
    });
    expect(reply.slice(result.items[1].evidence!.start, result.items[1].evidence!.end)).toBe(
      "May 20",
    );
  });

  it("promotes missing to unclear when the reply quote contains a vague term", () => {
    const reply = "Please launch it soon.";
    const items: LedgerItem[] = [makeItem({ slot: "deadline", status: "missing" })];
    const claims: RawClaim[] = [
      { slot: "deadline", value: "soon", quote: "soon", start: 17, end: 21 },
    ];

    const result = reconcile(reply, items, claims);
    expect(result.conflicts).toEqual([]);
    expect(result.items[0]).toMatchObject({
      slot: "deadline",
      status: "unclear",
      confirmedBy: null,
      value: null,
      evidence: { quote: "soon", start: 17, end: 21, source: "reply" },
    });
    expect(result.items[0].spread).toBeGreaterThanOrEqual(0.25);
  });

  it("ignores unverified or hallucinated reply claims", () => {
    const reply = "Yes, 5 pages works.";
    const items: LedgerItem[] = [makeItem({ slot: "budget", status: "missing" })];
    const claims: RawClaim[] = [
      { slot: "budget", value: "$3000", quote: "budget is $3000", start: 0, end: 15 },
    ];

    const result = reconcile(reply, items, claims);
    expect(result.conflicts).toEqual([]);
    expect(result.items[0].status).toBe("missing");
  });

  it("flags conflicts on confirmed items without overwriting them", () => {
    const reply = "Actually make it a mobile app instead.";
    const items: LedgerItem[] = [
      makeItem({
        slot: "deliverable",
        status: "confirmed",
        confirmedBy: "request",
        value: "website",
        evidence: { quote: "website", start: 8, end: 15, source: "request" },
        spread: 0,
      }),
    ];
    const claims: RawClaim[] = [
      { slot: "deliverable", value: "mobile app", quote: "mobile app", start: 19, end: 29 },
    ];

    const result = reconcile(reply, items, claims);
    expect(result.items[0].value).toBe("website");
    expect(result.items[0].status).toBe("confirmed");
    expect(result.conflicts).toEqual([
      {
        slot: "deliverable",
        existing: "website",
        incoming: "mobile app",
        evidence: { quote: "mobile app", start: 19, end: 29, source: "reply" },
      },
    ]);
  });

  it("never silently overwrites user_set items and flags conflicting reply claims", () => {
    const reply = "We need 10 pages, and I will write the text.";
    const items: LedgerItem[] = [
      makeItem({
        slot: "pages",
        status: "user_set",
        confirmedBy: null,
        value: "5 pages",
        spread: 0,
      }),
      makeItem({
        slot: "content_owner",
        status: "user_set",
        confirmedBy: null,
        value: "client",
        spread: 0,
      }),
    ];
    const claims: RawClaim[] = [
      { slot: "pages", value: "10 pages", quote: "10 pages", start: 8, end: 16 },
      {
        slot: "content_owner",
        value: "client",
        quote: "I will write the text",
        start: 22,
        end: 43,
      },
    ];

    const result = reconcile(reply, items, claims);
    expect(result.items[0]).toMatchObject({ slot: "pages", status: "user_set", value: "5 pages" });
    expect(result.items[1]).toMatchObject({
      slot: "content_owner",
      status: "user_set",
      value: "client",
    });
    expect(result.conflicts).toEqual([
      {
        slot: "pages",
        existing: "5 pages",
        incoming: "10 pages",
        evidence: { quote: "10 pages", start: 8, end: 16, source: "reply" },
      },
    ]);
  });

  it("flags conflicts when a vague reply contradicts a confirmed or user_set slot", () => {
    const reply = "Actually let's make the launch date flexible / soon.";
    const items: LedgerItem[] = [
      makeItem({
        slot: "deadline",
        status: "confirmed",
        confirmedBy: "request",
        value: "May 20",
        evidence: { quote: "May 20", start: 0, end: 6, source: "request" },
        spread: 0,
      }),
      makeItem({
        slot: "budget",
        status: "user_set",
        confirmedBy: null,
        value: "$2000",
        spread: 0,
      }),
    ];
    const claims: RawClaim[] = [
      {
        slot: "deadline",
        value: "flexible / soon",
        quote: "flexible / soon",
        start: 36,
        end: 51,
      },
      {
        slot: "budget",
        value: "soon",
        quote: "soon",
        start: 47,
        end: 51,
      },
    ];

    const result = reconcile(reply, items, claims);
    expect(result.items[0]).toMatchObject({ status: "confirmed", value: "May 20" });
    expect(result.items[1]).toMatchObject({ status: "user_set", value: "$2000" });
    expect(result.conflicts).toEqual([
      {
        slot: "deadline",
        existing: "May 20",
        incoming: "flexible / soon",
        evidence: { quote: "flexible / soon", start: 36, end: 51, source: "reply" },
      },
      {
        slot: "budget",
        existing: "$2000",
        incoming: "soon",
        evidence: { quote: "soon", start: 47, end: 51, source: "reply" },
      },
    ]);
  });

  it("marks missing/unclear as unclear for non-lexicon ambiguous phrases or probe disagreement", () => {
    const reply = "Launch in May or June with 1-2 weeks of prep and 5 pages.";
    const items: LedgerItem[] = [
      makeItem({ slot: "deadline", status: "missing" }),
      makeItem({ slot: "pages", status: "missing" }),
    ];
    const claims: RawClaim[] = [
      { slot: "deadline", value: "May or June", quote: "May or June", start: 10, end: 21 },
      { slot: "pages", value: "5 pages", quote: "5 pages", start: 49, end: 56 },
    ];

    const withoutProbe = reconcile(reply, items, claims);
    expect(withoutProbe.items[0]).toMatchObject({
      slot: "deadline",
      status: "unclear",
      confirmedBy: null,
      value: null,
    });
    expect(withoutProbe.items[1]).toMatchObject({
      slot: "pages",
      status: "confirmed",
      confirmedBy: "reply",
      value: "5 pages",
    });

    const probe: ProbeSlot[] = [
      {
        slot: "pages",
        a: { value: "5 pages", normalized: "5_pages", effort: 2, quote: "5 pages" },
        b: { value: "5 pages + blog", normalized: "6_pages", effort: 3, quote: "5 pages" },
      },
    ];
    const withDisagreeingProbe = reconcile(reply, items, claims, probe);
    expect(withDisagreeingProbe.items[1]).toMatchObject({
      slot: "pages",
      status: "unclear",
      confirmedBy: null,
      value: null,
      readings: { A: "5 pages", B: "5 pages + blog" },
    });
    expect(withDisagreeingProbe.items[1].spread).toBeGreaterThanOrEqual(0.25);
  });
});
