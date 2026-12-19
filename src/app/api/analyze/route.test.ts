import { afterEach, describe, expect, it, vi } from "vitest";
import { AnalyzeResponse, ApiError, MAX_INPUT_CHARS } from "@/contracts";
import * as extractorModule from "@/server/llm/extractor";
import * as probeModule from "@/server/llm/probe";
import * as classifierModule from "@/server/pipeline/classifier";
import { MAX_BODY_BYTES, resetRateLimit } from "@/server/pipeline/rate-limit";
import { POST } from "./route";

const makeRequest = (body: unknown, ip = "192.0.2.1") =>
  new Request("http://localhost/api/analyze", {
    method: "POST",
    headers: { "content-type": "application/json", "x-forwarded-for": ip },
    body: JSON.stringify(body),
  });

describe("POST /api/analyze", () => {
  const originalKey = process.env.GROQ_API_KEY;
  const originalNvidiaKey = process.env.NVIDIA_API_KEY;

  afterEach(() => {
    vi.restoreAllMocks();
    resetRateLimit();
    if (originalKey === undefined) delete process.env.GROQ_API_KEY;
    else process.env.GROQ_API_KEY = originalKey;
    if (originalNvidiaKey === undefined) delete process.env.NVIDIA_API_KEY;
    else process.env.NVIDIA_API_KEY = originalNvidiaKey;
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
    delete process.env.NVIDIA_API_KEY;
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

  it("preserves extractClaims as unclear in full mode when runProbe rejects", async () => {
    process.env.GROQ_API_KEY = "test-key";
    vi.spyOn(extractorModule, "extractClaims").mockResolvedValueOnce([
      { slot: "deliverable", value: "website", quote: "website", start: 15, end: 22 },
      { slot: "budget", value: "$5000", quote: "budget is $5000", start: 0, end: 15 },
    ]);
    vi.spyOn(probeModule, "runProbe").mockRejectedValueOnce(new Error("400 json_validate_failed"));

    const res = await POST(makeRequest({ text: "Build a modern website quickly" }));
    expect(res.status).toBe(200);

    const json = AnalyzeResponse.parse(await res.json());
    expect(json.mode).toBe("full");
    expect(json.projectType).toBe("website");
    const deliverable = json.items.find((i) => i.slot === "deliverable");
    expect(deliverable?.status).toBe("unclear");
    expect(deliverable?.evidence?.quote).toBe("website");
    expect(deliverable?.spread).toBeGreaterThanOrEqual(0.25);
    expect(json.rejected).toHaveLength(1);
    expect(json.rejected[0].slot).toBe("budget");
  });

  it("rejects payloads exceeding MAX_BODY_BYTES with 413", async () => {
    const oversized = JSON.stringify({ text: "x".repeat(MAX_BODY_BYTES + 100) });
    const res = await POST(
      new Request("http://localhost/api/analyze", {
        method: "POST",
        headers: { "content-type": "application/json", "x-forwarded-for": "192.0.2.50" },
        body: oversized,
      }),
    );
    expect(res.status).toBe(413);
    expect(ApiError.parse(await res.json()).error).toBe("Request too large");
  });

  it("enforces per-IP rate limiting with 429 and Retry-After", async () => {
    delete process.env.GROQ_API_KEY;
    delete process.env.NVIDIA_API_KEY;
    for (let i = 0; i < 20; i++) {
      const ok = await POST(makeRequest({ text: "Build a website" }, "198.51.100.22"));
      expect(ok.status).toBe(200);
    }
    const blocked = await POST(makeRequest({ text: "Build a website" }, "198.51.100.22"));
    expect(blocked.status).toBe(429);
    expect(Number(blocked.headers.get("Retry-After"))).toBeGreaterThanOrEqual(1);
    expect(ApiError.parse(await blocked.json()).error).toContain("Too many requests");
  });

  it("returns safe 500 error without leaking request text on unexpected internal failure", async () => {
    vi.spyOn(classifierModule, "classifyProject").mockImplementationOnce(() => {
      throw new Error("internal secret stack");
    });

    const res = await POST(makeRequest({ text: "SECRET_CLIENT_TEXT website" }, "192.0.2.99"));
    expect(res.status).toBe(500);
    const body = ApiError.parse(await res.json());
    expect(body.error).toBe("Analysis failed");
    expect(JSON.stringify(body)).not.toContain("SECRET_CLIENT_TEXT");
    expect(JSON.stringify(body)).not.toContain("internal secret stack");
  });
});
