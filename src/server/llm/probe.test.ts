import { describe, expect, it, vi } from "vitest";
import type { DecisionSchema, Reading } from "@/contracts";
import type { LLMClient } from "./client";
import { canonicalizeNormalized, computeSpread, runProbe } from "./probe";

const TEST_SCHEMA: DecisionSchema = {
  projectType: "website",
  version: 1,
  slots: [
    {
      id: "deliverable",
      label: "Deliverable",
      criticality: 3,
      blocks: [],
      mergeGroup: null,
      question: { friendly: "What are we building?", formal: "Define deliverable." },
      options: ["Website"],
    },
    {
      id: "deadline",
      label: "Deadline",
      criticality: 3,
      blocks: [],
      mergeGroup: null,
      question: { friendly: "When do you need it?", formal: "Specify deadline." },
      options: ["1 week", "1 month"],
    },
  ],
};

describe("computeSpread", () => {
  it("computes abs(effortA - effortB) / 4", () => {
    const a: Reading = { value: "1 page", normalized: "1_page", effort: 1, quote: null };
    const b: Reading = { value: "10 pages", normalized: "10_pages", effort: 5, quote: null };
    expect(computeSpread(a, b)).toBe(1);
  });

  it("returns 0 when efforts match", () => {
    const a: Reading = { value: "website", normalized: "website", effort: 3, quote: "website" };
    const b: Reading = { value: "website", normalized: "website", effort: 3, quote: "website" };
    expect(computeSpread(a, b)).toBe(0);
  });

  it("returns 1 when either effort is null (D-2)", () => {
    const a: Reading = { value: null, normalized: null, effort: null, quote: null };
    const b: Reading = { value: "1 month", normalized: "1_month", effort: 2, quote: null };
    expect(computeSpread(a, b)).toBe(1);
  });
});

describe("runProbe", () => {
  it("fills missing schema slots with empty readings", async () => {
    const client: LLMClient = {
      completeJSON: vi.fn().mockResolvedValue({
        slots: [
          {
            slot: "deliverable",
            a: { value: "brochure site", normalized: "website", effort: 2, quote: "website" },
            b: { value: "full web app", normalized: "web_app", effort: 5, quote: "website" },
          },
        ],
      }),
    };

    const result = await runProbe("Build a website", TEST_SCHEMA, client);
    expect(result).toHaveLength(2);
    expect(result[0]?.slot).toBe("deliverable");
    expect(result[1]).toEqual({
      slot: "deadline",
      a: { value: null, normalized: null, effort: null, quote: null },
      b: { value: null, normalized: null, effort: null, quote: null },
    });
  });

  it("canonicalizes normalized tokens across Reader A and Reader B", () => {
    expect(canonicalizeNormalized("within 1 week")).toBe("1_week");
    expect(canonicalizeNormalized(" 1-Week ")).toBe("1_week");
    expect(canonicalizeNormalized("   ")).toBeNull();
    expect(canonicalizeNormalized(null)).toBeNull();
  });

  it("keeps non-English quotes verbatim while normalizing English readings", async () => {
    const client: LLMClient = {
      completeJSON: vi.fn().mockResolvedValue({
        slots: [
          {
            slot: "deliverable",
            a: { value: "website", normalized: "website", effort: 2, quote: "site web" },
            b: { value: "website", normalized: "website", effort: 2, quote: "site web" },
          },
          {
            slot: "deadline",
            a: { value: "1 week", normalized: "1_week", effort: 2, quote: "jaldi" },
            b: { value: "2 weeks", normalized: "2_weeks", effort: 3, quote: "jaldi" },
          },
        ],
      }),
    };

    const result = await runProbe("site web jaldi chahiye", TEST_SCHEMA, client);
    expect(result[0]?.a.quote).toBe("site web");
    expect(result[0]?.a.normalized).toBe("website");
    expect(result[1]?.a.quote).toBe("jaldi");
  });
});
