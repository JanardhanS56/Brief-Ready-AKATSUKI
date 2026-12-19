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

export function parseEvalArgs(argv: string[]): { only?: string; delayMs: number } {
  let only: string | undefined;
  let delayMs = 0;
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg === "--") continue;
    if (arg === "--only") {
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
  return { only, delayMs };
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
