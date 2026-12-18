import { describe, expect, it, vi } from "vitest";
import type { DecisionSchema, LedgerItem } from "@/contracts";
import type { LLMClient } from "./client";
import { extractReplyClaims } from "./reply-extractor";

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

const TEST_ITEMS: LedgerItem[] = [
  {
    slot: "deliverable",
    label: "Deliverable",
    status: "confirmed",
    confirmedBy: "request",
    value: "website",
    evidence: { quote: "website", start: 0, end: 7, source: "request" },
    readings: null,
    spread: 0,
  },
  {
    slot: "deadline",
    label: "Deadline",
    status: "missing",
    confirmedBy: null,
    value: null,
    evidence: null,
    readings: null,
    spread: 1,
  },
];

describe("extractReplyClaims", () => {
  it("returns empty array for blank reply without calling LLM", async () => {
    const completeJSON = vi.fn();
    const client: LLMClient = { completeJSON };
    const result = await extractReplyClaims("  ", TEST_SCHEMA, TEST_ITEMS, client);
    expect(result).toEqual([]);
    expect(completeJSON).not.toHaveBeenCalled();
  });

  it("extracts valid claims from reply and drops unknown slots", async () => {
    const client: LLMClient = {
      completeJSON: vi.fn().mockResolvedValue({
        claims: [
          { slot: "deadline", value: "2 weeks", quote: "in 2 weeks", start: 11, end: 21 },
          { slot: "nonexistent", value: "x", quote: "in 2 weeks", start: 11, end: 21 },
        ],
      }),
    };

    const result = await extractReplyClaims(
      "We need it in 2 weeks",
      TEST_SCHEMA,
      TEST_ITEMS,
      client,
    );
    expect(result).toHaveLength(1);
    expect(result[0]?.slot).toBe("deadline");
    expect(result[0]?.quote).toBe("in 2 weeks");
  });

  it("extracts code-mixed Hinglish quotes verbatim from reply", async () => {
    const client: LLMClient = {
      completeJSON: vi.fn().mockResolvedValue({
        claims: [
          { slot: "deadline", value: "next Monday", quote: "aglay Monday tak", start: 5, end: 21 },
        ],
      }),
    };

    const result = await extractReplyClaims(
      "Haan aglay Monday tak chahiye",
      TEST_SCHEMA,
      TEST_ITEMS,
      client,
    );
    expect(result).toHaveLength(1);
    expect(result[0]?.quote).toBe("aglay Monday tak");
    expect(result[0]?.value).toBe("next Monday");
  });

  it("extracts numbered multi-point tap/WhatsApp replies", async () => {
    const client: LLMClient = {
      completeJSON: vi.fn().mockResolvedValue({
        claims: [
          { slot: "deadline", value: "2 weeks", quote: "1) 2 weeks", start: 0, end: 10 },
          {
            slot: "deliverable",
            value: "CMS website",
            quote: "2) B (CMS website)",
            start: 12,
            end: 30,
          },
        ],
      }),
    };

    const result = await extractReplyClaims(
      "1) 2 weeks\n2) B (CMS website)",
      TEST_SCHEMA,
      TEST_ITEMS,
      client,
    );
    expect(result).toHaveLength(2);
    expect(result[0]?.quote).toBe("1) 2 weeks");
    expect(result[1]?.quote).toBe("2) B (CMS website)");
  });
});
