import { afterEach, describe, expect, it, vi } from "vitest";
import { checkRateLimit, checkRateLimitAsync, getClientIp, resetRateLimit } from "./rate-limit";

describe("rate-limit", () => {
  const originalUrl = process.env.UPSTASH_REDIS_REST_URL;
  const originalToken = process.env.UPSTASH_REDIS_REST_TOKEN;

  afterEach(() => {
    vi.restoreAllMocks();
    resetRateLimit();
    if (originalUrl === undefined) delete process.env.UPSTASH_REDIS_REST_URL;
    else process.env.UPSTASH_REDIS_REST_URL = originalUrl;
    if (originalToken === undefined) delete process.env.UPSTASH_REDIS_REST_TOKEN;
    else process.env.UPSTASH_REDIS_REST_TOKEN = originalToken;
  });

  it("allows up to the limit per IP and blocks subsequent requests until window expires", () => {
    const t0 = 1_000_000;
    expect(checkRateLimit("1.2.3.4", { limit: 2, windowMs: 10_000, now: t0 })).toEqual({
      allowed: true,
      remaining: 1,
      retryAfterSeconds: 0,
    });
    expect(checkRateLimit("1.2.3.4", { limit: 2, windowMs: 10_000, now: t0 + 1000 })).toEqual({
      allowed: true,
      remaining: 0,
      retryAfterSeconds: 0,
    });

    const blocked = checkRateLimit("1.2.3.4", { limit: 2, windowMs: 10_000, now: t0 + 2000 });
    expect(blocked.allowed).toBe(false);
    expect(blocked.remaining).toBe(0);
    expect(blocked.retryAfterSeconds).toBe(8);

    // Different IP is unaffected
    expect(checkRateLimit("5.6.7.8", { limit: 2, windowMs: 10_000, now: t0 + 2000 }).allowed).toBe(
      true,
    );

    // Window slides past first hit
    expect(
      checkRateLimit("1.2.3.4", { limit: 2, windowMs: 10_000, now: t0 + 10_001 }).allowed,
    ).toBe(true);
  });

  it("extracts client IP from x-forwarded-for or x-real-ip with unknown fallback", () => {
    const req1 = new Request("http://localhost/api/analyze", {
      headers: { "x-forwarded-for": "203.0.113.10, 10.0.0.1" },
    });
    expect(getClientIp(req1)).toBe("203.0.113.10");

    const req2 = new Request("http://localhost/api/analyze", {
      headers: { "x-real-ip": "198.51.100.7" },
    });
    expect(getClientIp(req2)).toBe("198.51.100.7");

    expect(getClientIp(new Request("http://localhost/api/analyze"))).toBe("unknown");
  });

  it("isolates rate limit budgets across route namespaces", () => {
    const t0 = 2_000_000;
    expect(
      checkRateLimit("1.2.3.4", { namespace: "analyze", limit: 1, windowMs: 10_000, now: t0 })
        .allowed,
    ).toBe(true);
    expect(
      checkRateLimit("1.2.3.4", { namespace: "analyze", limit: 1, windowMs: 10_000, now: t0 + 100 })
        .allowed,
    ).toBe(false);
    expect(
      checkRateLimit("1.2.3.4", {
        namespace: "reconcile",
        limit: 1,
        windowMs: 10_000,
        now: t0 + 100,
      }).allowed,
    ).toBe(true);
  });

  it("prefers x-real-ip and rightmost non-private x-forwarded-for against spoofed leading IPs", () => {
    const reqWithRealIp = new Request("http://localhost/api/analyze", {
      headers: {
        "x-forwarded-for": "9.9.9.9, 203.0.113.10",
        "x-real-ip": "198.51.100.7",
      },
    });
    expect(getClientIp(reqWithRealIp)).toBe("198.51.100.7");

    const reqSpoofedLeading = new Request("http://localhost/api/analyze", {
      headers: { "x-forwarded-for": "9.9.9.9, 203.0.113.10, 10.0.0.2" },
    });
    expect(getClientIp(reqSpoofedLeading)).toBe("203.0.113.10");
  });

  it("uses Upstash Redis REST pipeline when configured, hashing the IP key", async () => {
    process.env.UPSTASH_REDIS_REST_URL = "https://example.upstash.io/";
    process.env.UPSTASH_REDIS_REST_TOKEN = "secret-token";

    const fetchSpy = vi
      .spyOn(globalThis, "fetch")
      .mockResolvedValueOnce(
        new Response(JSON.stringify([{ result: 1 }, { result: -1 }]), { status: 200 }),
      )
      .mockResolvedValueOnce(new Response(JSON.stringify([{ result: 1 }]), { status: 200 }))
      .mockResolvedValueOnce(
        new Response(JSON.stringify([{ result: 3 }, { result: 14_200 }]), { status: 200 }),
      );

    const first = await checkRateLimitAsync("203.0.113.99", {
      namespace: "analyze",
      limit: 2,
      windowMs: 60_000,
      now: 1_800_000,
    });
    expect(first).toEqual({ allowed: true, remaining: 1, retryAfterSeconds: 0 });
    expect(fetchSpy).toHaveBeenCalledTimes(2);
    expect(fetchSpy.mock.calls[0]?.[0]).toBe("https://example.upstash.io/pipeline");
    const firstBody = String(fetchSpy.mock.calls[0]?.[1]?.body ?? "");
    expect(firstBody).not.toContain("203.0.113.99");
    expect(firstBody).toContain('"rl:');

    const blocked = await checkRateLimitAsync("203.0.113.99", {
      namespace: "analyze",
      limit: 2,
      windowMs: 60_000,
      now: 1_805_000,
    });
    expect(blocked).toEqual({ allowed: false, remaining: 0, retryAfterSeconds: 15 });
  });

  it("falls back silently to the in-memory Map when Upstash env is unset or unreachable", async () => {
    delete process.env.UPSTASH_REDIS_REST_URL;
    delete process.env.UPSTASH_REDIS_REST_TOKEN;

    const noEnv = await checkRateLimitAsync("198.51.100.5", {
      limit: 2,
      windowMs: 10_000,
      now: 3_000_000,
    });
    expect(noEnv).toEqual({ allowed: true, remaining: 1, retryAfterSeconds: 0 });

    process.env.UPSTASH_REDIS_REST_URL = "https://example.upstash.io";
    process.env.UPSTASH_REDIS_REST_TOKEN = "secret-token";
    vi.spyOn(globalThis, "fetch").mockRejectedValueOnce(new Error("network down"));

    const fallback = await checkRateLimitAsync("198.51.100.5", {
      limit: 2,
      windowMs: 10_000,
      now: 3_001_000,
    });
    expect(fallback).toEqual({ allowed: true, remaining: 0, retryAfterSeconds: 0 });

    vi.spyOn(globalThis, "fetch").mockResolvedValueOnce(new Response("err", { status: 503 }));
    const blockedFallback = await checkRateLimitAsync("198.51.100.5", {
      limit: 2,
      windowMs: 10_000,
      now: 3_002_000,
    });
    expect(blockedFallback.allowed).toBe(false);
    expect(blockedFallback.retryAfterSeconds).toBe(8);
  });
});
