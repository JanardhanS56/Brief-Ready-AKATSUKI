import { describe, expect, it } from "vitest";
import type { AnalyzeResponse } from "@/contracts";
import { findVagueTerms } from "@/server/pipeline/rules";
import { verifyQuote } from "@/server/pipeline/verifier";
import { getLexicon } from "@/shared/data";
import { maskPII, unmaskResponse } from "./mask";

describe("maskPII", () => {
  it("masks emails, URLs, phones, and heuristic names in greetings and sign-offs", () => {
    const raw =
      "Hi Priya Sharma, check https://bakery.example.com/menu. Email me at priya@bakery.com or call +1 (555) 234-5678.\nThanks,\nRavi Verma";
    const { masked, map } = maskPII(raw);

    expect(masked).not.toContain("Priya Sharma");
    expect(masked).not.toContain("https://bakery.example.com/menu");
    expect(masked).not.toContain("priya@bakery.com");
    expect(masked).not.toContain("+1 (555) 234-5678");
    expect(masked).not.toContain("Ravi Verma");

    expect(masked).toContain("[NAME_1]");
    expect(masked).toContain("[URL_1]");
    expect(masked).toContain("[EMAIL_1]");
    expect(masked).toContain("[PHONE_1]");
    expect(masked).toContain("[NAME_2]");
    // Trailing period after URL stays outside the token
    expect(masked).toContain("[URL_1].");
    expect(map).toHaveLength(5);
  });

  it("reuses the same token when identical PII repeats", () => {
    const raw = "Email alice@test.com or reply to alice@test.com please.";
    const { masked, map } = maskPII(raw);

    expect(masked).toBe("Email [EMAIL_1] or reply to [EMAIL_1] please.");
    expect(map).toEqual([{ token: "[EMAIL_1]", original: "alice@test.com" }]);
  });

  it("does not mask generic greetings, dates, or prices", () => {
    const raw = "Hi there, budget is $5,000 by 2026-12-10 for 3-5 pages.";
    const { masked, map } = maskPII(raw);

    expect(masked).toBe(raw);
    expect(map).toEqual([]);
  });
});

describe("unmaskResponse", () => {
  it("restores PII values and aligns evidence and vagueHit offsets back to original text", () => {
    const raw =
      "Hi Priya, email me at priya@bakery.com or see https://bakery.com for a modern website quickly.\nRegards,\nRavi";
    const { masked, map } = maskPII(raw);

    const vagueHits = findVagueTerms(masked, getLexicon());
    const websiteEv = verifyQuote(masked, { quote: "website", start: 0, end: 0 }, "request")!;
    const emailEv = verifyQuote(masked, { quote: "[EMAIL_1]", start: 0, end: 0 }, "request")!;
    const contactEv = verifyQuote(
      masked,
      { quote: "email me at [EMAIL_1]", start: 0, end: 0 },
      "request",
    )!;

    const response: AnalyzeResponse = {
      mode: "full",
      projectType: "website",
      items: [
        {
          slot: "deliverable",
          label: "Deliverable type",
          status: "confirmed",
          confirmedBy: "request",
          value: "website for [NAME_1]",
          evidence: websiteEv,
          readings: { A: "website for [NAME_1]", B: "website via [URL_1]" },
          spread: 0,
        },
        {
          slot: "design_reference",
          label: "Design reference",
          status: "unclear",
          confirmedBy: null,
          value: null,
          evidence: emailEv,
          readings: { A: "contact [EMAIL_1]", B: "see [URL_1]" },
          spread: 0.5,
        },
        {
          slot: "content_owner",
          label: "Content owner",
          status: "unclear",
          confirmedBy: null,
          value: null,
          evidence: contactEv,
          readings: null,
          spread: 0.25,
        },
      ],
      vagueHits,
      questions: [
        {
          id: "q1",
          slots: ["design_reference"],
          text: { friendly: "Can [NAME_1] share [URL_1]?", formal: "Please confirm [EMAIL_1]." },
          options: ["use [EMAIL_1]", "use [NAME_2]"],
          priority: 0.8,
          mustAsk: true,
        },
      ],
      rejected: [{ slot: "budget", quote: "quote from [NAME_2]", reason: "not found" }],
    };

    const unmasked = unmaskResponse(response, map);

    for (const hit of unmasked.vagueHits) {
      expect(raw.slice(hit.start, hit.end).toLowerCase()).toBe(hit.term);
    }
    for (const item of unmasked.items) {
      if (item.evidence) {
        expect(raw.slice(item.evidence.start, item.evidence.end)).toBe(item.evidence.quote);
      }
    }

    expect(unmasked.items[0].value).toBe("website for Priya");
    expect(unmasked.items[0].readings).toEqual({
      A: "website for Priya",
      B: "website via https://bakery.com",
    });
    expect(unmasked.items[1].evidence?.quote).toBe("priya@bakery.com");
    expect(unmasked.items[2].evidence?.quote).toBe("email me at priya@bakery.com");
    expect(unmasked.questions[0].text.friendly).toBe("Can Priya share https://bakery.com?");
    expect(unmasked.questions[0].options).toEqual(["use priya@bakery.com", "use Ravi"]);
    expect(unmasked.rejected[0].quote).toBe("quote from Ravi");
  });
});
