import { afterEach, describe, expect, it, vi } from "vitest";
import { ApiError, type LedgerItem, ReconcileResponse } from "@/contracts";
import * as probeModule from "@/server/llm/probe";
import * as replyExtractorModule from "@/server/llm/reply-extractor";
import { resetRateLimit } from "@/server/pipeline/rate-limit";
import * as reconcileModule from "@/server/pipeline/reconcile";
import { POST } from "./route";

const baseItems: LedgerItem[] = [
  {
    slot: "deliverable",
    label: "Deliverable type",
    status: "confirmed",
    confirmedBy: "request",
    value: "website",
    evidence: { quote: "website", start: 8, end: 15, source: "request" },
    readings: null,
    spread: 0,
  },
  {
    slot: "pages",
    label: "Pages / sections",
    status: "missing",
    confirmedBy: null,
    value: null,
    evidence: null,
    readings: null,
    spread: 1,
  },
];

const makeRequest = (body: unknown, ip = "192.0.2.10") =>
  new Request("http://localhost/api/reconcile", {
    method: "POST",
    headers: { "content-type": "application/json", "x-forwarded-for": ip },
    body: JSON.stringify(body),
  });

describe("POST /api/reconcile", () => {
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

  it("returns 400 for invalid or empty reply requests", async () => {
    const res = await POST(makeRequest({ reply: "   ", projectType: "website", items: [] }));
    expect(res.status).toBe(400);
    expect(ApiError.parse(await res.json()).error).toBe("Invalid request");
  });

  it("promotes verified reply claims and flags conflicts when GROQ_API_KEY is present", async () => {
    process.env.GROQ_API_KEY = "test-key";
    vi.spyOn(replyExtractorModule, "extractReplyClaims").mockResolvedValueOnce([
      { slot: "pages", value: "5 pages", quote: "5 pages", start: 8, end: 15 },
      { slot: "deliverable", value: "mobile app", quote: "mobile app", start: 20, end: 30 },
    ]);
    vi.spyOn(probeModule, "runProbe").mockResolvedValueOnce([
      {
        slot: "pages",
        a: { value: "5 pages", normalized: "5 pages", effort: 2, quote: "5 pages" },
        b: { value: "5 pages", normalized: "5 pages", effort: 2, quote: "5 pages" },
      },
    ]);

    const res = await POST(
      makeRequest({
        reply: "We need 5 pages and mobile app please.",
        projectType: "website",
        items: baseItems,
      }),
    );

    expect(res.status).toBe(200);
    const json = ReconcileResponse.parse(await res.json());
    expect(json.items.find((i) => i.slot === "pages")).toMatchObject({
      status: "confirmed",
      confirmedBy: "reply",
      value: "5 pages",
    });
    expect(json.conflicts).toHaveLength(1);
    expect(json.conflicts[0].slot).toBe("deliverable");
  });

  it("keeps open reply claims as unclear and preserves conflicts when runProbe fails", async () => {
    process.env.GROQ_API_KEY = "test-key";
    vi.spyOn(replyExtractorModule, "extractReplyClaims").mockResolvedValueOnce([
      { slot: "pages", value: "5 pages", quote: "5 pages", start: 8, end: 15 },
      { slot: "deliverable", value: "flexible", quote: "flexible", start: 27, end: 35 },
    ]);
    vi.spyOn(probeModule, "runProbe").mockRejectedValueOnce(new Error("probe failed"));

    const res = await POST(
      makeRequest({
        reply: "We need 5 pages and maybe flexible scope.",
        projectType: "website",
        items: baseItems,
      }),
    );

    expect(res.status).toBe(200);
    const json = ReconcileResponse.parse(await res.json());
    expect(json.items.find((i) => i.slot === "pages")).toMatchObject({
      status: "unclear",
      confirmedBy: null,
      value: null,
    });
    expect(json.conflicts).toHaveLength(1);
    expect(json.conflicts[0]).toMatchObject({
      slot: "deliverable",
      existing: "website",
      incoming: "flexible",
    });
  });

  it("keeps items unchanged without crashing when GROQ_API_KEY is missing or extractor fails", async () => {
    delete process.env.GROQ_API_KEY;
    delete process.env.NVIDIA_API_KEY;
    const res1 = await POST(
      makeRequest({ reply: "5 pages", projectType: "website", items: baseItems }),
    );
    expect(res1.status).toBe(200);
    expect(ReconcileResponse.parse(await res1.json()).items).toEqual(baseItems);

    process.env.GROQ_API_KEY = "test-key";
    vi.spyOn(replyExtractorModule, "extractReplyClaims").mockRejectedValueOnce(new Error("down"));
    vi.spyOn(probeModule, "runProbe").mockResolvedValueOnce([]);
    const res2 = await POST(
      makeRequest({ reply: "5 pages", projectType: "website", items: baseItems }),
    );
    expect(res2.status).toBe(200);
    expect(ReconcileResponse.parse(await res2.json()).items).toEqual(baseItems);
  });

  it("returns safe 500 error without leaking reply text on unexpected internal error", async () => {
    vi.spyOn(reconcileModule, "reconcile").mockImplementationOnce(() => {
      throw new Error("internal trace");
    });

    const res = await POST(
      makeRequest({ reply: "SECRET_REPLY_TEXT", projectType: "website", items: baseItems }),
    );
    expect(res.status).toBe(500);
    const err = ApiError.parse(await res.json());
    expect(err.error).toBe("Reconciliation failed");
    expect(JSON.stringify(err)).not.toContain("SECRET_REPLY_TEXT");
  });

  it("enforces per-IP rate limiting with 429 and Retry-After", async () => {
    delete process.env.GROQ_API_KEY;
    delete process.env.NVIDIA_API_KEY;
    for (let i = 0; i < 20; i++) {
      const ok = await POST(
        makeRequest(
          { reply: "5 pages", projectType: "website", items: baseItems },
          "198.51.100.44",
        ),
      );
      expect(ok.status).toBe(200);
    }
    const blocked = await POST(
      makeRequest({ reply: "5 pages", projectType: "website", items: baseItems }, "198.51.100.44"),
    );
    expect(blocked.status).toBe(429);
    expect(Number(blocked.headers.get("Retry-After"))).toBeGreaterThanOrEqual(1);
  });
});
