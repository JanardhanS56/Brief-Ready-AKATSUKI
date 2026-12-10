import { describe, expect, it } from "vitest";
import fixture from "@/contracts/fixtures/bakery.json";
import type { LedgerItem } from "@/contracts";
import { computeLedgerCounts } from "./counts";

describe("computeLedgerCounts", () => {
  it("counts each status accurately from the bakery fixture", () => {
    const counts = computeLedgerCounts(fixture.response.items as LedgerItem[]);
    expect(counts).toEqual({
      confirmed: 1,
      unclear: 2,
      missing: 6,
      userSet: 0,
    });
  });

  it("counts user_set items separately", () => {
    const items: LedgerItem[] = [
      {
        slot: "budget",
        label: "Budget",
        status: "user_set",
        confirmedBy: null,
        value: "$2,000",
        evidence: null,
        readings: null,
        spread: 1,
      },
    ];
    expect(computeLedgerCounts(items)).toEqual({
      confirmed: 0,
      unclear: 0,
      missing: 0,
      userSet: 1,
    });
  });
});
