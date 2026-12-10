import type { LedgerItem } from "@/contracts";

/** Builder decision. The caller keeps the previous item so it can be restored. */
export function userEdit(item: LedgerItem, value: string): LedgerItem {
  return { ...item, status: "user_set", confirmedBy: null, value };
}

export function revert(_edited: LedgerItem, previous: LedgerItem): LedgerItem {
  return previous;
}
