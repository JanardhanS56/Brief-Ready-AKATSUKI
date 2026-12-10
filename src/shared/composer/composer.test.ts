import { describe, expect, it } from "vitest";
import { Brief, type LedgerItem } from "@/contracts";
import fixture from "@/contracts/fixtures/bakery.json";
import { userEdit } from "@/shared/ledger/transitions";
import { composeBrief, formatBriefMarkdown, formatBriefPlain, TBC } from "./index";

describe("composeBrief", () => {
  it("keeps unresolved unclear/missing fields as To be confirmed and builds checklist from confirmed items only", () => {
    const items = fixture.response.items as LedgerItem[];
    const brief = composeBrief(items);

    expect(() => Brief.parse(brief)).not.toThrow();

    const bySlot = Object.fromEntries(brief.fields.map((f) => [f.slot, f]));
    expect(bySlot.deliverable.value).toBe("website");
    expect(bySlot.visual_style.value).toBe(TBC);
    expect(bySlot.deadline.value).toBe(TBC);
    expect(bySlot.pages.value).toBe(TBC);
    expect(bySlot.budget.value).toBe(TBC);

    expect(brief.checklist).toEqual(["Deliver website"]);
  });

  it("marks user_set fields and checklist items as Builder decision without duplicating tag", () => {
    const baseItem: LedgerItem = {
      slot: "pages",
      label: "Pages / sections",
      status: "missing",
      confirmedBy: null,
      value: null,
      evidence: null,
      readings: null,
      spread: 1,
    };
    const edited = userEdit(baseItem, "5 pages");
    const brief = composeBrief([edited]);

    expect(brief.fields[0]).toEqual({
      slot: "pages",
      label: "Pages / sections",
      value: "5 pages (Builder decision)",
      status: "user_set",
    });
    expect(brief.checklist).toEqual(["Build pages / sections: 5 pages (Builder decision)"]);
  });

  it("treats confirmed/user_set items with blank values as To be confirmed", () => {
    const blank: LedgerItem = {
      slot: "features",
      label: "Key features",
      status: "confirmed",
      confirmedBy: "request",
      value: "   ",
      evidence: { quote: "features", start: 0, end: 8, source: "request" },
      readings: null,
      spread: 0,
    };
    const brief = composeBrief([blank]);

    expect(brief.fields[0].value).toBe(TBC);
    expect(brief.checklist).toEqual([]);
  });

  it("formats markdown and plain text cleanly", () => {
    const items = fixture.response.items.slice(0, 2) as LedgerItem[];
    const brief = composeBrief(items);

    const md = formatBriefMarkdown(brief);
    expect(md).toContain("- **Deliverable type:** website");
    expect(md).toContain(`- **Visual style:** ${TBC}`);
    expect(md).toContain("- [ ] Deliver website");

    const plain = formatBriefPlain(brief);
    expect(plain).toContain("Deliverable type: website");
    expect(plain).toContain("[ ] Deliver website");
  });
});
