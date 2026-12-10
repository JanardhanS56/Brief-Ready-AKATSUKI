import { afterEach, describe, expect, it, vi } from "vitest";
import { AnalyzeResponse, MAX_INPUT_CHARS } from "@/contracts";
import * as extractorModule from "@/server/llm/extractor";
import * as probeModule from "@/server/llm/probe";
import { POST } from "./route";

const makeRequest = (body: unknown) =>
  new Request("http://localhost/api/analyze", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body),
  });

describe("POST /api/analyze", () => {
  const originalKey = process.env.GROQ_API_KEY;

  afterEach(() => {
    vi.restoreAllMocks();
    if (originalKey === undefined) delete process.env.GROQ_API_KEY;
    else process.env.GROQ_API_KEY = originalKey;
  });

  it("returns 400 for invalid, empty, or oversized requests", async () => {
    const emptyRes = await POST(makeRequest({ text: "   " }));
    expect(emptyRes.status).toBe(400);

    const overRes = await POST(makeRequest({ text: "a".repeat(MAX_INPUT_CHARS + 1) }));
    expect(overRes.status).toBe(400);

    const badJsonRes = await POST(
      new Request("http://localhost/api/analyze", { method: "POST", body: "{not-json" }),
    );
    expect(badJsonRes.status).toBe(400);
  });

  it("falls back to rules_only when GROQ_API_KEY is missing", async () => {
    delete process.env.GROQ_API_KEY;
    const extractSpy = vi.spyOn(extractorModule, "extractClaims");
    const probeSpy = vi.spyOn(probeModule, "runProbe");

    const res = await POST(makeRequest({ text: "Build a modern website quickly" }));
    expect(res.status).toBe(200);

    const json = AnalyzeResponse.parse(await res.json());
    expect(json.mode).toBe("rules_only");
    expect(json.projectType).toBe("website");
    expect(json.vagueHits.map((h) => h.term)).toEqual(["modern", "quickly"]);
    expect(json.items.every((i) => i.status === "missing")).toBe(true);
    expect(extractSpy).not.toHaveBeenCalled();
    expect(probeSpy).not.toHaveBeenCalled();
  });

  it("runs extractClaims and runProbe in parallel and verifies claims in full mode", async () => {
    process.env.GROQ_API_KEY = "test-key";
    vi.spyOn(extractorModule, "extractClaims").mockResolvedValueOnce([
      { slot: "deliverable", value: "website", quote: "website", start: 15, end: 22 },
      { slot: "budget", value: "$5000", quote: "budget is $5000", start: 0, end: 15 },
    ]);
    vi.spyOn(probeModule, "runProbe").mockResolvedValueOnce([
      {
        slot: "deliverable",
        a: { value: "website", normalized: "website", effort: 2, quote: "website" },
        b: { value: "website", normalized: "website", effort: 2, quote: "website" },
      },
    ]);

    const res = await POST(makeRequest({ text: "Build a modern website quickly" }));
    expect(res.status).toBe(200);

    const json = AnalyzeResponse.parse(await res.json());
    expect(json.mode).toBe("full");
    expect(json.projectType).toBe("website");
    const deliverable = json.items.find((i) => i.slot === "deliverable");
    expect(deliverable?.status).toBe("confirmed");
    expect(json.rejected).toHaveLength(1);
    expect(json.rejected[0].slot).toBe("budget");
  });

  it("falls back to rules_only when an LLM call throws", async () => {
    process.env.GROQ_API_KEY = "test-key";
    vi.spyOn(extractorModule, "extractClaims").mockRejectedValueOnce(new Error("API down"));
    vi.spyOn(probeModule, "runProbe").mockResolvedValueOnce([]);

    const res = await POST(
      makeRequest({ text: "Build a modern website", projectType: "landing_page" }),
    );
    expect(res.status).toBe(200);

    const json = AnalyzeResponse.parse(await res.json());
    expect(json.mode).toBe("rules_only");
    expect(json.projectType).toBe("landing_page");
    expect(json.vagueHits.map((h) => h.term)).toEqual(["modern"]);
  });
});
