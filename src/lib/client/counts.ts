import type { LedgerItem } from "@/contracts";

export interface LedgerCounts {
  confirmed: number;
  unclear: number;
  missing: number;
  userSet: number;
}

export function computeLedgerCounts(items: LedgerItem[]): LedgerCounts {
  let confirmed = 0;
  let unclear = 0;
  let missing = 0;
  let userSet = 0;

  for (const item of items) {
    if (item.status === "confirmed") confirmed += 1;
    else if (item.status === "unclear") unclear += 1;
    else if (item.status === "missing") missing += 1;
    else if (item.status === "user_set") userSet += 1;
  }

  return { confirmed, unclear, missing, userSet };
}
