import type { DecisionSchema, LedgerItem, RawClaim } from "@/contracts";

/** Phase 3. Claims found in the client's reply. STUB (sameer). */
export async function extractReplyClaims(
  _reply: string,
  _schema: DecisionSchema,
  _items: LedgerItem[],
): Promise<RawClaim[]> {
  return [];
}
