import { describe, expect, it, vi } from "vitest";
import fixture from "@/contracts/fixtures/bakery.json";
import { MAX_INPUT_CHARS, type AnalyzeResponse } from "@/contracts";
import { analyzeRequest, ClientApiError } from "./api";

describe("analyzeRequest", () => {
  it("masks PII before sending, validates response, and unmasks tokens and offsets", async () => {
    const raw =
      "Hi Priya, email me at priya@bakery.com for a modern website quickly.\nThanks,\nRavi";
    let sentBody = "";

    const mockFetch = vi.fn(async (_url: string | URL | Request, init?: RequestInit) => {
      sentBody = String(init?.body ?? "");
      const parsedSent = JSON.parse(sentBody) as { text: string; projectType?: string };
      const modernStart = parsedSent.text.indexOf("modern");
      const mailStart = parsedSent.text.indexOf("[EMAIL_1]");

      const serverResponse: AnalyzeResponse = {
        mode: "full",
        projectType: "website",
        items: [
          {
            slot: "visual_style",
            label: "Visual style",
            status: "unclear",
            confirmedBy: null,
            value: null,
            evidence: {
              quote: "modern",
              start: modernStart,
              end: modernStart + "modern".length,
              source: "request",
            },
            readings: { A: "minimal", B: "custom" },
            spread: 0.75,
          },
          {
            slot: "content_owner",
            label: "Content owner",
            status: "confirmed",
            confirmedBy: "request",
            value: "[EMAIL_1]",
            evidence: {
              quote: "[EMAIL_1]",
              start: mailStart,
              end: mailStart + "[EMAIL_1]".length,
              source: "request",
            },
            readings: { A: "[EMAIL_1]", B: "[EMAIL_1]" },
            spread: 0,
          },
        ],
        vagueHits: [{ term: "modern", start: modernStart, end: modernStart + "modern".length }],
        questions: [
          {
            id: "q1",
            slots: ["visual_style"],
            text: {
              friendly: "Could [NAME_1] share examples?",
              formal: "Could [NAME_1] provide examples?",
            },
            options: ["contact [EMAIL_1]", "ask [NAME_2]"],
            priority: 0.75,
            mustAsk: true,
          },
        ],
        rejected: [],
      };

      return new Response(JSON.stringify(serverResponse), {
        status: 200,
        headers: { "Content-Type": "application/json" },
      });
    });

    const { response, piiMap } = await analyzeRequest(raw, "website", {
      fetchImpl: mockFetch as typeof fetch,
    });

    expect(mockFetch).toHaveBeenCalledTimes(1);
    expect(sentBody).not.toContain("priya@bakery.com");
    expect(sentBody).not.toContain("Priya");
    expect(sentBody).not.toContain("Ravi");
    expect(JSON.parse(sentBody).projectType).toBe("website");
    expect(piiMap.length).toBeGreaterThan(0);

    const visual = response.items[0];
    expect(visual.evidence).toEqual({
      quote: "modern",
      start: raw.indexOf("modern"),
      end: raw.indexOf("modern") + "modern".length,
      source: "request",
    });
    expect(raw.slice(visual.evidence!.start, visual.evidence!.end)).toBe("modern");

    const owner = response.items[1];
    expect(owner.value).toBe("priya@bakery.com");
    expect(owner.evidence?.quote).toBe("priya@bakery.com");
    expect(raw.slice(owner.evidence!.start, owner.evidence!.end)).toBe("priya@bakery.com");

    expect(response.questions[0].text.friendly).toBe("Could Priya share examples?");
    expect(response.questions[0].options).toEqual(["contact priya@bakery.com", "ask Ravi"]);
  });

  it("handles the bakery fixture response cleanly without PII", async () => {
    const mockFetch = vi.fn(
      async () =>
        new Response(JSON.stringify(fixture.response), {
          status: 200,
          headers: { "Content-Type": "application/json" },
        }),
    );

    const { response, piiMap } = await analyzeRequest(fixture.text, undefined, {
      fetchImpl: mockFetch as typeof fetch,
    });

    expect(piiMap).toEqual([]);
    expect(response.mode).toBe("fixture");
    expect(response.items).toHaveLength(fixture.response.items.length);
  });

  it("rejects empty or oversized input without calling fetch", async () => {
    const mockFetch = vi.fn();
    await expect(
      analyzeRequest("   ", undefined, { fetchImpl: mockFetch as typeof fetch }),
    ).rejects.toThrow(ClientApiError);
    await expect(
      analyzeRequest("a".repeat(MAX_INPUT_CHARS + 1), undefined, {
        fetchImpl: mockFetch as typeof fetch,
      }),
    ).rejects.toThrow(ClientApiError);
    expect(mockFetch).not.toHaveBeenCalled();
  });

  it("surfaces API error messages and rejects invalid payloads", async () => {
    const rateLimited = vi.fn(
      async () =>
        new Response(JSON.stringify({ error: "Too many requests. Please wait and try again." }), {
          status: 429,
        }),
    );
    await expect(
      analyzeRequest("Build a website", undefined, { fetchImpl: rateLimited as typeof fetch }),
    ).rejects.toMatchObject({
      name: "ClientApiError",
      status: 429,
      message: "Too many requests. Please wait and try again.",
    });

    const malformed = vi.fn(
      async () => new Response(JSON.stringify({ ok: true }), { status: 200 }),
    );
    await expect(
      analyzeRequest("Build a website", undefined, { fetchImpl: malformed as typeof fetch }),
    ).rejects.toThrow(ClientApiError);
  });
});
