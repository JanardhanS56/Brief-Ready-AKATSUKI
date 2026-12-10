import type { Conflict, LedgerItem, RawClaim } from "@/contracts";

/** Phase 3. Promote verified reply claims, flag conflicts. STUB (janardhan). */
export function reconcile(
  _reply: string,
  items: LedgerItem[],
  _claims: RawClaim[],
): { items: LedgerItem[]; conflicts: Conflict[] } {
  return { items, conflicts: [] };
}
