import { z } from "zod";
import { type LedgerItem, ProjectType } from "@/contracts";
import { verifyQuote } from "@/server/pipeline/verifier";

export const EvalLabel = z.enum(["confirmed", "unclear", "missing"]);
export type EvalLabel = z.infer<typeof EvalLabel>;

export const GoldCase = z.object({
  id: z.string().min(1),
  projectType: ProjectType,
  text: z.string(),
  labels: z.record(z.string(), EvalLabel),
});
export type GoldCase = z.infer<typeof GoldCase>;

export type CaseEvalResult = {
  id: string;
  text: string;
  items: LedgerItem[];
  labels: Record<string, EvalLabel>;
  crashed?: boolean;
  expectedProjectType?: string;
  predictedProjectType?: string;
  durationMs?: number;
};

export type EvalReport = {
  confusionMatrix: Record<EvalLabel, Record<EvalLabel, number>>;
  classifierCorrect: number;
  classifierTotal: number;
  latencyMs: { p50: number; p95: number; max: number };
  topConfusions: Array<{ mismatch: string; count: number }>;
  perCase: Array<{
    id: string;
    expectedType?: string;
    predictedType?: string;
    crashed: boolean;
    unsupportedConfirmed: number;
    missingRecall: number;
    kappa: number;
    durationMs: number;
    mismatches: string[];
  }>;
};

export type EvalSummary = {
  cases: number;
  crashes: number;
  confirmedTotal: number;
  unsupportedConfirmed: number;
  unsupportedConfirmedRate: number;
  goldMissingTotal: number;
  predictedMissingOnGold: number;
  missingRecall: number;
  comparedSlots: number;
  kappa: number;
};

const LABELS: EvalLabel[] = ["confirmed", "unclear", "missing"];

function toEvalLabel(status: LedgerItem["status"]): EvalLabel {
  return status === "user_set" ? "confirmed" : status;
}

export function cohensKappa(pairs: Array<{ gold: EvalLabel; pred: EvalLabel }>): number {
  const n = pairs.length;
  if (n === 0) return 0;

  const idx: Record<EvalLabel, number> = { confirmed: 0, unclear: 1, missing: 2 };
  const matrix = [
    [0, 0, 0],
    [0, 0, 0],
    [0, 0, 0],
  ];

  for (const { gold, pred } of pairs) {
    matrix[idx[gold]][idx[pred]] += 1;
  }

  let agreements = 0;
  let expected = 0;
  for (let c = 0; c < LABELS.length; c++) {
    agreements += matrix[c][c];
    const rowSum = matrix[c][0] + matrix[c][1] + matrix[c][2];
    const colSum = matrix[0][c] + matrix[1][c] + matrix[2][c];
    expected += (rowSum / n) * (colSum / n);
  }

  const observed = agreements / n;
  if (1 - expected === 0) return observed === 1 ? 1 : 0;
  return (observed - expected) / (1 - expected);
}

/** Formats error name/status/code safely without echoing request text or API keys. */
export function formatSafeEvalError(err: unknown): string {
  const name = err instanceof Error ? err.name : typeof err;
  const parts = [name];
  if (err && typeof err === "object") {
    if ("status" in err && typeof err.status === "number") {
      parts.push(`status=${err.status}`);
    }
    if ("code" in err && typeof err.code === "string" && err.code) {
      parts.push(`code=${err.code}`);
    }
  }
  return parts.join(" ");
}

/**
 * Extracts a retry delay in milliseconds from a 429 rate-limit error.
 * Returns null if the error is not a 429 or the Retry-After exceeds `maxWaitMs`
 * (e.g., daily RPD quota exhaustion rather than per-minute TPM throttling).
 */
export function getRateLimitRetryMs(err: unknown, maxWaitMs = 90_000): number | null {
  if (!err || typeof err !== "object") return null;
  if (!("status" in err) || err.status !== 429) return null;

  const headers =
    "headers" in err && err.headers && typeof err.headers === "object" ? err.headers : null;
  let rawRetryAfter: string | null = null;
  if (headers && "get" in headers && typeof headers.get === "function") {
    rawRetryAfter = headers.get("retry-after");
  }

  if (rawRetryAfter) {
    const seconds = Number(rawRetryAfter);
    if (Number.isFinite(seconds) && seconds > 0) {
      const ms = Math.ceil(seconds * 1000) + 500;
      return ms <= maxWaitMs ? ms : null;
    }
  }

  return 20_000;
}

export function parseEvalArgs(argv: string[]): {
  only?: string;
  delayMs: number;
  report: boolean;
} {
  let only: string | undefined;
  let delayMs = 0;
  let report = false;
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg === "--") continue;
    if (arg === "--report") {
      report = true;
    } else if (arg === "--only") {
      const next = argv[i + 1]?.trim();
      if (!next || next.startsWith("--")) {
        throw new Error("Missing case id after --only");
      }
      only = next;
      i += 1;
    } else if (arg.startsWith("--only=")) {
      const value = arg.slice("--only=".length).trim();
      if (!value) {
        throw new Error("Missing case id after --only=");
      }
      only = value;
    } else if (arg === "--delay-ms") {
      const next = Number(argv[i + 1]);
      if (!Number.isFinite(next) || next < 0) {
        throw new Error("Invalid non-negative number after --delay-ms");
      }
      delayMs = next;
      i += 1;
    } else if (arg.startsWith("--delay-ms=")) {
      const value = Number(arg.slice("--delay-ms=".length));
      if (!Number.isFinite(value) || value < 0) {
        throw new Error("Invalid non-negative number after --delay-ms=");
      }
      delayMs = value;
    }
  }
  return { only, delayMs, report };
}

