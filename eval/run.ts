// Eval harness (janardhan). Reads data/eval/gold/*.json, see data/eval/README.md.
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import type { ProbeSlot, RawClaim } from "@/contracts";
import { labelSlots } from "@/server/pipeline/labeler";
import { runExtractAndProbe } from "@/server/pipeline/llm-stages";
import { findVagueTerms, parseEntities } from "@/server/pipeline/rules";
import { segment } from "@/server/pipeline/segmenter";
import { getLexicon, getSchema } from "@/shared/data";
import {
  type CaseEvalResult,
  computeEvalSummary,
  formatSafeEvalError,
  GoldCase,
  matchesOnlyCase,
  parseEvalArgs,
} from "./metrics";

async function main() {
  const startedAt = Date.now();
  const { only } = parseEvalArgs(process.argv.slice(2));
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
  const useLlm = Boolean(process.env.GROQ_API_KEY?.trim());
  if (!useLlm && existsSync(".env.local")) {
    console.warn(
      "eval: GROQ_API_KEY is unset; running in rules_only mode (use `npm run eval:full` to load .env.local).",
    );
  }
  const results: CaseEvalResult[] = [];

  for (const { gold } of cases) {
    try {
      segment(gold.text);
      const vagueHits = findVagueTerms(gold.text, lexicon);
      parseEntities(gold.text);
      const schema = getSchema(gold.projectType);

      let claims: RawClaim[] = [];
      let probe: ProbeSlot[] = [];
      if (useLlm) {
        const llm = await runExtractAndProbe(gold.text, schema);
        if (llm.mode !== "full") {
          throw llm.extractError;
        }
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

      results.push({ id: gold.id, text: gold.text, items, labels: gold.labels });
    } catch (err) {
      console.error(`eval case ${gold.id} crashed: ${formatSafeEvalError(err)}`);
      results.push({
        id: gold.id,
        text: gold.text,
        items: [],
        labels: gold.labels,
        crashed: true,
      });
    }
  }

  const summary = computeEvalSummary(results);
  console.log(
    JSON.stringify(
      {
        mode: useLlm ? "full" : "rules_only",
        cases: summary.cases,
        crashes: summary.crashes,
        unsupportedConfirmedRate: Number(summary.unsupportedConfirmedRate.toFixed(4)),
        missingRecall: Number(summary.missingRecall.toFixed(4)),
        kappa: Number(summary.kappa.toFixed(4)),
        durationMs: Math.max(0, Date.now() - startedAt),
      },
      null,
      2,
    ),
  );

  if (summary.crashes > 0 || summary.unsupportedConfirmed > 0) {
    process.exitCode = 1;
  }
}

main();
