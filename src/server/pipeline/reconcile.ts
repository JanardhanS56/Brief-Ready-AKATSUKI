import type { Conflict, LedgerItem, RawClaim, VagueHit } from "@/contracts";
import { getLexicon } from "@/shared/data";
import { findVagueTerms } from "./rules";
import { verifyQuote } from "./verifier";

function normalizeValue(value: string | null): string {
  return value ? value.trim().replace(/\s+/g, " ").toLowerCase() : "";
}

function hasVagueOverlap(start: number, end: number, vagueHits: VagueHit[]): boolean {
  return vagueHits.some((hit) => hit.start < end && hit.end > start);
}

/**
 * Phase 3. Verify incoming reply claims against `reply` (source="reply"),
 * promote missing/unclear items, flag conflicts, and never silently overwrite `user_set`.
 */
export function reconcile(
  reply: string,
  items: LedgerItem[],
  claims: RawClaim[],
): { items: LedgerItem[]; conflicts: Conflict[] } {
  const vagueHits = findVagueTerms(reply, getLexicon());
  const verifiedBySlot = new Map<
    string,
    { value: string; evidence: NonNullable<LedgerItem["evidence"]> }
  >();

  for (const claim of claims) {
    if (verifiedBySlot.has(claim.slot)) continue;
    const value = claim.value.trim();
    if (!value) continue;
    const evidence = verifyQuote(reply, claim, "reply");
    if (!evidence) continue;
    verifiedBySlot.set(claim.slot, { value, evidence });
  }

  const conflicts: Conflict[] = [];

  const nextItems = items.map((item): LedgerItem => {
    const incoming = verifiedBySlot.get(item.slot);
    if (!incoming) return item;

    const isVague = hasVagueOverlap(incoming.evidence.start, incoming.evidence.end, vagueHits);

    if (isVague) {
      if (item.status === "missing" || item.status === "unclear") {
        return {
          ...item,
          status: "unclear",
          confirmedBy: null,
          value: null,
          evidence: incoming.evidence,
          spread: Math.max(0.25, item.spread === 1 ? 0.5 : item.spread),
        };
      }
      return item;
    }

    if (item.status === "missing" || item.status === "unclear") {
      return {
        ...item,
        status: "confirmed",
        confirmedBy: "reply",
        value: incoming.value,
        evidence: incoming.evidence,
        spread: 0,
      };
    }

    const existingNorm = normalizeValue(item.value);
    const incomingNorm = normalizeValue(incoming.value);

    if (existingNorm && existingNorm === incomingNorm) {
      return item;
    }

    conflicts.push({
      slot: item.slot,
      existing: item.value ?? "",
      incoming: incoming.value,
      evidence: incoming.evidence,
    });
    return item;
  });

  return { items: nextItems, conflicts };
}
