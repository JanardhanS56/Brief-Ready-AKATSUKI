import { z } from "zod";
import { ProbeSlot, type DecisionSchema, type Reading } from "@/contracts";
import { getLLMClient, type LLMClient } from "./client";
import { buildProbePrompt } from "./prompts";

const ProbeResponse = z.strictObject({
  slots: z.array(ProbeSlot),
});

const EMPTY_READING: Reading = {
  value: null,
  normalized: null,
  effort: null,
  quote: null,
};

/**
 * Stage 4: Runs Reader A (strictest) and Reader B (broadest) across every schema slot.
 */
export async function runProbe(
  text: string,
  schema: DecisionSchema,
  client: LLMClient = getLLMClient(),
): Promise<ProbeSlot[]> {
  if (!text.trim()) {
    return schema.slots.map((s) => ({
      slot: s.id,
      a: { ...EMPTY_READING },
      b: { ...EMPTY_READING },
    }));
  }

  const { system, user } = buildProbePrompt(text, schema);
  const response = await client.completeJSON({
    system,
    user,
    schema: ProbeResponse,
    schemaName: "run_probe",
    maxTokens: 4096,
  });

  const bySlot = new Map<string, ProbeSlot>();
  for (const item of response.slots) {
    if (!bySlot.has(item.slot)) {
      bySlot.set(item.slot, item);
    }
  }

  return schema.slots.map(
    (s) =>
      bySlot.get(s.id) ?? {
        slot: s.id,
        a: { ...EMPTY_READING },
        b: { ...EMPTY_READING },
      },
  );
}

/**
 * 0..1 effort gap between the two readings (docs/DECISIONS.md D-2).
 * Returns 1 when either reading lacks an effort score.
 */
export function computeSpread(a: Reading, b: Reading): number {
  if (a.effort === null || b.effort === null) {
    return 1;
  }
  return Math.min(1, Math.max(0, Math.abs(a.effort - b.effort) / 4));
}
