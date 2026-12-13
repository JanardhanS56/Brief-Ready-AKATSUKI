import { afterEach, describe, expect, it } from "vitest";
import { checkRateLimit, getClientIp, resetRateLimit } from "./rate-limit";

describe("rate-limit", () => {
  afterEach(() => {
    resetRateLimit();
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
});
