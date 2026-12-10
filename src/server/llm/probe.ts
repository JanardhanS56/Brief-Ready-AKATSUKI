import type { DecisionSchema, ProbeSlot, Reading } from "@/contracts";

/** Stage 4. Reader A (strictest) and Reader B (broadest). STUB (sameer). */
export async function runProbe(_text: string, _schema: DecisionSchema): Promise<ProbeSlot[]> {
  return [];
}

/** 0..1 effort gap between the two readings (docs/DECISIONS.md D-2). STUB (sameer). */
export function computeSpread(_a: Reading, _b: Reading): number {
  return 0;
}
