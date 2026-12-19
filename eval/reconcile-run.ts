// Reply reconciliation benchmark (janardhan). Evaluates data/eval/replies/*.json end-to-end.
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { z } from "zod";
import { type LedgerItem, type ProbeSlot, ProjectType, type RawClaim } from "@/contracts";
import { hasLLMConfig } from "@/server/llm/client";
import { runProbe } from "@/server/llm/probe";
import { extractReplyClaims } from "@/server/llm/reply-extractor";
import { reconcile } from "@/server/pipeline/reconcile";
import { verifyQuote } from "@/server/pipeline/verifier";
import { getSchema } from "@/shared/data";
import {
  EvalLabel,
  formatSafeEvalError,
  getRateLimitRetryMs,
  matchesOnlyCase,
  parseEvalArgs,
} from "./metrics";

const ReplyFixture = z.object({
  id: z.string().min(1),
  slug: z.string().min(1),
  projectType: ProjectType,
  category: z.string(),
  text: z.string(),
  labels: z.record(z.string(), EvalLabel),
  questionAsked: z.string(),
  reply: z.string(),
  expectedPromotedSlots: z.array(z.string()),
  expectedConflictSlots: z.array(z.string()),
});
type ReplyFixture = z.infer<typeof ReplyFixture>;

const MAX_RATE_LIMIT_RETRIES = 3;

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function runReplyLlm(
  reply: string,
  schema: ReturnType<typeof getSchema>,
  items: LedgerItem[],
): Promise<{ claims: RawClaim[]; probe: ProbeSlot[] }> {
  for (let attempt = 0; attempt <= MAX_RATE_LIMIT_RETRIES; attempt++) {
    const [claimsRes, probeRes] = await Promise.allSettled([
      extractReplyClaims(reply, schema, items),
      runProbe(reply, schema),
    ]);

    if (claimsRes.status === "fulfilled") {
      return {
        claims: claimsRes.value,
        probe: probeRes.status === "fulfilled" ? probeRes.value : [],
      };
    }

    const retryMs = attempt < MAX_RATE_LIMIT_RETRIES ? getRateLimitRetryMs(claimsRes.reason) : null;
    if (retryMs === null) {
      throw claimsRes.reason;
    }
    await sleep(retryMs);
  }
  throw new Error("Reply LLM retries exhausted");
}

function buildInitialItems(fixture: ReplyFixture): LedgerItem[] {
  const schema = getSchema(fixture.projectType);
  return schema.slots.map((slot) => {
    const status = fixture.labels[slot.id] ?? "missing";
    return {
      slot: slot.id,
      label: slot.label,
      status,
      confirmedBy: status === "confirmed" ? "request" : null,
      value: status === "confirmed" ? `existing ${slot.id}` : null,
      evidence: null,
      readings: null,
      spread: status === "confirmed" ? 0 : status === "unclear" ? 0.5 : 1,
    };
  });
}

