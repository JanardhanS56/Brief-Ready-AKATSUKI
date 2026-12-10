import type { Conflict, LedgerItem } from "@/contracts";
import { revert, userEdit } from "@/shared/ledger/transitions";

export type LedgerHistory = Record<string, LedgerItem>;

export interface LedgerUpdateResult {
  items: LedgerItem[];
  history: LedgerHistory;
}

/**
 * Applies a builder decision (`userEdit`) to the matching slot and records the
 * pre-override item in `history` so it can be cleanly reverted later.
 */
export function applyBuilderEdit(
  items: LedgerItem[],
  history: LedgerHistory,
  slot: string,
  nextValue: string,
): LedgerUpdateResult {
  const trimmed = nextValue.trim();
  if (!trimmed) {
    return { items, history };
  }

  let updatedHistory = history;
  const nextItems = items.map((item) => {
    if (item.slot !== slot) return item;
    if (!updatedHistory[slot]) {
      updatedHistory = { ...updatedHistory, [slot]: item };
    }
    return userEdit(item, trimmed);
  });

  return { items: nextItems, history: updatedHistory };
}

/**
 * Reverts a `user_set` item back to its stored pre-edit item via `revert`.
 */
export function revertBuilderEdit(
  items: LedgerItem[],
  history: LedgerHistory,
  slot: string,
): LedgerUpdateResult {
  const previous = history[slot];
  if (!previous) {
    return { items, history };
  }

  const nextItems = items.map((item) => (item.slot === slot ? revert(item, previous) : item));
  const nextHistory = { ...history };
  delete nextHistory[slot];
  return { items: nextItems, history: nextHistory };
}

export function dismissQuestionId(dismissedIds: string[], questionId: string): string[] {
  return dismissedIds.includes(questionId) ? dismissedIds : [...dismissedIds, questionId];
}

/**
 * Resolves a reconciliation conflict by accepting the client reply value (`confirmedBy: "reply"`)
 * and recording the previous item in `history` so it remains reversible.
 */
export function acceptConflictReply(
  items: LedgerItem[],
  history: LedgerHistory,
  conflicts: Conflict[],
  conflict: Conflict,
): LedgerUpdateResult & { conflicts: Conflict[] } {
  let nextHistory = history;
  const nextItems = items.map((item) => {
    if (item.slot !== conflict.slot) return item;
    if (!nextHistory[conflict.slot]) {
      nextHistory = { ...nextHistory, [conflict.slot]: item };
    }
    return {
      ...item,
      status: "confirmed" as const,
      confirmedBy: "reply" as const,
      value: conflict.incoming,
      evidence: conflict.evidence,
      spread: 0,
    };
  });

  return {
    items: nextItems,
    history: nextHistory,
    conflicts: conflicts.filter((c) => c.slot !== conflict.slot),
  };
}

/**
 * Resolves a reconciliation conflict by keeping the current item value and removing the conflict.
 */
export function keepConflictExisting(conflicts: Conflict[], slot: string): Conflict[] {
  return conflicts.filter((c) => c.slot !== slot);
}
