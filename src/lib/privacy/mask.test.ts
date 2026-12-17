import { describe, expect, it } from "vitest";
import type { AnalyzeResponse, ReconcileResponse } from "@/contracts";
import { findVagueTerms } from "@/server/pipeline/rules";
import { verifyQuote } from "@/server/pipeline/verifier";
import { getLexicon } from "@/shared/data";
import { maskPII, unmaskReconcileResponse, unmaskResponse } from "./mask";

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

  it("supports token prefixes and existingMap counter offsets to avoid collisions", () => {
    const req = maskPII("Hi Alice, email alice@a.com.");
    const prefixed = maskPII("Hi Bob, email bob@b.com.", {
      prefix: "REPLY",
      existingMap: req.map,
    });
    expect(prefixed.masked).toBe("Hi [REPLY_NAME_1], email [REPLY_EMAIL_1].");
    expect(prefixed.map).toEqual([
      { token: "[REPLY_NAME_1]", original: "Bob" },
      { token: "[REPLY_EMAIL_1]", original: "bob@b.com" },
    ]);

    const offsetOnly = maskPII("Hi Bob, email bob@b.com.", { existingMap: req.map });
    expect(offsetOnly.masked).toBe("Hi [NAME_2], email [EMAIL_2].");
    expect(offsetOnly.map).toEqual([
      { token: "[NAME_2]", original: "Bob" },
      { token: "[EMAIL_2]", original: "bob@b.com" },
    ]);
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

  it("restores offsets accurately even when map is shallow-copied", () => {
    const raw = "Email priya@bakery.com for a modern website.";
    const { masked, map } = maskPII(raw);
    const websiteEv = verifyQuote(masked, { quote: "website", start: 0, end: 0 }, "request")!;

    const unmasked = unmaskResponse(
      {
        mode: "full",
        projectType: "website",
        items: [
          {
            slot: "deliverable",
            label: "Deliverable type",
            status: "confirmed",
            confirmedBy: "request",
            value: "website",
            evidence: websiteEv,
            readings: null,
            spread: 0,
          },
        ],
        vagueHits: [],
        questions: [],
        rejected: [],
      },
      [...map],
    );

    const ev = unmasked.items[0].evidence!;
    expect(raw.slice(ev.start, ev.end)).toBe("website");
  });
});