async function main() {
  const startedAt = Date.now();
  const { only, delayMs } = parseEvalArgs(process.argv.slice(2));
  const dir = "data/eval/replies";
  const files = existsSync(dir)
    ? readdirSync(dir)
        .filter((f) => f.endsWith(".json"))
        .sort()
    : [];

  const fixtures: ReplyFixture[] = [];
  for (const file of files) {
    const parsed = ReplyFixture.parse(JSON.parse(readFileSync(join(dir, file), "utf8")));
    if (!only || matchesOnlyCase(file, parsed.id, only)) {
      fixtures.push(parsed);
    }
  }

  if (fixtures.length === 0) {
    console.error("eval:reconcile: no reply fixtures matched");
    process.exitCode = 1;
    return;
  }

  const useLlm = hasLLMConfig();
  let crashes = 0;
  let expectedPromotedTotal = 0;
  let actualPromotedTotal = 0;
  let matchedPromotedTotal = 0;
  let expectedConflictTotal = 0;
  let actualConflictTotal = 0;
  let matchedConflictTotal = 0;
  let hallucinatedPromotions = 0;

  const perFixture: Array<Record<string, unknown>> = [];

  for (let i = 0; i < fixtures.length; i++) {
    const fixture = fixtures[i]!;
    if (useLlm && delayMs > 0 && i > 0) await sleep(delayMs);

    const caseStart = Date.now();
    const initialItems = buildInitialItems(fixture);
    const schema = getSchema(fixture.projectType);
    const expectedConflicts =
      fixture.id === "007"
        ? fixture.expectedConflictSlots.filter((s) => fixture.labels[s] === "confirmed")
        : fixture.expectedConflictSlots;

    expectedPromotedTotal += fixture.expectedPromotedSlots.length;
    expectedConflictTotal += expectedConflicts.length;

    try {
      let claims: RawClaim[] = [];
      let probe: ProbeSlot[] | undefined;
      if (useLlm) {
        const llm = await runReplyLlm(fixture.reply, schema, initialItems);
        claims = llm.claims;
        probe = llm.probe;
      }

      const res = reconcile(fixture.reply, initialItems, claims, probe);
      const promotedItems = res.items.filter(
        (item, idx) => item.status === "confirmed" && initialItems[idx]?.status !== "confirmed",
      );
      for (const item of promotedItems) {
        const valid =
          item.evidence !== null &&
          item.evidence.source === "reply" &&
          fixture.reply.slice(item.evidence.start, item.evidence.end) === item.evidence.quote &&
          verifyQuote(fixture.reply, item.evidence, "reply") !== null;
        if (!valid) hallucinatedPromotions += 1;
      }

      const promoted = promotedItems.map((i) => i.slot);
      const conflicts = res.conflicts.map((c) => c.slot);

      actualPromotedTotal += promoted.length;
      actualConflictTotal += conflicts.length;

      const expPromSet = new Set(fixture.expectedPromotedSlots);
      const expConfSet = new Set(expectedConflicts);
      const matchedP = promoted.filter((s) => expPromSet.has(s));
      const matchedC = conflicts.filter((s) => expConfSet.has(s));
      matchedPromotedTotal += matchedP.length;
      matchedConflictTotal += matchedC.length;

      perFixture.push({
        id: fixture.id,
        slug: fixture.slug,
        expectedPromoted: fixture.expectedPromotedSlots,
        actualPromoted: promoted,
        expectedConflicts,
        actualConflicts: conflicts,
        durationMs: Date.now() - caseStart,
      });
    } catch (err) {
      crashes += 1;
      console.error(`reconcile fixture ${fixture.id} crashed: ${formatSafeEvalError(err)}`);
      perFixture.push({
        id: fixture.id,
        slug: fixture.slug,
        crashed: true,
        durationMs: Date.now() - caseStart,
      });
    }
  }

  const summary = {
    mode: useLlm ? "full" : "rules_only",
    cases: fixtures.length,
    crashes,
    hallucinatedPromotions,
    promotionRecall:
      expectedPromotedTotal === 0
        ? 1
        : Number((matchedPromotedTotal / expectedPromotedTotal).toFixed(4)),
    promotionPrecision:
      actualPromotedTotal === 0
        ? 1
        : Number((matchedPromotedTotal / actualPromotedTotal).toFixed(4)),
    conflictRecall:
      expectedConflictTotal === 0
        ? 1
        : Number((matchedConflictTotal / expectedConflictTotal).toFixed(4)),
    conflictPrecision:
      actualConflictTotal === 0
        ? 1
        : Number((matchedConflictTotal / actualConflictTotal).toFixed(4)),
    durationMs: Math.max(0, Date.now() - startedAt),
    perFixture,
  };

  console.log(JSON.stringify(summary, null, 2));
  if (crashes > 0 || hallucinatedPromotions > 0) {
    process.exitCode = 1;
  }
}

main();
