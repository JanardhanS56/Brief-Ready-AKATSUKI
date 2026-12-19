import { describe, expect, it } from "vitest";
import type { LedgerItem } from "@/contracts";
import {
  buildEvalReport,
  cohensKappa,
  computeEvalSummary,
  formatSafeEvalError,
  getRateLimitRetryMs,
  GoldCase,
  matchesOnlyCase,
  parseEvalArgs,
} from "./metrics";

const item = (
  slot: string,
  status: LedgerItem["status"],
  evidence: LedgerItem["evidence"] = null,
): LedgerItem => ({
  slot,
  label: slot,
  status,
  confirmedBy: status === "confirmed" ? "request" : null,
  value: status === "confirmed" ? "value" : null,
  evidence,
  readings: null,
  spread: status === "confirmed" ? 0 : status === "unclear" ? 0.5 : 1,
});

describe("cohensKappa", () => {
  it("returns 1 for perfect agreement and 0 for empty pairs", () => {
    expect(cohensKappa([])).toBe(0);
    expect(
      cohensKappa([
        { gold: "confirmed", pred: "confirmed" },
        { gold: "unclear", pred: "unclear" },
        { gold: "missing", pred: "missing" },
      ]),
    ).toBeCloseTo(1, 5);
  });

  it("computes partial agreement accurately", () => {
    const k = cohensKappa([
      { gold: "confirmed", pred: "confirmed" },
      { gold: "unclear", pred: "unclear" },
      { gold: "missing", pred: "missing" },
      { gold: "missing", pred: "unclear" },
    ]);
    expect(k).toBeGreaterThan(0.4);
    expect(k).toBeLessThan(0.8);
  });
});

describe("computeEvalSummary", () => {
  it("detects unsupported confirmed items, missing recall, and kappa", () => {
    const text = "Build a website quickly";
    const summary = computeEvalSummary([
      {
        id: "001",
        text,
        labels: {
          deliverable: "confirmed",
          deadline: "unclear",
          budget: "missing",
          pages: "missing",
        },
        items: [
          item("deliverable", "confirmed", {
            quote: "website",
            start: 8,
            end: 15,
            source: "request",
          }),
          // Unsupported confirmed item (hallucinated quote)
          item("deadline", "confirmed", {
            quote: "next week",
            start: 0,
            end: 9,
            source: "request",
          }),
          item("budget", "missing"),
          item("pages", "unclear", {
            quote: "quickly",
            start: 16,
            end: 23,
            source: "request",
          }),
        ],
      },
    ]);

    expect(summary.confirmedTotal).toBe(2);
    expect(summary.unsupportedConfirmed).toBe(1);
    expect(summary.unsupportedConfirmedRate).toBe(0.5);
    expect(summary.goldMissingTotal).toBe(2);
    expect(summary.predictedMissingOnGold).toBe(1);
    expect(summary.missingRecall).toBe(0.5);
    expect(summary.comparedSlots).toBe(4);
    expect(summary.crashes).toBe(0);
  });

  it("validates GoldCase schema", () => {
    expect(() =>
      GoldCase.parse({
        id: "001",
        projectType: "website",
        text: "Build a website",
        labels: { deliverable: "confirmed", budget: "missing" },
      }),
    ).not.toThrow();
  });

  it("formats error name/status/code safely without leaking message text or secrets", () => {
    const apiErr = Object.assign(new Error("SECRET_CLIENT_TEXT gsk_1234567890abcdef"), {
      status: 400,
      code: "json_validate_failed",
    });
    apiErr.name = "BadRequestError";
    const formatted = formatSafeEvalError(apiErr);
    expect(formatted).toBe("BadRequestError status=400 code=json_validate_failed");
    expect(formatted).not.toContain("SECRET_CLIENT_TEXT");
    expect(formatted).not.toContain("gsk_");
  });

  it("parses --only, --delay-ms, and --report CLI flags", () => {
    expect(parseEvalArgs([])).toEqual({ only: undefined, delayMs: 0, report: false });
    expect(parseEvalArgs(["--", "--only", "001", "--delay-ms", "500", "--report"])).toEqual({
      only: "001",
      delayMs: 500,
      report: true,
    });
    expect(parseEvalArgs(["--only=016-edge-emptyish", "--delay-ms=250"])).toEqual({
      only: "016-edge-emptyish",
      delayMs: 250,
      report: false,
    });
    expect(() => parseEvalArgs(["--only"])).toThrow(/--only/);
    expect(() => parseEvalArgs(["--only="])).toThrow(/--only=/);
    expect(() => parseEvalArgs(["--delay-ms", "-1"])).toThrow(/--delay-ms/);

    expect(matchesOnlyCase("001-bakery.json", "001", "001")).toBe(true);
    expect(matchesOnlyCase("001-bakery.json", "001", "001-bakery")).toBe(true);
    expect(matchesOnlyCase("010-other.json", "010", "001")).toBe(false);
  });

  it("builds confusion matrix, classifier accuracy, and top mismatches in buildEvalReport", () => {
    const text = "Build a website quickly";
    const report = buildEvalReport([
      {
        id: "001",
        text,
        expectedProjectType: "website",
        predictedProjectType: "website",
        durationMs: 120,
        labels: { deliverable: "confirmed", deadline: "unclear", budget: "missing" },
        items: [
          item("deliverable", "confirmed", {
            quote: "website",
            start: 8,
            end: 15,
            source: "request",
          }),
          item("deadline", "missing"),
          item("budget", "missing"),
        ],
      },
    ]);

    expect(report.classifierCorrect).toBe(1);
    expect(report.classifierTotal).toBe(1);
    expect(report.confusionMatrix.confirmed.confirmed).toBe(1);
    expect(report.confusionMatrix.unclear.missing).toBe(1);
    expect(report.topConfusions).toEqual([{ mismatch: "deadline:unclear->missing", count: 1 }]);
    expect(report.latencyMs).toEqual({ p50: 120, p95: 120, max: 120 });
  });

  it("extracts retry delay for 429 TPM throttling and rejects daily RPD caps", () => {
    expect(getRateLimitRetryMs(new Error("boom"))).toBeNull();
    expect(getRateLimitRetryMs({ status: 400 })).toBeNull();
    expect(getRateLimitRetryMs({ status: 429 })).toBe(20_000);
    expect(
      getRateLimitRetryMs({
        status: 429,
        headers: { get: (k: string) => (k === "retry-after" ? "12" : null) },
      }),
    ).toBe(12_500);
    expect(
      getRateLimitRetryMs({
        status: 429,
        headers: { get: (k: string) => (k === "retry-after" ? "864" : null) },
      }),
    ).toBeNull();
  });
});
