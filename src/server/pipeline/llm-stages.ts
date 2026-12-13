import type { AnalyzeResponse, DecisionSchema, ProbeSlot, RawClaim } from "@/contracts";
import { extractClaims } from "@/server/llm/extractor";
import { runProbe } from "@/server/llm/probe";

export type LlmStagesResult =
  | {
      mode: Extract<AnalyzeResponse["mode"], "full">;
      claims: RawClaim[];
      probe: ProbeSlot[];
      probeFailed: boolean;
    }
  | {
      mode: Extract<AnalyzeResponse["mode"], "rules_only">;
      claims: [];
      probe: [];
      probeFailed: boolean;
      extractError: unknown;
    };

/**
 * Runs Stage 3 (`extractClaims`) and Stage 4 (`runProbe`) concurrently with
 * `Promise.allSettled` so a probe failure preserves valid extracted claims
 * (which `labelSlots` safely marks `unclear` when probe data is absent).
 */
export async function runExtractAndProbe(
  text: string,
  schema: DecisionSchema,
): Promise<LlmStagesResult> {
  const [extractResult, probeResult] = await Promise.allSettled([
    extractClaims(text, schema),
    runProbe(text, schema),
  ]);

  if (extractResult.status === "rejected") {
    return {
      mode: "rules_only",
      claims: [],
      probe: [],
      probeFailed: probeResult.status === "rejected",
      extractError: extractResult.reason,
    };
  }

  return {
    mode: "full",
    claims: extractResult.value,
    probe: probeResult.status === "fulfilled" ? probeResult.value : [],
    probeFailed: probeResult.status === "rejected",
  };
}
