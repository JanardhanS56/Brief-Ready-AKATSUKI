import { describe, expect, it } from "vitest";
import fixture from "@/contracts/fixtures/bakery.json";
import type { Conflict, LedgerItem } from "@/contracts";
import {
  acceptConflictReply,
  applyBuilderEdit,
  dismissQuestionId,
  keepConflictExisting,
  revertBuilderEdit,
} from "./ledger-state";

describe("ledger-state transitions", () => {
  it("marks an item as user_set via userEdit and reverts cleanly", () => {
    const baseItems = fixture.response.items as LedgerItem[];
    const edited = applyBuilderEdit(baseItems, {}, "deadline", "2 weeks");
    const deadlineAfterEdit = edited.items.find((i) => i.slot === "deadline");

    expect(deadlineAfterEdit?.status).toBe("user_set");
    expect(deadlineAfterEdit?.confirmedBy).toBeNull();
    expect(deadlineAfterEdit?.value).toBe("2 weeks");
    expect(edited.history.deadline?.status).toBe("unclear");

    // Second edit preserves the original pre-edit snapshot in history
    const editedTwice = applyBuilderEdit(edited.items, edited.history, "deadline", "3 weeks");
    expect(editedTwice.history.deadline?.status).toBe("unclear");

    const reverted = revertBuilderEdit(editedTwice.items, editedTwice.history, "deadline");
    const deadlineAfterRevert = reverted.items.find((i) => i.slot === "deadline");
    expect(deadlineAfterRevert?.status).toBe("unclear");
    expect(deadlineAfterRevert?.value).toBeNull();
    expect(reverted.history.deadline).toBeUndefined();
  });

  it("ignores blank edits and deduplicates dismissed question ids", () => {
    const baseItems = fixture.response.items as LedgerItem[];
    const unchanged = applyBuilderEdit(baseItems, {}, "deadline", "   ");
    expect(unchanged.items).toBe(baseItems);

    const dismissed = dismissQuestionId(["q1"], "q2");
    expect(dismissed).toEqual(["q1", "q2"]);
    expect(dismissQuestionId(dismissed, "q2")).toEqual(["q1", "q2"]);
  });

  it("resolves reconciliation conflicts by accepting reply or keeping existing", () => {
    const baseItems = fixture.response.items as LedgerItem[];
    const conflict: Conflict = {
      slot: "deliverable",
      existing: "website",
      incoming: "ecommerce store",
      evidence: { quote: "an online store", start: 5, end: 20, source: "reply" },
    };

    const kept = keepConflictExisting([conflict], "deliverable");
    expect(kept).toEqual([]);

    const accepted = acceptConflictReply(baseItems, {}, [conflict], conflict);
    const updated = accepted.items.find((i) => i.slot === "deliverable");
    expect(updated?.status).toBe("confirmed");
    expect(updated?.confirmedBy).toBe("reply");
    expect(updated?.value).toBe("ecommerce store");
    expect(updated?.evidence?.source).toBe("reply");
    expect(accepted.conflicts).toEqual([]);
  });
});
