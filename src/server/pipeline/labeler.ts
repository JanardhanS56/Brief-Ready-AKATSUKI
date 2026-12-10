import type {
  DecisionSchema,
  LedgerItem,
  ProbeSlot,
  RawClaim,
  RejectedClaim,
  Source,
  VagueHit,
} from "@/contracts";

export type LabelInput = {
  text: string;
  source: Source;
  schema: DecisionSchema;
  claims: RawClaim[];
  probe: ProbeSlot[];
  vagueHits: VagueHit[];
};

/** Stage 6, docs/PIPELINE.md flowchart. STUB (janardhan): everything Missing. */
export function labelSlots(input: LabelInput): { items: LedgerItem[]; rejected: RejectedClaim[] } {
  const items = input.schema.slots.map((s): LedgerItem => ({
    slot: s.id,
    label: s.label,
    status: "missing",
    confirmedBy: null,
    value: null,
    evidence: null,
    readings: null,
    spread: 1,
  }));
  return { items, rejected: [] };
}