export function matchesOnlyCase(file: string, caseId: string, only: string): boolean {
  const stem = file.replace(/\.json$/i, "");
  return caseId === only || file === only || stem === only || stem.startsWith(`${only}-`);
}

export function computeEvalSummary(results: CaseEvalResult[]): EvalSummary {
  let crashes = 0;
  let confirmedTotal = 0;
  let unsupportedConfirmed = 0;
  let goldMissingTotal = 0;
  let predictedMissingOnGold = 0;
  const pairs: Array<{ gold: EvalLabel; pred: EvalLabel }> = [];

  for (const res of results) {
    if (res.crashed) {
      crashes += 1;
      continue;
    }

    const bySlot = new Map(res.items.map((item) => [item.slot, item]));

    for (const item of res.items) {
      if (item.status === "confirmed") {
        confirmedTotal += 1;
        const ev = item.evidence;
        const valid =
          ev !== null &&
          res.text.slice(ev.start, ev.end) === ev.quote &&
          verifyQuote(res.text, ev, ev.source) !== null;
        if (!valid) unsupportedConfirmed += 1;
      }
    }

    for (const [slot, goldLabel] of Object.entries(res.labels)) {
      const item = bySlot.get(slot);
      if (!item) continue;
      const predLabel = toEvalLabel(item.status);
      pairs.push({ gold: goldLabel, pred: predLabel });

      if (goldLabel === "missing") {
        goldMissingTotal += 1;
        if (predLabel === "missing") predictedMissingOnGold += 1;
      }
    }
  }

  return {
    cases: results.length,
    crashes,
    confirmedTotal,
    unsupportedConfirmed,
    unsupportedConfirmedRate: confirmedTotal === 0 ? 0 : unsupportedConfirmed / confirmedTotal,
    goldMissingTotal,
    predictedMissingOnGold,
    missingRecall: goldMissingTotal === 0 ? 1 : predictedMissingOnGold / goldMissingTotal,
    comparedSlots: pairs.length,
    kappa: cohensKappa(pairs),
  };
}

function percentile(sorted: number[], p: number): number {
  if (sorted.length === 0) return 0;
  const idx = Math.min(sorted.length - 1, Math.max(0, Math.ceil(p * sorted.length) - 1));
  return sorted[idx] ?? 0;
}

/** Builds a safe, PII-free diagnostic breakdown across eval cases. */
export function buildEvalReport(results: CaseEvalResult[]): EvalReport {
  const confusionMatrix: Record<EvalLabel, Record<EvalLabel, number>> = {
    confirmed: { confirmed: 0, unclear: 0, missing: 0 },
    unclear: { confirmed: 0, unclear: 0, missing: 0 },
    missing: { confirmed: 0, unclear: 0, missing: 0 },
  };
  const mismatchCounts = new Map<string, number>();
  const durations: number[] = [];
  let classifierCorrect = 0;
  let classifierTotal = 0;

  const perCase = results.map((res) => {
    if (typeof res.durationMs === "number") durations.push(res.durationMs);
    if (res.expectedProjectType && res.predictedProjectType) {
      classifierTotal += 1;
      if (res.expectedProjectType === res.predictedProjectType) classifierCorrect += 1;
    }

    const singleSummary = computeEvalSummary([res]);
    const mismatches: string[] = [];

    if (!res.crashed) {
      const bySlot = new Map(res.items.map((item) => [item.slot, item]));
      for (const [slot, goldLabel] of Object.entries(res.labels)) {
        const item = bySlot.get(slot);
        if (!item) continue;
        const predLabel = toEvalLabel(item.status);
        confusionMatrix[goldLabel][predLabel] += 1;
        if (goldLabel !== predLabel) {
          const key = `${slot}:${goldLabel}->${predLabel}`;
          mismatches.push(key);
          mismatchCounts.set(key, (mismatchCounts.get(key) ?? 0) + 1);
        }
      }
    }

    return {
      id: res.id,
      expectedType: res.expectedProjectType,
      predictedType: res.predictedProjectType,
      crashed: Boolean(res.crashed),
      unsupportedConfirmed: singleSummary.unsupportedConfirmed,
      missingRecall: Number(singleSummary.missingRecall.toFixed(4)),
      kappa: Number(singleSummary.kappa.toFixed(4)),
      durationMs: res.durationMs ?? 0,
      mismatches,
    };
  });

  const sortedDurations = [...durations].sort((a, b) => a - b);
  const topConfusions = Array.from(mismatchCounts.entries())
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .slice(0, 15)
    .map(([mismatch, count]) => ({ mismatch, count }));

  return {
    confusionMatrix,
    classifierCorrect,
    classifierTotal,
    latencyMs: {
      p50: percentile(sortedDurations, 0.5),
      p95: percentile(sortedDurations, 0.95),
      max: sortedDurations[sortedDurations.length - 1] ?? 0,
    },
    topConfusions,
    perCase,
  };
}
