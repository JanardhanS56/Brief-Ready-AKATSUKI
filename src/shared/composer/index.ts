import type { Brief, LedgerItem } from "@/contracts";

export const TBC = "To be confirmed";

/**
 * Stage 8. Only confirmed and user_set values are ever printed.
 * Minimal version; janardhan refines wording and checklist.
 */
export function composeBrief(items: LedgerItem[]): Brief {
  const settled = (i: LedgerItem) => i.status === "confirmed" || i.status === "user_set";
  return {
    fields: items.map((i) => ({
      slot: i.slot,
      label: i.label,
      value: settled(i) && i.value ? i.value : TBC,
      status: i.status,
    })),
    checklist: [],
  };
}
