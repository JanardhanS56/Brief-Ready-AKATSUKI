import { describe, expect, it, vi } from "vitest";
import type { DecisionSchema, ProbeSlot, RawClaim, VagueHit } from "@/contracts";
import * as probeModule from "@/server/llm/probe";
import { getSchema } from "@/shared/data";
import { labelSlots } from "./labeler";

const makeSchema = (slotIds: string[]): DecisionSchema => ({
  projectType: "website",
  version: 1,
  slots: slotIds.map((id) => ({
    id,
    label: id,
    criticality: 2,
    blocks: [],
    mergeGroup: null,
    question: { friendly: `What is ${id}?`, formal: `Please specify ${id}.` },
    options: [],
  })),
});

describe("labelSlots", () => {
  it("confirms when claim quote verifies, no vague term, and readers A and B agree", () => {
    const text = "Build a website for our bakery";
    const schema = makeSchema(["deliverable"]);
    const claims: RawClaim[] = [
      { slot: "deliverable", value: "website", quote: "website", start: 8, end: 15 },
    ];
    const probe: ProbeSlot[] = [
      {
        slot: "deliverable",
        a: { value: "website", normalized: "Website", effort: 2, quote: "website" },
        b: { value: "company website", normalized: "  website ", effort: 2, quote: "website" },
      },
    ];

    const { items, rejected } = labelSlots({
      text,
      source: "request",
      schema,
      claims,
      probe,
      vagueHits: [],
    });

    expect(rejected).toEqual([]);
    expect(items).toEqual([
      {
        slot: "deliverable",
        label: "deliverable",
        status: "confirmed",
        confirmedBy: "request",
        value: "website",
        evidence: { quote: "website", start: 8, end: 15, source: "request" },
        readings: { A: "website", B: "company website" },
        spread: 0,
      },
    ]);
  });

  it("marks unclear when verified quote contains a vague term even if readers agree", () => {
    const text = "Build a modern website";
    const schema = makeSchema(["visual_style"]);
    const claims: RawClaim[] = [
      { slot: "visual_style", value: "modern", quote: "modern", start: 8, end: 14 },
    ];
    const probe: ProbeSlot[] = [
      {
        slot: "visual_style",
        a: { value: "clean", normalized: "modern", effort: 2, quote: "modern" },
        b: { value: "custom", normalized: "modern", effort: 2, quote: "modern" },
      },
    ];
    const vagueHits: VagueHit[] = [{ term: "modern", start: 8, end: 14 }];

    const { items, rejected } = labelSlots({
      text,
      source: "request",
      schema,
      claims,
      probe,
      vagueHits,
    });

    expect(rejected).toEqual([]);
    expect(items[0]).toMatchObject({
      slot: "visual_style",
      status: "unclear",
      confirmedBy: null,
      value: null,
      evidence: { quote: "modern", start: 8, end: 14, source: "request" },
    });
    expect(items[0].spread).toBeGreaterThanOrEqual(0.25);
  });

  it("marks unclear when readers A and B disagree and propagates computeSpread with 0.25 floor", () => {
    const spy = vi.spyOn(probeModule, "computeSpread").mockReturnValueOnce(0.75);
    const text = "Launch in May or June";
    const schema = makeSchema(["deadline"]);
    const claims: RawClaim[] = [
      { slot: "deadline", value: "May or June", quote: "May or June", start: 10, end: 21 },
    ];
    const probe: ProbeSlot[] = [
      {
        slot: "deadline",
        a: { value: "May", normalized: "may", effort: 1, quote: "May or June" },
        b: { value: "June", normalized: "june", effort: 4, quote: "May or June" },
      },
    ];

    const { items } = labelSlots({
      text,
      source: "request",
      schema,
      claims,
      probe,
      vagueHits: [],
    });

    expect(spy).toHaveBeenCalledTimes(1);
    expect(items[0]).toMatchObject({
      slot: "deadline",
      status: "unclear",
      confirmedBy: null,
      value: null,
      evidence: { quote: "May or June", start: 10, end: 21, source: "request" },
      readings: { A: "May", B: "June" },
      spread: 0.75,
    });
    spy.mockRestore();
  });

  it("treats missing probe data as disagreement (unclear, not confirmed)", () => {
    const text = "Build a website";
    const schema = makeSchema(["deliverable"]);
    const claims: RawClaim[] = [
      { slot: "deliverable", value: "website", quote: "website", start: 8, end: 15 },
    ];

    const { items } = labelSlots({
      text,
      source: "request",
      schema,
      claims,
      probe: [],
      vagueHits: [],
    });

    expect(items[0]).toMatchObject({
      slot: "deliverable",
      status: "unclear",
      confirmedBy: null,
      value: null,
      evidence: { quote: "website", start: 8, end: 15, source: "request" },
      readings: null,
      spread: 0.25,
    });
  });

  it("treats null normalized readings as disagreement even when both are null", () => {
    const text = "Build a website";
    const schema = makeSchema(["deliverable"]);
    const claims: RawClaim[] = [
      { slot: "deliverable", value: "website", quote: "website", start: 8, end: 15 },
    ];
    const probe: ProbeSlot[] = [
      {
        slot: "deliverable",
        a: { value: null, normalized: null, effort: null, quote: null },
        b: { value: null, normalized: null, effort: null, quote: null },
      },
    ];

    const { items } = labelSlots({
      text,
      source: "request",
      schema,
      claims,
      probe,
      vagueHits: [],
    });

    expect(items[0].status).toBe("unclear");
    expect(items[0].spread).toBeGreaterThanOrEqual(0.25);
  });

  it("rejects unverified claim, logs to rejected, and falls back to missing when no reader hint", () => {
    const text = "Build a website";
    const schema = makeSchema(["budget"]);
    const claims: RawClaim[] = [
      { slot: "budget", value: "$2000", quote: "budget is $2000", start: 0, end: 15 },
    ];

    const { items, rejected } = labelSlots({
      text,
      source: "request",
      schema,
      claims,
      probe: [],
      vagueHits: [],
    });

    expect(rejected).toHaveLength(1);
    expect(rejected[0]).toMatchObject({ slot: "budget", quote: "budget is $2000" });
    expect(items[0]).toEqual({
      slot: "budget",
      label: "budget",
      status: "missing",
      confirmedBy: null,
      value: null,
      evidence: null,
      readings: null,
      spread: 1,
    });
  });

  it("rejects unverified claim and promotes to unclear when a reader has a verified textual hint", () => {
    const text = "Build a website for my small bakery";
    const schema = makeSchema(["purpose"]);
    const claims: RawClaim[] = [
      { slot: "purpose", value: "online sales", quote: "sell cakes online", start: 0, end: 17 },
    ];
    const probe: ProbeSlot[] = [
      {
        slot: "purpose",
        a: { value: "showcase bakery", normalized: "showcase", effort: 2, quote: null },
        b: {
          value: "bakery storefront",
          normalized: "storefront",
          effort: 4,
          quote: "my small bakery",
        },
      },
    ];

    const { items, rejected } = labelSlots({
      text,
      source: "request",
      schema,
      claims,
      probe,
      vagueHits: [],
    });

    expect(rejected).toHaveLength(1);
    expect(items[0]).toMatchObject({
      slot: "purpose",
      status: "unclear",
      confirmedBy: null,
      value: null,
      evidence: { quote: "my small bakery", start: 20, end: 35, source: "request" },
      readings: { A: "showcase bakery", B: "bakery storefront" },
    });
    expect(items[0].spread).toBeGreaterThanOrEqual(0.25);
  });

  it("verifies reader quotes and stays missing if reader hint fails verification", () => {
    const text = "Build a website";
    const schema = makeSchema(["pages"]);
    const probe: ProbeSlot[] = [
      {
        slot: "pages",
        a: { value: "1 page", normalized: "1", effort: 1, quote: "web" },
        b: { value: "5 pages", normalized: "5", effort: 3, quote: "five pages" },
      },
    ];

    const { items, rejected } = labelSlots({
      text,
      source: "request",
      schema,
      claims: [],
      probe,
      vagueHits: [],
    });

    expect(rejected).toEqual([]);
    expect(items[0]).toMatchObject({
      slot: "pages",
      status: "missing",
      confirmedBy: null,
      value: null,
      evidence: null,
    });
  });

  it("marks missing when neither claim nor reader hint exists", () => {
    const text = "Build a website";
    const schema = makeSchema(["acceptance"]);

    const { items, rejected } = labelSlots({
      text,
      source: "request",
      schema,
      claims: [],
      probe: [],
      vagueHits: [],
    });

    expect(rejected).toEqual([]);
    expect(items[0]).toEqual({
      slot: "acceptance",
      label: "acceptance",
      status: "missing",
      confirmedBy: null,
      value: null,
      evidence: null,
      readings: null,
      spread: 1,
    });
  });

  it("labels the website reference case accurately", () => {
    const text = "Build a modern website quickly";
    const schema = getSchema("website");
    const claims: RawClaim[] = [
      { slot: "deliverable", value: "website", quote: "website", start: 15, end: 22 },
      { slot: "visual_style", value: "modern", quote: "modern", start: 8, end: 14 },
      { slot: "deadline", value: "quickly", quote: "quickly", start: 23, end: 30 },
    ];
    const probe: ProbeSlot[] = [
      {
        slot: "deliverable",
        a: { value: "website", normalized: "website", effort: 2, quote: "website" },
        b: { value: "website", normalized: "website", effort: 2, quote: "website" },
      },
      {
        slot: "visual_style",
        a: {
          value: "clean template theme",
          normalized: "template",
          effort: 1,
          quote: "modern",
        },
        b: {
          value: "custom design system with animations",
          normalized: "custom",
          effort: 4,
          quote: "modern",
        },
      },
      {
        slot: "deadline",
        a: { value: "about 1 week", normalized: "1w", effort: 1, quote: "quickly" },
        b: { value: "about 4 weeks", normalized: "4w", effort: 4, quote: "quickly" },
      },
    ];
    const vagueHits: VagueHit[] = [
      { term: "modern", start: 8, end: 14 },
      { term: "quickly", start: 23, end: 30 },
    ];

    const { items, rejected } = labelSlots({
      text,
      source: "request",
      schema,
      claims,
      probe,
      vagueHits,
    });

    expect(rejected).toEqual([]);
    const bySlot = Object.fromEntries(items.map((i) => [i.slot, i]));
    expect(bySlot.deliverable.status).toBe("confirmed");
    expect(bySlot.deliverable.confirmedBy).toBe("request");
    expect(bySlot.visual_style.status).toBe("unclear");
    expect(bySlot.deadline.status).toBe("unclear");
    for (const slot of ["pages", "features", "content_owner", "purpose", "budget", "acceptance"]) {
      expect(bySlot[slot].status).toBe("missing");
    }
  });

  it("marks unclear when claim.value contradicts agreed probe normalized reading", () => {
    const text = "Budget: $500 for a landing page";
    const schema = makeSchema(["budget"]);
    const claims: RawClaim[] = [
      { slot: "budget", value: "$10,000", quote: "Budget: $500", start: 0, end: 12 },
    ];
    const probe: ProbeSlot[] = [
      {
        slot: "budget",
        a: { value: "$500", normalized: "$500", effort: 1, quote: "Budget: $500" },
        b: { value: "$500", normalized: "$500", effort: 1, quote: "Budget: $500" },
      },
    ];

    const { items } = labelSlots({
      text,
      source: "request",
      schema,
      claims,
      probe,
      vagueHits: [],
    });

    expect(items[0]).toMatchObject({
      slot: "budget",
      status: "unclear",
      confirmedBy: null,
      value: null,
      evidence: { quote: "Budget: $500", start: 0, end: 12, source: "request" },
    });
    expect(items[0].spread).toBeGreaterThanOrEqual(0.25);
  });

  it("normalizes underscores in probe readings when matching claim.value", () => {
    const text = "We need 5 pages.";
    const schema = makeSchema(["pages"]);
    const claims: RawClaim[] = [
      { slot: "pages", value: "5 pages", quote: "5 pages", start: 8, end: 15 },
    ];
    const probe: ProbeSlot[] = [
      {
        slot: "pages",
        a: { value: "5 pages", normalized: "5_pages", effort: 2, quote: "5 pages" },
        b: { value: "5 pages", normalized: "5_pages", effort: 2, quote: "5 pages" },
      },
    ];

    const { items } = labelSlots({
      text,
      source: "request",
      schema,
      claims,
      probe,
      vagueHits: [],
    });

    expect(items[0]).toMatchObject({
      slot: "pages",
      status: "confirmed",
      confirmedBy: "request",
      value: "5 pages",
      spread: 0,
    });
  });

  it("prefers a clean grounded claim over an earlier vague verified claim", () => {
    const text = "Need a cheap site; Budget: $500";
    const schema = makeSchema(["budget"]);
    const claims: RawClaim[] = [
      { slot: "budget", value: "cheap", quote: "cheap", start: 7, end: 12 },
      { slot: "budget", value: "$500", quote: "Budget: $500", start: 19, end: 31 },
    ];
    const probe: ProbeSlot[] = [
      {
        slot: "budget",
        a: { value: "$500", normalized: "$500", effort: 1, quote: "Budget: $500" },
        b: { value: "$500", normalized: "$500", effort: 1, quote: "Budget: $500" },
      },
    ];
    const vagueHits: VagueHit[] = [{ term: "cheap", start: 7, end: 12 }];

    const { items } = labelSlots({
      text,
      source: "request",
      schema,
      claims,
      probe,
      vagueHits,
    });

    expect(items[0]).toMatchObject({
      slot: "budget",
      status: "confirmed",
      confirmedBy: "request",
      value: "$500",
      evidence: { quote: "Budget: $500", start: 19, end: 31, source: "request" },
      spread: 0,
    });
  });

  it("normalizes benign punctuation, commas, dashes, and equivalent currency formatting", () => {
    const text =
      "Budget is $2,500 by May 15, 2027 for 3–5 pages on an e-commerce store; target ₹1,50,000 phase 2.";
    const schema = makeSchema(["budget", "deadline", "pages", "deliverable"]);
    const claims: RawClaim[] = [
      { slot: "budget", value: "$2,500", quote: "$2,500", start: 10, end: 16 },
      { slot: "deadline", value: "May 15, 2027.", quote: "May 15, 2027", start: 20, end: 32 },
      { slot: "pages", value: "3–5 pages", quote: "3–5 pages", start: 37, end: 46 },
      { slot: "deliverable", value: "e-commerce store", quote: "e-commerce", start: 53, end: 63 },
    ];
    const probe: ProbeSlot[] = [
      {
        slot: "budget",
        a: { value: "$2,500", normalized: "2500_usd", effort: 2, quote: "$2,500" },
        b: { value: "2500 dollars", normalized: "2.5k_usd", effort: 2, quote: "$2,500" },
      },
      {
        slot: "deadline",
        a: { value: "May 15 2027", normalized: "may_15_2027", effort: 2, quote: "May 15, 2027" },
        b: { value: "May 15, 2027", normalized: "may 15, 2027", effort: 2, quote: "May 15, 2027" },
      },
      {
        slot: "pages",
        a: { value: "3-5 pages", normalized: "3-5_pages", effort: 2, quote: "3–5 pages" },
        b: { value: "3 to 5 pages", normalized: "3 - 5 pages", effort: 2, quote: "3–5 pages" },
      },
      {
        slot: "deliverable",
        a: {
          value: "e-commerce store",
          normalized: "e_commerce_store",
          effort: 2,
          quote: "e-commerce",
        },
        b: {
          value: "ecommerce store",
          normalized: "e commerce store",
          effort: 2,
          quote: "e-commerce",
        },
      },
    ];

    const { items } = labelSlots({
      text,
      source: "request",
      schema,
      claims,
      probe,
      vagueHits: [],
    });

    expect(items.map((i) => ({ slot: i.slot, status: i.status }))).toEqual([
      { slot: "budget", status: "confirmed" },
      { slot: "deadline", status: "confirmed" },
      { slot: "pages", status: "confirmed" },
      { slot: "deliverable", status: "confirmed" },
    ]);
  });

  it("never collapses distinct values, ranges, or currencies (holds D-3 unsupportedConfirmedRate === 0)", () => {
    const text = "Need 5 pages for €500 or $500.";
    const schema = makeSchema(["pages", "budget"]);
    const claims: RawClaim[] = [
      { slot: "pages", value: "5 pages", quote: "5 pages", start: 5, end: 12 },
      { slot: "budget", value: "€500", quote: "€500", start: 17, end: 21 },
    ];
    const probe: ProbeSlot[] = [
      {
        slot: "pages",
        a: { value: "5 to 10 pages", normalized: "5_to_10_pages", effort: 2, quote: "5 pages" },
        b: { value: "5 to 10 pages", normalized: "5_to_10_pages", effort: 3, quote: "5 pages" },
      },
      {
        slot: "budget",
        a: { value: "$500", normalized: "500_usd", effort: 1, quote: "$500" },
        b: { value: "$500", normalized: "500_usd", effort: 1, quote: "$500" },
      },
    ];

    const { items } = labelSlots({
      text,
      source: "request",
      schema,
      claims,
      probe,
      vagueHits: [],
    });

    expect(items[0].status).toBe("unclear");
    expect(items[1].status).toBe("unclear");
  });

  it("matches prefixed+suffixed currency notation ($1,200 USD vs usd_1200) and skips empty quotes", () => {
    const text = "Budget is $1,200 USD.";
    const schema = makeSchema(["budget", "pages"]);
    const claims: RawClaim[] = [
      { slot: "budget", value: "$1,200 USD", quote: "$1,200 USD", start: 10, end: 20 },
      { slot: "pages", value: "unknown", quote: "", start: 0, end: 0 },
    ];
    const probe: ProbeSlot[] = [
      {
        slot: "budget",
        a: { value: "$1,200", normalized: "usd_1200", effort: 2, quote: "$1,200 USD" },
        b: { value: "1200 USD", normalized: "1200_usd", effort: 2, quote: "$1,200 USD" },
      },
    ];

    const { items, rejected } = labelSlots({
      text,
      source: "request",
      schema,
      claims,
      probe,
      vagueHits: [],
    });

    expect(rejected).toEqual([]);
    expect(items[0].status).toBe("confirmed");
    expect(items[0].value).toBe("$1,200 USD");
    expect(items[1].status).toBe("missing");
  });

  it("matches agreed probe values (e.g. 2 rounds vs 2_revision_rounds, ₹25,000 fixed vs inr_25000) without weakening D-3", () => {
    const text = "We want 2 rounds of revisions and ₹25,000 fixed budget.";
    const schema = makeSchema(["revisions", "budget"]);
    const claims: RawClaim[] = [
      { slot: "revisions", value: "2 rounds", quote: "2 rounds", start: 8, end: 16 },
      { slot: "budget", value: "₹25,000 fixed", quote: "₹25,000 fixed", start: 34, end: 47 },
    ];
    const probe: ProbeSlot[] = [
      {
        slot: "revisions",
        a: { value: "2 rounds", normalized: "2_revision_rounds", effort: 1, quote: "2 rounds" },
        b: { value: "2 rounds", normalized: "2_revision_rounds", effort: 1, quote: "2 rounds" },
      },
      {
        slot: "budget",
        a: { value: "₹25,000", normalized: "inr_25000", effort: 2, quote: "₹25,000 fixed" },
        b: { value: "₹25,000", normalized: "inr_25000", effort: 2, quote: "₹25,000 fixed" },
      },
    ];

    const { items } = labelSlots({
      text,
      source: "request",
      schema,
      claims,
      probe,
      vagueHits: [],
    });

    expect(items[0].status).toBe("confirmed");
    expect(items[1].status).toBe("confirmed");
  });
});
