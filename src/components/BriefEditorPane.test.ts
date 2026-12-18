import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import fixture from "@/contracts/fixtures/bakery.json";
import type { LedgerItem } from "@/contracts";
import { BriefEditorPane } from "./BriefEditorPane";

describe("BriefEditorPane", () => {
  it("renders Draft brief paper heading, sync control, copy menu, and checklist count", () => {
    const html = renderToStaticMarkup(
      createElement(BriefEditorPane, {
        items: fixture.response.items as LedgerItem[],
      }),
    );

    expect(html).toContain("Draft brief");
    expect(html).toContain("Sync from ledger");
    expect(html).toContain("Copy brief");
    expect(html).toContain("Checklist");
    expect(html).toContain("(1)");
    expect(html).toContain("Verified quote");
    expect(html).toContain("Builder decision");
    expect(html).toContain("To be confirmed");
  });
});