describe("unmaskReconcileResponse", () => {
  it("unmasks reply fields with replyMap before requestMap even if tokens collide", () => {
    const req = maskPII("Contact alice@a.com for the website.");
    const replyRaw = "Send assets to bob@b.com instead.";
    const reply = maskPII(replyRaw);

    const reconciled: ReconcileResponse = {
      items: [
        {
          slot: "content_owner",
          label: "Content owner",
          status: "confirmed",
          confirmedBy: "request",
          value: "[EMAIL_1]",
          evidence: { quote: "[EMAIL_1]", start: 8, end: 17, source: "request" },
          readings: null,
          spread: 0,
        },
        {
          slot: "design_reference",
          label: "Design reference",
          status: "confirmed",
          confirmedBy: "reply",
          value: "assets via [EMAIL_1]",
          evidence: {
            quote: "[EMAIL_1]",
            start: reply.masked.indexOf("[EMAIL_1]"),
            end: reply.masked.indexOf("[EMAIL_1]") + "[EMAIL_1]".length,
            source: "reply",
          },
          readings: null,
          spread: 0,
        },
      ],
      conflicts: [
        {
          slot: "content_owner",
          existing: "[EMAIL_1]",
          incoming: "[EMAIL_1]",
          evidence: {
            quote: "[EMAIL_1]",
            start: reply.masked.indexOf("[EMAIL_1]"),
            end: reply.masked.indexOf("[EMAIL_1]") + "[EMAIL_1]".length,
            source: "reply",
          },
        },
      ],
      questions: [],
    };

    const unmasked = unmaskReconcileResponse(reconciled, req.map, [...reply.map]);
    expect(unmasked.items[0].value).toBe("alice@a.com");
    expect(unmasked.items[1].value).toBe("assets via bob@b.com");
    expect(unmasked.items[1].evidence).toEqual({
      quote: "bob@b.com",
      start: replyRaw.indexOf("bob@b.com"),
      end: replyRaw.indexOf("bob@b.com") + "bob@b.com".length,
      source: "reply",
    });
    expect(unmasked.conflicts[0]).toEqual({
      slot: "content_owner",
      existing: "alice@a.com",
      incoming: "bob@b.com",
      evidence: {
        quote: "bob@b.com",
        start: replyRaw.indexOf("bob@b.com"),
        end: replyRaw.indexOf("bob@b.com") + "bob@b.com".length,
        source: "reply",
      },
    });
  });

  it("masks international/WhatsApp phones and accented names without offset drift across REPLY_ turns", () => {
    const req = maskPII("Bonjour Zoë,\nBudget €2,500. Call (+91) 98765 43210.");
    expect(req.masked).toBe("Bonjour [NAME_1],\nBudget €2,500. Call [PHONE_1].");

    const replyRaw =
      "Hola José García! 🚀 Presupuesto ₹1,50,000 confirmado; WhatsApp: 612 345 678 o wa.me/919876543210 y 06 12 34 56 78.\nCordialement,\nJean-Luc";
    const reply = maskPII(replyRaw, { prefix: "REPLY", existingMap: req.map });

    expect(reply.masked).not.toContain("José García");
    expect(reply.masked).not.toContain("612 345 678");
    expect(reply.masked).not.toContain("wa.me/919876543210");
    expect(reply.masked).not.toContain("06 12 34 56 78");
    expect(reply.masked).not.toContain("Jean-Luc");
    expect(reply.masked).toContain("[REPLY_NAME_1]");
    expect(reply.masked).toContain("[REPLY_PHONE_1]");
    expect(reply.masked).toContain("[REPLY_URL_1]");
    expect(reply.masked).toContain("[REPLY_PHONE_2]");
    expect(reply.masked).toContain("[REPLY_NAME_2]");

    const budgetEv = verifyQuote(
      reply.masked,
      { quote: "Presupuesto ₹1,50,000 confirmado", start: 0, end: 0 },
      "reply",
    )!;
    const phoneEv = verifyQuote(
      reply.masked,
      { quote: "WhatsApp: [REPLY_PHONE_1] o [REPLY_URL_1] y [REPLY_PHONE_2]", start: 0, end: 0 },
      "reply",
    )!;
    expect(budgetEv).not.toBeNull();
    expect(phoneEv).not.toBeNull();

    const reconciled: ReconcileResponse = {
      items: [
        {
          slot: "budget",
          label: "Budget",
          status: "confirmed",
          confirmedBy: "reply",
          value: "₹1,50,000 via [REPLY_PHONE_1]",
          evidence: budgetEv,
          readings: null,
          spread: 0,
        },
        {
          slot: "content_owner",
          label: "Content owner",
          status: "confirmed",
          confirmedBy: "reply",
          value: "[REPLY_NAME_1] / [REPLY_NAME_2]",
          evidence: phoneEv,
          readings: null,
          spread: 0,
        },
      ],
      conflicts: [
        {
          slot: "budget",
          existing: "[PHONE_1]",
          incoming: "[REPLY_PHONE_2]",
          evidence: phoneEv,
        },
      ],
      questions: [],
    };

    const unmasked = unmaskReconcileResponse(reconciled, req.map, reply.map);
    for (const item of unmasked.items) {
      if (item.evidence) {
        expect(replyRaw.slice(item.evidence.start, item.evidence.end)).toBe(item.evidence.quote);
      }
    }
    expect(
      replyRaw.slice(unmasked.conflicts[0].evidence.start, unmasked.conflicts[0].evidence.end),
    ).toBe(unmasked.conflicts[0].evidence.quote);
    expect(unmasked.items[0].value).toBe("₹1,50,000 via 612 345 678");
    expect(unmasked.items[1].value).toBe("José García / Jean-Luc");
    expect(unmasked.conflicts[0].existing).toBe("(+91) 98765 43210");
    expect(unmasked.conflicts[0].incoming).toBe("06 12 34 56 78");
  });

  it("masks bidi-wrapped international numbers and 0-prefixed mobile numbers without touching dates/prices", () => {
    const raw =
      "WA \u202A+91 98765 43210\u202C or 09876543210, 00 33 6 12 34 56 78. Budget $5,000.";
    const { masked, map } = maskPII(raw);
    expect(masked).toContain("[PHONE_1]");
    expect(masked).toContain("[PHONE_2]");
    expect(masked).toContain("[PHONE_3]");
    expect(masked).toContain("$5,000");
    expect(map).toHaveLength(3);
  });
});
