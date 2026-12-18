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
 * Canonicalizes a reading's `normalized` token (lowercase snake_case, stripping
 * filler prefixes like `within_` / `about_` / `around_`) so minor formatting
 * differences between Reader A and Reader B do not cause false disagreement.
 */
export function canonicalizeNormalized(value: string | null): string | null {
  if (value === null) return null;
  const cleaned = value
    .trim()
    .toLowerCase()
    .replace(/[\s-]+/g, "_")
    .replace(/^(within|about|around|approx|approximately)_+/, "");
  return cleaned.length > 0 ? cleaned : null;
}

function normalizeReading(reading: Reading): Reading {
  return {
    ...reading,
    normalized: canonicalizeNormalized(reading.normalized),
  };
}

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
      bySlot.set(item.slot, {
        slot: item.slot,
        a: normalizeReading(item.a),
        b: normalizeReading(item.b),
      });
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
