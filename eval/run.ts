// Eval harness (janardhan). Reads data/eval/gold/*.json, see data/eval/README.md.
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import type { ProbeSlot, RawClaim } from "@/contracts";
import { hasLLMConfig } from "@/server/llm/client";
import { classifyProject } from "@/server/pipeline/classifier";
import { labelSlots } from "@/server/pipeline/labeler";
import { runExtractAndProbe } from "@/server/pipeline/llm-stages";
import { findVagueTerms } from "@/server/pipeline/rules";
import { getLexicon, getSchema } from "@/shared/data";
import {
  buildEvalReport,
  type CaseEvalResult,
  computeEvalSummary,
  formatSafeEvalError,
  getRateLimitRetryMs,
  GoldCase,
  matchesOnlyCase,
  parseEvalArgs,
} from "./metrics";

const MAX_RATE_LIMIT_RETRIES = 3;

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function runLlmWithRateLimitRetry(
  text: string,
  schema: ReturnType<typeof getSchema>,
): Promise<{ claims: RawClaim[]; probe: ProbeSlot[] }> {
  for (let attempt = 0; attempt <= MAX_RATE_LIMIT_RETRIES; attempt++) {
    const llm = await runExtractAndProbe(text, schema);
    if (llm.mode === "full") {
      return { claims: llm.claims, probe: llm.probe };
    }
    const retryMs = attempt < MAX_RATE_LIMIT_RETRIES ? getRateLimitRetryMs(llm.extractError) : null;
    if (retryMs === null) {
      throw llm.extractError;
    }
    await sleep(retryMs);
  }
  throw new Error("LLM rate-limit retries exhausted");
}

async function main() {
  const startedAt = Date.now();
  const { only, delayMs, report } = parseEvalArgs(process.argv.slice(2));
  const dir = "data/eval/gold";
  const files = existsSync(dir)
    ? readdirSync(dir)
        .filter((f) => f.endsWith(".json"))
        .sort()
    : [];

  if (files.length === 0) {
    console.log("eval: 0 gold cases. Skipping metric computation.");
    return;
  }

  const cases: Array<{ file: string; gold: GoldCase }> = [];
  for (const file of files) {
    const raw = JSON.parse(readFileSync(join(dir, file), "utf8"));
    const gold = GoldCase.parse(raw);
    if (!only || matchesOnlyCase(file, gold.id, only)) {
      cases.push({ file, gold });
    }
  }

  if (cases.length === 0) {
    console.error(`eval: no gold case matched --only ${only}`);
    process.exitCode = 1;
    return;
  }

  const lexicon = getLexicon();
  const useLlm = hasLLMConfig();
  if (!useLlm && existsSync(".env.local")) {
    console.warn(
      "eval: no LLM API key set; running in rules_only mode (use `npm run eval:full` to load .env.local).",
    );
  }
  const results: CaseEvalResult[] = [];

  for (let idx = 0; idx < cases.length; idx++) {
    const { gold } = cases[idx]!;
    if (useLlm && delayMs > 0 && idx > 0) {
      await sleep(delayMs);
    }
    const caseStart = Date.now();
    try {
      const vagueHits = findVagueTerms(gold.text, lexicon);
      const predictedProjectType = classifyProject(gold.text);
      const schema = getSchema(gold.projectType);

      let claims: RawClaim[] = [];
      let probe: ProbeSlot[] = [];
      if (useLlm) {
        const llm = await runLlmWithRateLimitRetry(gold.text, schema);
        claims = llm.claims;
        probe = llm.probe;
      }

      const { items } = labelSlots({
        text: gold.text,
        source: "request",
        schema,
        claims,
        probe,
        vagueHits,
      });

      results.push({
        id: gold.id,
        text: gold.text,
        items,
        labels: gold.labels,
        expectedProjectType: gold.projectType,
        predictedProjectType,
        durationMs: Date.now() - caseStart,
      });
    } catch (err) {
      console.error(`eval case ${gold.id} crashed: ${formatSafeEvalError(err)}`);
      results.push({
        id: gold.id,
        text: gold.text,
        items: [],
        labels: gold.labels,
        crashed: true,
        expectedProjectType: gold.projectType,
        durationMs: Date.now() - caseStart,
      });
    }
  }

  const summary = computeEvalSummary(results);
  const output: Record<string, unknown> = {
    mode: useLlm ? "full" : "rules_only",
    cases: summary.cases,
    crashes: summary.crashes,
    unsupportedConfirmedRate: Number(summary.unsupportedConfirmedRate.toFixed(4)),
    missingRecall: Number(summary.missingRecall.toFixed(4)),
    kappa: Number(summary.kappa.toFixed(4)),
    durationMs: Math.max(0, Date.now() - startedAt),
  };
  if (report) {
    output.report = buildEvalReport(results);
  }
  console.log(JSON.stringify(output, null, 2));

  if (summary.crashes > 0 || summary.unsupportedConfirmed > 0) {
    process.exitCode = 1;
  }
}

main();
